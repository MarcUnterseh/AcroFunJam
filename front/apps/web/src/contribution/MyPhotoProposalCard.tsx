import {
  myProposalsLabels,
  photoAdjustmentLine,
  photoCreditLabel,
  photoProposalCardLabels as labels,
  photoProposalStatusLabel,
  posePhotoLabels,
  submittedLine,
  validationLabels,
  withdrawPhotoProposal,
  withdrawalFailureMessage,
  type MyPosePhotoProposal,
  type PhotoSources,
  type WithdrawalError,
} from '@acrofunjam/core';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useSession } from '../identity/SessionContext';
import { FormAlert } from '../layout/form-controls';
import { Icon } from '../layout/Icon';
import { contactAddress, contactMailto } from '../legal/legal-facts';
import { posePath } from '../paths';
import { usePhotoProposalPorts } from './PhotoProposalContext';
import { ValueChangeList } from './ValueChangeList';

const icons = { clock: 'clock', success: 'success', information: 'info' } as const;

/**
 * A proposed photo, whole on the mat (carte-photo-proposee.md, « L'aperçu »): capped in height (320 in the queue, 240 in
 * « Mes propositions »), « Photo indisponible. » when it cannot be loaded. The queue makes it a button that enlarges it.
 */
export function ProposedPhotoPreview({
  sources,
  alt,
  width,
  height,
  variant,
}: {
  readonly sources: PhotoSources;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
  readonly variant: 'review' | 'follow-up';
}) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <div className="proposal-photo__unavailable">
        <Icon name="photo" />
        <span>{posePhotoLabels.unavailable}</span>
      </div>
    );
  return (
    <img
      className={`photo-img proposal-photo__img proposal-photo__img--${variant}`}
      src={sources.page}
      alt={alt}
      width={width}
      height={height}
      onError={() => setFailed(true)}
    />
  );
}

/** The alternative text of a proposed photo, or « Aucun » (not a typed value). */
export function AltTextTerm({ altText }: { readonly altText: string | null }) {
  return (
    <dl className="alt-text">
      <dt>{labels.altText}</dt>
      <dd className={altText === null ? 'alt-text__none' : undefined}>{altText ?? labels.noAltText}</dd>
    </dl>
  );
}

/** The adjusted texts of a photo « proposé → retenu », a removed alternative text as « aucun ». */
export function PhotoAdjustmentList({
  adjustments,
}: {
  readonly adjustments: readonly Parameters<typeof photoAdjustmentLine>[0][];
}) {
  const lines = adjustments.map((adjustment) => {
    const { label, proposed, retained } = photoAdjustmentLine(adjustment);
    return { key: adjustment.field, term: label, before: proposed, after: retained };
  });
  return (
    <ValueChangeList
      lines={lines}
      readingKey={validationLabels.summaryKey}
      beforeLabel={validationLabels.summaryProposed}
      afterLabel={validationLabels.summaryRetained}
    />
  );
}

/** A sentence around the contact address, written as a mailto link. */
function AroundContact({ parts }: { readonly parts: { readonly before: string; readonly after: string } }) {
  return (
    <>
      {parts.before}
      <a href={contactMailto}>{contactAddress}</a>
      {parts.after}
    </>
  );
}

/**
 * The withdrawal of a pending photo (carte-photo-proposee.md, « Mes propositions : retrait », P18): confirmed in place,
 * never in red; an outage keeps the confirmation open.
 */
function Withdrawal({
  proposal,
  onWithdrawn,
  onRefused,
}: {
  readonly proposal: MyPosePhotoProposal;
  readonly onWithdrawn: () => void;
  readonly onRefused: (error: WithdrawalError) => void;
}) {
  const { gateway } = usePhotoProposalPorts();
  const { sessionExpired } = useSession();
  const [asking, setAsking] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<WithdrawalError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const questionId = useId();
  const question = useRef<HTMLParagraphElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);
  const pose = proposal.pose.name;

  useEffect(() => {
    if (asking) question.current?.focus();
    else if (wasAsking.current) opener.current?.focus();
    wasAsking.current = asking;
  }, [asking]);

  const withdraw = async () => {
    if (sending) return;
    setSending(true);
    setFailure(null);
    const result = await withdrawPhotoProposal(gateway, proposal.id);
    setSending(false);
    if (result.ok) return onWithdrawn();
    if (result.error.kind === 'session-expired') sessionExpired();
    if (result.error.kind === 'already-decided' || result.error.kind === 'not-found')
      return onRefused(result.error);
    setFailure(result.error);
    setAttempt((n) => n + 1);
  };

  return (
    <div className="my-proposal__withdraw">
      {asking ? (
        <div className="form-confirm" role="group" aria-labelledby={questionId}>
          <p ref={question} id={questionId} tabIndex={-1} className="form-confirm__question">
            {labels.withdrawQuestion(pose)}
          </p>
          <p className="form-confirm__text">{labels.withdrawText}</p>
          {failure && (
            <FormAlert key={attempt}>
              <Icon name="error" />
              <div className="form-alert__content">
                <p>{withdrawalFailureMessage(failure.kind)}</p>
              </div>
            </FormAlert>
          )}
          <div className="zone-actions">
            <button
              type="button"
              className="button button--secondary"
              aria-disabled={sending || undefined}
              onClick={() => void withdraw()}
            >
              {sending ? labels.withdrawing : labels.withdraw}
            </button>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => {
                setFailure(null);
                setAsking(false);
              }}
            >
              {labels.keep}
            </button>
          </div>
        </div>
      ) : (
        <button
          ref={opener}
          type="button"
          className="button button--secondary"
          onClick={() => setAsking(true)}
        >
          {labels.withdraw}{' '}
          <span className="visually-hidden">
            {labels.withdrawName(pose).slice(labels.withdraw.length + 1)}
          </span>
        </button>
      )}
    </div>
  );
}

