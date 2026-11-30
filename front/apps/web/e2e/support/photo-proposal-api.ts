import type { BrowserContext, Route } from '@playwright/test';
import type { components } from '@acrofunjam/api-client/schema';
import type { CatalogApi } from './catalog-api';
import type { ContributionApi, SubmittedPhotoProposal } from './contribution-api';
import type { IdentityApi } from './identity-api';
import { dimensionsOf, formatOf, normalized, partsOf, type PhotoApi } from './photo-api';

type PendingProposalResponse = components['schemas']['PendingProposalResponse'];
type MyProposalResponse = components['schemas']['MyProposalResponse'];
type PosePhotoProposalResponse = components['schemas']['PosePhotoProposalResponse'];
type AcceptPosePhotoProposalRequest = components['schemas']['AcceptPosePhotoProposalRequest'];
type AcceptedPosePhotoProposalResponse = components['schemas']['AcceptedPosePhotoProposalResponse'];
type RejectPoseProposalRequest = components['schemas']['RejectPoseProposalRequest'];
type PhotoAdjustmentsResponse = components['schemas']['PhotoAdjustmentsResponse'];
type ProblemDetails = components['schemas']['ProblemDetails'];

const maxPhotosPerPose = 5;
const maxPhotoBytes = 10 * 1024 * 1024;
const minShortSide = 800;
const maxPendingPhotoProposals = 10;
const maxSendingsPerHour = 20;
/** Every decision is taken on 8 November 2026, as in the simulated validation API. */
const decisionDate = new Date(Date.UTC(2026, 10, 8, 10)).toISOString();

/** An item of the queue or of « Mes propositions », with its date of submission to sort the list. */
export type DatedItem<T> = { submittedAt: string; item: T };

/**
 * Simulated photo proposals of the Contribution API (story 11, ADR 0042): POST /contribution/pose-photo-proposals
 * (multipart), GET …/pending-count, GET …/{id}/photo/{size}, DELETE …/{id}, POST …/{id}/acceptance and …/rejection.
 * Same statuses and codes as the API: 401 without a session, 404 contribution.pose-not-found, 400 photo.*, 409
 * contribution.pose-photo-limit-reached and contribution.pending-photo-proposals-limit-reached, 429
 * contribution.photo-sending-ceiling-reached; a validator's photo is published directly. The queue and « Mes
 * propositions » of the simulated Contribution API present them (see queueItems and myItems). The rules themselves
 * are checked by the @api scenarios.
 */
export class PhotoProposalApi {
  /** Sendings of the last hour, by address (withdrawn proposals included, P26). */
  private readonly sendings = new Map<string, number>();
  /** Decisions received, as sent by the site. */
  readonly acceptances: Array<{ id: string; body: AcceptPosePhotoProposalRequest | null }> = [];
  /** Proposals received, as sent by the site: their fields (the file aside). */
  readonly received: Array<Record<string, string>> = [];

  constructor(
    private readonly context: BrowserContext,
    private readonly identityApi: IdentityApi,
    private readonly catalogApi: CatalogApi,
    private readonly contributionApi: ContributionApi,
    private readonly photoApi: PhotoApi,
  ) {}

  /** A photo proposed before the scenario (« Alice a proposé pour la pose … une photo … »), pending. */
  addPending(
    poseName: string,
    photo: { altText: string | null; credit: string; width: number; height: number },
    contributorEmail: string,
  ): SubmittedPhotoProposal {
    const proposal: SubmittedPhotoProposal = {
      id: crypto.randomUUID(),
      poseId: this.catalogApi.poseNamed(poseName).id,
      ...photo,
      contributorEmail,
      submittedAt: this.contributionApi.nextSubmissionDate(),
      decision: null,
    };
    this.contributionApi.photoProposals.push(proposal);
    this.recordSending(contributorEmail);
    return proposal;
  }

  /** So many photos sent in the last hour by this address (P26), withdrawn or not. */
  setSendings(email: string, count: number): void {
    this.sendings.set(email.toLowerCase(), count);
  }

  /** The pending proposal of this photo (by its alternative text) for this pose. */
  pendingOf(poseName: string, altText: string): SubmittedPhotoProposal {
    const poseId = this.catalogApi.poseNamed(poseName).id;
    const proposal = this.contributionApi.photoProposals.find(
      (p) => p.poseId === poseId && p.altText === altText && p.decision === null,
    );
    if (!proposal) throw new Error(`Aucune photo « ${altText} » proposée pour la pose ${poseName}`);
    return proposal;
  }

