import { validateProposalsCapability } from '../shared-kernel/validation-capability';
import type { Capability } from './capability';

/**
 * What the site knows about the person's session (ADR 0013). An expired session is a visitor
 * with a notice: the header is the visitor's one, and a banner explains what happened.
 * A signed-in person comes with the capabilities of the role (ADR 0019), never the role itself.
 */
export type Session =
  | { readonly status: 'checking' }
  | { readonly status: 'visitor'; readonly notice?: 'expired' }
  | { readonly status: 'signedIn'; readonly email: string; readonly capabilities: readonly Capability[] };

export const initialSession: Session = { status: 'checking' };

type LoadedAccount = { readonly email: string; readonly capabilities: readonly Capability[] };

/** The account read from the API (null: no session), and whether a session existed in this browser. */
export const sessionLoaded = (
  account: LoadedAccount | null,
  memory: { readonly hadSession: boolean },
): Session => {
  if (account) return { status: 'signedIn', email: account.email, capabilities: account.capabilities };
  return memory.hadSession ? { status: 'visitor', notice: 'expired' } : { status: 'visitor' };
};

/** Just signed in. Without capabilities, nothing is offered that the API might refuse (the safe side). */
export const signedIn = (email: string, capabilities: readonly Capability[] = []): Session => ({
  status: 'signedIn',
  email,
  capabilities,
});

export const signedOut = (): Session => ({ status: 'visitor' });

/** The person is signed in and the role allows proposing (capability "propose", ADR 0019). */
export const canPropose = (session: Session): boolean =>
  session.status === 'signedIn' && session.capabilities.includes('propose');

/**
 * The person is signed in and the role allows validating proposals (capability "validate-proposals", ADR 0019):
 * header link « Propositions à valider » and access to the validation queue (story 4).
 */
export const canValidateProposals = (session: Session): boolean =>
  session.status === 'signedIn' && session.capabilities.includes(validateProposalsCapability);

/**
 * The person is signed in and the role allows managing the list of tags (capability "manage-tags", story 8):
 * adding, renaming, describing and removing a tag on the page « Étiquettes ».
 */
export const canManageTags = (session: Session): boolean =>
  session.status === 'signedIn' && session.capabilities.includes('manage-tags');

export const noticeDismissed = (session: Session): Session =>
  session.status === 'visitor' ? { status: 'visitor' } : session;

/**
 * The person is signed in and the role allows managing the photos of the poses (capability "manage-photos", story 10):
 * a validator or an administrator.
 */
export const canManagePhotos = (session: Session): boolean =>
  session.status === 'signedIn' && session.capabilities.includes('manage-photos');

/**
 * The person is signed in and the role allows managing the videos of the transitions (capability "manage-videos", story
 * 12, Q230): a validator or an administrator.
 */
export const canManageVideos = (session: Session): boolean =>
  session.status === 'signedIn' && session.capabilities.includes('manage-videos');

/**
 * The person is signed in and keeps a repertoire (capability "keep-repertoire", story 15, ADR 0043): the boxes « Je sais
 * faire » on the page of a pose and the markers of the catalog.
 */
export const canKeepRepertoire = (session: Session): boolean =>
  session.status === 'signedIn' && session.capabilities.includes('keep-repertoire');
