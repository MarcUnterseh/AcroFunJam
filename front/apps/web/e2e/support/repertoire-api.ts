import type { BrowserContext, Route } from '@playwright/test';
import type { components } from '@acrofunjam/api-client/schema';
import type { CatalogApi } from './catalog-api';
import type { IdentityApi } from './identity-api';

type RepertoireResponse = components['schemas']['RepertoireResponse'];
type ProblemDetails = components['schemas']['ProblemDetails'];

export type PracticeRole = 'base' | 'flyer';
export type ItemKind = 'pose' | 'transition';

/** A mastery as the simulated repertoire keeps it: the element (by kind and id) and its roles. */
type StoredMastery = { kind: ItemKind; id: string; roles: Set<PracticeRole> };

/** Catalog order of the names (ADR 0017), enough for the scenarios of the site. */
const byCatalogOrder = (a: string, b: string) => a.localeCompare(b, 'en', { sensitivity: 'base' });
const roleOrder: readonly PracticeRole[] = ['base', 'flyer'];

/**
 * Simulated repertoire API (story 15, ADR 0043): the masteries of each account, by e-mail. GET /repertoire and
 * PUT / DELETE /repertoire/{poses|transitions}/{id}/practice-roles/{role} are answered by Playwright with bodies typed
 * by the generated OpenAPI schema, with the statuses and codes of the API: 401 without a session, 400
 * repertoire.unknown-practice-role, 404 repertoire.pose-not-found / repertoire.transition-not-found (declaring only).
 */
export class RepertoireApi {
  private readonly masteries = new Map<string, StoredMastery[]>();
  /** « Le répertoire d'Alice est momentanément impossible à charger »: GET /repertoire cannot be reached for them. */
  private readonly unloadable = new Set<string>();
  readonly requests: string[] = [];

  constructor(
    private readonly context: BrowserContext,
    private readonly identityApi: IdentityApi,
    private readonly catalogApi: CatalogApi,
  ) {}

  /** The person declared mastering the element in these roles (before the scenario, or through the site). */
  declare(email: string, kind: ItemKind, id: string, roles: readonly PracticeRole[]): void {
    const mine = this.of(email);
    let mastery = mine.find((stored) => stored.kind === kind && stored.id === id);
    if (!mastery) {
      mastery = { kind, id, roles: new Set() };
      mine.push(mastery);
    }
    for (const role of roles) mastery.roles.add(role);
  }

  withdraw(email: string, kind: ItemKind, id: string, role: PracticeRole): void {
    const mine = this.of(email);
    const mastery = mine.find((stored) => stored.kind === kind && stored.id === id);
    if (!mastery) return;
    mastery.roles.delete(role);
    if (mastery.roles.size === 0) mine.splice(mine.indexOf(mastery), 1);
  }

  /** The roles in which the person masters the element. */
  rolesOf(email: string, kind: ItemKind, id: string): PracticeRole[] {
    const mastery = this.of(email).find((stored) => stored.kind === kind && stored.id === id);
    return roleOrder.filter((role) => mastery?.roles.has(role));
  }

  makeUnloadable(email: string): void {
    this.unloadable.add(email.toLowerCase());
  }

  private of(email: string): StoredMastery[] {
    const key = email.toLowerCase();
    if (!this.masteries.has(key)) this.masteries.set(key, []);
    return this.masteries.get(key)!;
  }

  async start(): Promise<void> {
    await this.context.route('**/repertoire', (route) => this.handle(route, () => this.repertoire(route)));
    await this.context.route('**/repertoire/*/*/practice-roles/*', (route) =>
      this.handle(route, () => this.change(route)),
    );
  }

  private async handle(route: Route, answer: () => Promise<void>): Promise<void> {
    // A navigation of the browser to a page of the site is not a call to the API.
    if (route.request().resourceType() === 'document') return route.fallback();
    this.requests.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
    if (this.catalogApi.isUnreachable) return route.abort('connectionrefused');
    const account = this.identityApi.accountOf(route);
    if (!account) return this.problem(route, 401, 'Unauthorized');
    return answer();
  }

  private async repertoire(route: Route): Promise<void> {
    const email = this.identityApi.accountOf(route)!.email;
    if (this.unloadable.has(email.toLowerCase())) return route.abort('connectionrefused');
    const mine = this.of(email);
    const poses = mine
      .filter((mastery) => mastery.kind === 'pose')
      .flatMap((mastery) => {
        const pose = this.catalogApi.poseWithId(mastery.id);
        return pose
          ? [{ id: pose.id, name: pose.name, practiceRoles: roleOrder.filter((r) => mastery.roles.has(r)) }]
          : [];
      })
      .sort((a, b) => byCatalogOrder(a.name, b.name));
    const transitions = mine
      .filter((mastery) => mastery.kind === 'transition')
      .flatMap((mastery) => {
        const transition = this.catalogApi.transitions.find((published) => published.id === mastery.id);
        if (!transition) return [];
        const from = this.catalogApi.poseWithId(transition.fromPoseId)!;
        const to = this.catalogApi.poseWithId(transition.toPoseId)!;
        return [
          {
            id: transition.id,
            name: transition.name,
            fromPose: { id: from.id, name: from.name },
            toPose: { id: to.id, name: to.name },
            practiceRoles: roleOrder.filter((r) => mastery.roles.has(r)),
          },
        ];
      })
      .sort(
        (a, b) =>
          byCatalogOrder(a.fromPose.name, b.fromPose.name) ||
          byCatalogOrder(a.toPose.name, b.toPose.name) ||
          (a.name === null ? -1 : 0) - (b.name === null ? -1 : 0) ||
          byCatalogOrder(a.name ?? '', b.name ?? ''),
      );
    const body: RepertoireResponse = { poses, transitions };
    return route.fulfill({ json: body, headers: { 'Cache-Control': 'private, no-store' } });
  }

  private async change(route: Route): Promise<void> {
    const email = this.identityApi.accountOf(route)!.email;
    const [, , collection = '', id = '', , role = ''] = new URL(route.request().url()).pathname
      .split('/')
      .slice(-6);
    const kind: ItemKind = collection === 'poses' ? 'pose' : 'transition';
    if (role !== 'base' && role !== 'flyer')
      return this.problem(route, 400, 'repertoire.unknown-practice-role');
    if (route.request().method() === 'DELETE') {
      this.withdraw(email, kind, id, role);
      return route.fulfill({ status: 204 });
    }
    const published =
      kind === 'pose'
        ? this.catalogApi.poseWithId(id) !== undefined
        : this.catalogApi.transitions.some((transition) => transition.id === id);
    if (!published)
      return this.problem(
        route,
        404,
        kind === 'pose' ? 'repertoire.pose-not-found' : 'repertoire.transition-not-found',
      );
    this.declare(email, kind, id, [role]);
    return route.fulfill({ status: 204 });
  }

  private problem(route: Route, status: number, title: string) {
    const body: ProblemDetails = { title, status };
    return route.fulfill({ status, contentType: 'application/problem+json', body: JSON.stringify(body) });
  }
}