  /** Accepted elsewhere (another validator, before the step), with the retained texts and the message. */
  acceptElsewhere(
    proposal: SubmittedPhotoProposal,
    retained: { altText?: string | null; credit?: string; message?: string | null } = {},
  ): void {
    const altText = retained.altText === undefined ? proposal.altText : retained.altText;
    const credit = retained.credit ?? proposal.credit;
    const pose = this.catalogApi.poseWithId(proposal.poseId)!;
    const photo = this.photoApi.add(pose.name, {
      altText,
      credit,
      width: proposal.width,
      height: proposal.height,
    });
    proposal.decision = {
      kind: 'accepted',
      altText,
      credit,
      message: retained.message ?? null,
      decidedAt: decisionDate,
      photoId: photo.id,
    };
  }

  rejectElsewhere(proposal: SubmittedPhotoProposal, reason: string): void {
    proposal.decision = { kind: 'rejected', reason: normalized(reason), decidedAt: decisionDate };
  }

  /** The pending photo proposals of the queue, as GET /contribution/validation-queue presents them. */
  queueItems(requester: string): DatedItem<PendingProposalResponse>[] {
    return this.contributionApi.pendingPhotoProposals.map((proposal) => {
      const pose = this.catalogApi.poseWithId(proposal.poseId)!;
      const email = proposal.contributorEmail;
      return {
        submittedAt: proposal.submittedAt,
        item: {
          kind: 'pose-photo-proposal',
          id: proposal.id,
          pose: { id: pose.id, name: pose.name },
          photoCount: this.photoApi.of(pose.name).length,
          altText: proposal.altText,
          credit: proposal.credit,
          width: proposal.width,
          height: proposal.height,
          preview: this.sourcesOf(proposal),
          contributor: { email, isYou: email.toLowerCase() === requester.toLowerCase() },
          submittedAt: proposal.submittedAt,
        },
      };
    });
  }

  /** The photo proposals of the requester, as GET /contribution/my-proposals presents them. */
  myItems(requester: string): DatedItem<MyProposalResponse>[] {
    return this.contributionApi.photoProposals
      .filter((proposal) => proposal.contributorEmail.toLowerCase() === requester.toLowerCase())
      .map((proposal) => ({ submittedAt: proposal.submittedAt, item: this.myItem(proposal) }));
  }

  private myItem(proposal: SubmittedPhotoProposal): MyProposalResponse {
    const pose = this.catalogApi.poseWithId(proposal.poseId)!;
    const { id, altText, credit, width, height, submittedAt, decision } = proposal;
    const common = {
      kind: 'pose-photo-proposal' as const,
      id,
      pose: { id: pose.id, name: pose.name },
      altText,
      credit,
      width,
      height,
      submittedAt,
      decidedAt: null,
      adjustments: null,
      message: null,
      reason: null,
      preview: null,
      removedFromPose: false,
    };
    const published = (photoId: string) => {
      const photo = this.photoApi.of(pose.name).find((stored) => stored.id === photoId);
      return photo
        ? { preview: this.catalogSourcesOf(photoId), removedFromPose: false }
        : { preview: null, removedFromPose: true };
    };
    switch (decision?.kind) {
      case undefined:
        return { ...common, status: 'pending', preview: this.sourcesOf(proposal) };
      case 'published-directly':
        return { ...common, status: 'published-directly', ...published(decision.photoId) };
      case 'rejected':
        return { ...common, status: 'rejected', decidedAt: decision.decidedAt, reason: decision.reason };
      case 'accepted': {
        const adjustments = this.adjustmentsOf(proposal, decision);
        return {
          ...common,
          status: adjustments ? 'accepted-with-adjustments' : 'accepted',
          altText: decision.altText,
          credit: decision.credit,
          decidedAt: decision.decidedAt,
          adjustments,
          message: adjustments ? decision.message : null,
          ...published(decision.photoId),
        };
      }
    }
  }

  private adjustmentsOf(
    proposed: { altText: string | null; credit: string },
    retained: { altText: string | null; credit: string },
  ): PhotoAdjustmentsResponse | null {
    const altText =
      proposed.altText === retained.altText
        ? null
        : { proposed: proposed.altText, retained: retained.altText };
    const credit =
      proposed.credit === retained.credit ? null : { proposed: proposed.credit, retained: retained.credit };
    return altText || credit ? { altText, credit } : null;
  }

  private sourcesOf({ id }: SubmittedPhotoProposal) {
    const base = `/contribution/pose-photo-proposals/${id}/photo`;
    return { thumbnail: `${base}/thumbnail`, page: `${base}/page`, enlarged: `${base}/enlarged` };
  }