/**
 * A photo proposal of the requester (docs/design/composants/carte-photo-proposee.md, « Mes propositions »): what became
 * of it first, then the preview to recognise it (inert), its credit and its alternative text; a pending photo can be
 * withdrawn, an accepted one leads to its pose and says how to have it removed.
 */
export function MyPhotoProposalCard({
  proposal,
  onWithdrawn,
  onDecidedMeanwhile,
}: {
  readonly proposal: MyPosePhotoProposal;
  /** The photo is withdrawn: the list replaces the card with a report (UX-69). */
  readonly onWithdrawn: () => void;
  /** Decided meanwhile: the list reads the proposals again, to present the new status. */
  readonly onDecidedMeanwhile: () => void;
}) {
  const titleId = useId();
  const submittedId = useId();
  const [notice, setNotice] = useState<string | null>(null);
  // The withdrawal refused (already decided): the notice takes the focus, the button that had it is gone.
  const noticeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);
  const submitted = submittedLine(proposal.submittedAt);
  const pose = proposal.pose.name;
  const status = photoProposalStatusLabel(proposal, pose);
  const { photo } = proposal;
  const published =
    !proposal.removedFromPose &&
    (proposal.status.kind === 'accepted' ||
      proposal.status.kind === 'accepted-with-adjustments' ||
      proposal.status.kind === 'published-directly');

  return (
    <article
      className="proposal-card my-proposal proposal-card--photo"
      aria-labelledby={titleId}
      aria-describedby={submittedId}
    >
      <h2 id={titleId} className="proposal-card__name">
        {labels.title(pose)}
      </h2>
      <p id={submittedId} className="my-proposal__submitted">
        {submitted.before}
        <time dateTime={proposal.submittedAt.toISOString()}>{submitted.day}</time>
      </p>
      <div className="my-proposal__decision">
        {notice && (
          <FormAlert ref={noticeRef} variant="info">
            <Icon name="info" />
            <div className="form-alert__content">
              <p>{notice}</p>
            </div>
          </FormAlert>
        )}
        <div className={`my-proposal-status my-proposal-status--${status.tone}`}>
          <Icon name={icons[status.symbol]} />
          <div>
            <p className="my-proposal-status__text">
              {status.prefix && <span className="visually-hidden">{status.prefix}</span>}
              {status.text}
              {status.day && <time dateTime={status.day.dateTime}>{status.day.label}</time>}
            </p>
            {status.consequences.map((consequence) => (
              <p key={consequence} className="my-proposal-status__consequence">
                {consequence}
              </p>
            ))}
          </div>
        </div>
        {proposal.status.kind === 'accepted-with-adjustments' && (
          <div className="adjustment-summary my-proposal__adjustments">
            <h3 className="proposal-card__zone-title">{myProposalsLabels.adjustmentsTitle}</h3>
            <PhotoAdjustmentList adjustments={proposal.status.adjustments} />
          </div>
        )}
        {proposal.status.kind === 'accepted-with-adjustments' && proposal.status.message && (
          <div className="my-proposal__validator-text">
            <p className="my-proposal__validator-text-label">{myProposalsLabels.message}</p>
            <p className="my-proposal__validator-text-content">{proposal.status.message}</p>
          </div>
        )}
        {proposal.status.kind === 'rejected' && (
          <div className="my-proposal__validator-text">
            <p className="my-proposal__validator-text-label">{myProposalsLabels.reason}</p>
            <p className="my-proposal__validator-text-content">{proposal.status.reason}</p>
          </div>
        )}
        {published && (
          <div className="my-proposal__published">
            <Link to={posePath(proposal.pose.id)} className="text-link">
              {labels.seePose(pose)}
            </Link>
            <p className="my-proposal__contact">
              <AroundContact parts={labels.contact(pose)} />
            </p>
          </div>
        )}
      </div>
      <div className="my-proposal__photo">
        {proposal.preview && (
          <figure className="proposal-photo proposal-photo--follow-up">
            <div className="proposal-photo__frame">
              <ProposedPhotoPreview
                sources={proposal.preview}
                alt={photo.altText ?? labels.previewAlt(pose)}
                width={photo.width}
                height={photo.height}
                variant="follow-up"
              />
            </div>
            <figcaption className="proposal-photo__credit">{photoCreditLabel(photo.credit)}</figcaption>
          </figure>
        )}
        <AltTextTerm altText={photo.altText} />
      </div>
      {proposal.status.kind === 'pending' && (
        <Withdrawal
          proposal={proposal}
          onWithdrawn={onWithdrawn}
          onRefused={(error) => {
            setNotice(withdrawalFailureMessage(error.kind));
            onDecidedMeanwhile();
          }}
        />
      )}
    </article>
  );
}

/** UX-69: the report of a withdrawal, in place of the card until the page is loaded again (information variant). */
export function WithdrawalReport({ pose }: { readonly pose: string }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <div className="decision-report decision-report--rejected">
      <Icon name="info" />
      <div className="decision-report__content">
        <h2 ref={title} tabIndex={-1} className="decision-report__title">
          {labels.withdrawn(pose)}
        </h2>
      </div>
    </div>
  );
}