  private catalogSourcesOf(photoId: string) {
    const base = `/catalog/photos/${photoId}`;
    return { thumbnail: `${base}/thumbnail`, page: `${base}/page`, enlarged: `${base}/enlarged` };
  }

  private recordSending(email: string): void {
    const key = email.toLowerCase();
    this.sendings.set(key, (this.sendings.get(key) ?? 0) + 1);
  }

  async start(): Promise<void> {
    await this.context.route('**/contribution/pose-photo-proposals', (route) =>
      this.reachable(route, () => this.propose(route)),
    );
    await this.context.route('**/contribution/pose-photo-proposals/*', (route) =>
      this.reachable(route, () =>
        this.segment(route, 0) === 'pending-count' ? this.countPending(route) : this.withdraw(route),
      ),
    );
    await this.context.route('**/contribution/pose-photo-proposals/*/photo/*', (route) =>
      this.reachable(route, () => this.serve(route)),
    );
    await this.context.route('**/contribution/pose-photo-proposals/*/acceptance', (route) =>
      this.reachable(route, () => this.accept(route)),
    );
    await this.context.route('**/contribution/pose-photo-proposals/*/rejection', (route) =>
      this.reachable(route, () => this.reject(route)),
    );
  }

  private reachable(route: Route, answer: () => Promise<void>) {
    if (this.contributionApi.isUnreachable) return route.abort('connectionrefused');
    return answer();
  }

  /** The segment of the path from its end (0: the last). */
  private segment(route: Route, fromEnd: number): string {
    const segments = new URL(route.request().url()).pathname.split('/');
    return segments[segments.length - 1 - fromEnd] ?? '';
  }

  private pendingCountOf(email: string): number {
    return this.contributionApi.pendingPhotoProposals.filter(
      (proposal) => proposal.contributorEmail.toLowerCase() === email.toLowerCase(),
    ).length;
  }

  private async countPending(route: Route) {
    const account = this.identityApi.accountOf(route);
    if (!account) return this.problem(route, 401, 'Unauthorized');
    return route.fulfill({
      json: { count: this.pendingCountOf(account.email), max: maxPendingPhotoProposals },
    });
  }

  private async propose(route: Route) {
    const account = this.identityApi.accountOf(route);
    if (!account) return this.problem(route, 401, 'Unauthorized');
    const request = route.request();
    const parts = partsOf(
      request.postDataBuffer() ?? Buffer.alloc(0),
      request.headers()['content-type'] ?? '',
    );
    const field = (name: string) =>
      parts.find((part) => part.name === name && part.filename === null)?.content.toString('utf8');
    this.received.push(
      Object.fromEntries(
        parts.filter((part) => part.filename === null).map((part) => [part.name, field(part.name)!]),
      ),
    );
    const file = parts.find((part) => part.name === 'file' && part.filename !== null)?.content;
    const altText = normalized(field('altText') ?? '') || null;
    const credit = normalized(field('credit') ?? '');
    const pose = this.catalogApi.poseWithId(field('poseId') ?? '');
    if (!file || file.length === 0) return this.problem(route, 400, 'photo.file-required');
    if (file.length > maxPhotoBytes) return this.problem(route, 413, 'photo.too-large');
    if (credit === '') return this.problem(route, 400, 'photo.credit-required');
    if (field('rightsConfirmed') !== 'true')
      return this.problem(route, 400, 'photo.rights-confirmation-required');
    if (!pose) return this.problem(route, 404, 'contribution.pose-not-found');
    if (this.photoApi.of(pose.name).length >= maxPhotosPerPose)
      return this.problem(route, 409, 'contribution.pose-photo-limit-reached');
    if (this.pendingCountOf(account.email) >= maxPendingPhotoProposals)
      return this.problem(route, 409, 'contribution.pending-photo-proposals-limit-reached');
    if ((this.sendings.get(account.email.toLowerCase()) ?? 0) >= maxSendingsPerHour)
      return this.problem(route, 429, 'contribution.photo-sending-ceiling-reached');
    const format = formatOf(file);
    if (!format) return this.problem(route, 400, 'photo.format-not-accepted');
    const { width, height } = dimensionsOf(file, format);
    if (Math.min(width, height) < minShortSide) return this.problem(route, 400, 'photo.too-small');

    const photo = { altText, credit, width, height };
    const proposal = this.addPending(pose.name, photo, account.email);
    if (account.role !== 'user') {
      const published = this.photoApi.add(pose.name, photo);
      proposal.decision = { kind: 'published-directly', photoId: published.id };
    }
    const body: PosePhotoProposalResponse = {
      id: proposal.id,
      status: account.role === 'user' ? 'pending' : 'accepted',
      pose: { id: pose.id, name: pose.name },
      ...photo,
    };
    return route.fulfill({ status: 201, json: body });
  }

  private async withdraw(route: Route) {
    const account = this.identityApi.accountOf(route);
    if (!account) return this.problem(route, 401, 'Unauthorized');
    const id = this.segment(route, 0);
    const proposals = this.contributionApi.photoProposals;
    const index = proposals.findIndex(
      (proposal) =>
        proposal.id === id && proposal.contributorEmail.toLowerCase() === account.email.toLowerCase(),
    );
    if (index < 0) return this.problem(route, 404, 'contribution.proposal-not-found');
    if (proposals[index]!.decision) return this.problem(route, 409, 'contribution.proposal-already-decided');
    proposals.splice(index, 1);
    this.contributionApi.withdrawnPhotoProposals += 1;
    return route.fulfill({ status: 204 });
  }

  /** The size of a pending photo, for its contributor and the validators only (P11): a small SVG. */
  private async serve(route: Route) {
    const account = this.identityApi.accountOf(route);
    const proposal = this.contributionApi.photoProposals.find((p) => p.id === this.segment(route, 2));
    const allowed =
      account &&
      proposal &&
      proposal.decision === null &&
      (account.role !== 'user' || proposal.contributorEmail.toLowerCase() === account.email.toLowerCase());
    if (!allowed) return this.problem(route, 404, 'contribution.proposal-not-found');
    // Near the size of the generated renditions, so that the caps of the previews (320 and 240 px high) show.
    const square = this.segment(route, 0) === 'thumbnail';
    const width = square ? 160 : Math.round(proposal.width / 2);
    const height = square ? 160 : Math.round(proposal.height / 2);
    const body =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
      `<rect width="100%" height="100%" fill="#7aa6e8"/><circle cx="50%" cy="45%" r="${Math.min(width, height) / 4}" fill="#8a4a5b"/></svg>`;
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', body });
  }

  /** The validator decides: 401, 403 without the capability, 404, 409 already decided or pose at 5 photos. */
  private decider(route: Route): SubmittedPhotoProposal | Promise<void> {
    const account = this.identityApi.accountOf(route);
    if (!account) return this.problem(route, 401, 'Unauthorized');
    if (account.role === 'user') return this.problem(route, 403, 'identity.capability-required');
    const proposal = this.contributionApi.photoProposals.find((p) => p.id === this.segment(route, 1));
    if (!proposal) return this.problem(route, 404, 'contribution.proposal-not-found');
    if (proposal.decision) return this.problem(route, 409, 'contribution.proposal-already-decided');
    return proposal;
  }

  private async accept(route: Route) {
    const body = (route.request().postDataJSON() ?? null) as AcceptPosePhotoProposalRequest | null;
    this.acceptances.push({ id: this.segment(route, 1), body });
    const proposal = this.decider(route);
    if (proposal instanceof Promise) return proposal;
    const pose = this.catalogApi.poseWithId(proposal.poseId)!;
    if (this.photoApi.of(pose.name).length >= maxPhotosPerPose)
      return this.problem(route, 409, 'contribution.pose-photo-limit-reached');
    const altText =
      body?.altText === undefined || body.altText === null
        ? proposal.altText
        : normalized(body.altText) || null;
    const credit = body?.credit ? normalized(body.credit) : proposal.credit;
    this.acceptElsewhere(proposal, { altText, credit, message: normalized(body?.message ?? '') || null });
    const answer: AcceptedPosePhotoProposalResponse = {
      id: proposal.id,
      status: 'accepted',
      adjusted: altText !== proposal.altText || credit !== proposal.credit,
      pose: { id: pose.id, name: pose.name },
      altText,
      credit,
    };
    return route.fulfill({ json: answer });
  }

  private async reject(route: Route) {
    const body = route.request().postDataJSON() as RejectPoseProposalRequest;
    if (normalized(body.reason ?? '') === '')
      return this.problem(route, 400, 'contribution.rejection-reason-required');
    const proposal = this.decider(route);
    if (proposal instanceof Promise) return proposal;
    this.rejectElsewhere(proposal, body.reason ?? '');
    return route.fulfill({ json: { id: proposal.id, status: 'rejected' } });
  }

  private problem(route: Route, status: number, title: string) {
    const body: ProblemDetails = { title, status };
    return route.fulfill({ status, contentType: 'application/problem+json', body: JSON.stringify(body) });
  }
}
