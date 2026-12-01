import {
  createMasteryRecorder,
  masteredRoles,
  masteryCheckboxPrefix,
  masteryChoice,
  masteryFailureMessage,
  masteryItemName,
  masteryNotRecorded,
  myRepertoireLabels,
  posesCheckedAnnouncement,
  poseSuggestionButton,
  poseSuggestionQuestion,
  posesToSuggest,
  practiceRoles,
  repertoireLabels,
  withMastery,
  type MasteryBox,
  type MasteryFailure,
  type NamedItem,
  type PracticeRole,
  type Repertoire,
  type RepertoirePose,
  type TransitionOfPoses,
} from '@acrofunjam/core';
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link, useLocation } from 'react-router';
import { returnPathFrom } from '../identity/return-path';
import { useSession } from '../identity/SessionContext';
import { useAnnounce } from '../layout/Announcer';
import { Icon } from '../layout/Icon';
import { myRepertoirePath, signInPath } from '../paths';
import { useRepertoireGateway } from './RepertoireContext';
import { repertoireKey, repertoiresKey, useMyRepertoire } from './useMyRepertoire';

// Story 15 « Déclarer ce que je maîtrise » (à l'écran : « Je sais faire »): the boxes of the page of a pose
// (docs/design/composants/bloc-je-sais-faire.md).

/** A box of the page: its element named, so that the repertoire shown can be updated at once. */
export type NamedBox = MasteryBox & { readonly item: NamedItem };

/** How the recording of a box ended, as its block tells it (an expired session is told by the banner instead). */
export type BlockOutcome =
  { readonly ok: true } | { readonly ok: false; readonly wanted: boolean; readonly error: MasteryFailure };

/** What the page of a pose shows of the repertoire. */
export type MasteryState =
  /** Nobody signed in (once the session is known): the invitation, once per page (M10). */
  | { readonly status: 'visitor' }
  /** The session or the repertoire is not known yet: an inert silhouette keeps the place of the frame (décision B). */
  | { readonly status: 'loading' }
  /** The person keeps no repertoire: nothing. */
  | { readonly status: 'hidden' }
  /** M16: a message and « Réessayer » in place of the block of the pose, no box; `attempt` counts the failures. */
  | {
      readonly status: 'unavailable';
      readonly retrying: boolean;
      readonly attempt: number;
      readonly retry: () => void;
    }
  | {
      readonly status: 'ready';
      readonly repertoire: Repertoire;
      /** The state shown of a box: the one wanted while it is recorded, the recorded one otherwise. */
      readonly checked: (box: MasteryBox) => boolean;
      readonly want: (box: NamedBox, checked: boolean, report: (outcome: BlockOutcome) => void) => void;
      /** Grows when « Réessayer » loaded the repertoire: the first box of the pose takes the focus. */
      readonly focusRequest: number;
    };

const MasteryContext = createContext<MasteryState>({ status: 'hidden' });

/** The repertoire and the boxes of the page, as MasteryProvider gives them. */
export const useMastery = (): MasteryState => useContext(MasteryContext);

/**
 * UX-99: the failures of the boxes whose block left the screen before the answer (the person went to another page):
 * told at once, then kept for the block, which shows them when it comes back. A block is named by its element.
 */
type LeftFailures = {
  readonly report: (block: string, box: NamedBox, outcome: BlockOutcome) => void;
  readonly kept: (block: string) => ReadonlyMap<string, string>;
  readonly shown: (block: string) => void;
};

const LeftFailuresContext = createContext<LeftFailures>({
  report: () => undefined,
  kept: () => new Map(),
  shown: () => undefined,
});

/**
 * The pages that show boxes ask for the repertoire while they are shown: it is read for them only, never for the other
 * pages, and kept in the cache between them (UX-99: no silhouette when coming back).
 */
const MasteryDemandContext = createContext<() => () => void>(() => () => undefined);

/** Asks for the repertoire while the calling page is shown. */
export function useMasteryDemand() {
  const demand = useContext(MasteryDemandContext);
  useEffect(() => demand(), [demand]);
}

/**
 * The repertoire and the boxes of the site, above the routes (UX-99: a box recorded after leaving its page is still
 * told, and the repertoire is kept between the pages): one recorder, so that a washing machine shown twice has the same
 * state in both sections (UX-81). A recorded box updates the repertoire shown at once, then it is read again. A mastery not
 * recorded for want of a session: the banner says what was not recorded and takes the focus (UX-80, décision A).
 */
export function MasteryProvider({ children }: { readonly children: ReactNode }) {
  const gateway = useRepertoireGateway();
  const queryClient = useQueryClient();
  const announce = useAnnounce();
  const { session, sessionExpired } = useSession();
  const [demands, setDemands] = useState(0);
  const [demand] = useState(() => () => {
    setDemands((count) => count + 1);
    return () => setDemands((count) => count - 1);
  });
  const { keeps, data: repertoire, error, refetch } = useMyRepertoire(demands > 0);
  const [, rendered] = useReducer((n: number) => n + 1, 0);
  // M13: one recorder per account signed in, which updates the repertoire of that account only, and the failures left
  // by its blocks; kept when the session expires, so that the banner can say what was not recorded.
  const [account, setAccount] = useState('');
  if (session.status === 'signedIn' && session.email !== account) setAccount(session.email);
  const recorderFor = (email: string) => ({
    account: email,
    recorder: createMasteryRecorder<NamedBox>({
      gateway,
      recorded: ({ item, role }, declared) => {
        queryClient.setQueryData<Repertoire>(
          repertoireKey(email),
          (shown) => shown && withMastery(shown, item, role, declared),
        );
        void queryClient.invalidateQueries({ queryKey: repertoiresKey });
      },
      onChange: rendered,
    }),
    leftByBlock: new Map<string, ReadonlyMap<string, string>>(),
  });
  const [owned, setOwned] = useState(() => recorderFor(account));
  if (owned.account !== account) setOwned(recorderFor(account));
  const { recorder } = owned;
  const leftByBlock = useRef(owned.leftByBlock);
  useEffect(() => {
    leftByBlock.current = owned.leftByBlock;
  }, [owned]);
  const [leftFailures] = useState<LeftFailures>(() => ({
    report: (block, box, outcome) => {
      const failures = new Map(leftByBlock.current.get(block));
      if (outcome.ok) failures.delete(keyOf(box));
      else {
        const message = masteryFailureMessage(box.item, box.role, outcome.wanted, outcome.error);
        failures.set(keyOf(box), message);
        announce(message);
      }
      leftByBlock.current.set(block, failures);
    },
    kept: (block) => leftByBlock.current.get(block) ?? new Map(),
    shown: (block) => {
      leftByBlock.current.delete(block);
    },
  }));
  const [retrying, setRetrying] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [focusRequest, setFocusRequest] = useState(0);
  const notRecorded = useRef<string[]>([]);

  useEffect(() => {
    if (session.status === 'signedIn') notRecorded.current = [];
  }, [session.status]);

  const want = useCallback(
    (box: NamedBox, checked: boolean, report: (outcome: BlockOutcome) => void) =>
      recorder.want(box, checked, (outcome) => {
        if (outcome.ok) return report(outcome);
        const { error: failure } = outcome;
        if (failure.kind !== 'session-expired')
          return report({ ok: false, wanted: outcome.wanted, error: failure });
        const choice = masteryChoice(masteryItemName(box.item), box.role);
        if (!notRecorded.current.includes(choice)) notRecorded.current = [...notRecorded.current, choice];
        sessionExpired({ notRecorded: masteryNotRecorded(notRecorded.current), focusBanner: true });
      }),
    [recorder, sessionExpired],
  );

  let state: MasteryState;
  if (session.status === 'visitor') state = { status: 'visitor' };
  else if (session.status === 'checking') state = { status: 'loading' };
  else if (!keeps) state = { status: 'hidden' };
  else if (repertoire) {
    const shown = repertoire;
    state = {
      status: 'ready',
      repertoire: shown,
      checked: (box) => recorder.wanted(box) ?? masteredRoles(shown, box.item).includes(box.role),
      want,
      focusRequest,
    };
  } else if (error || retrying)
    state = {
      status: 'unavailable',
      retrying,
      attempt,
      retry: () => {
        setRetrying(true);
        void refetch()
          .then((result) => {
            if (result.isSuccess) setFocusRequest((request) => request + 1);
            else setAttempt((failures) => failures + 1);
          })
          .finally(() => setRetrying(false));
      },
    };
  else state = { status: 'loading' };

  return (
    <MasteryDemandContext.Provider value={demand}>
      <LeftFailuresContext.Provider value={leftFailures}>
        <MasteryContext.Provider value={state}>{children}</MasteryContext.Provider>
      </LeftFailuresContext.Provider>
    </MasteryDemandContext.Provider>
  );
}

function keyOf({ item, role }: MasteryBox) {
  return `${item.kind}:${item.id}:${role}`;
}

/**
 * The failures of a block, shown under it (UX-78): one per box, each kept until that box is recorded, so that a pose
 * recorded does not hide the failure of another one (suggestion of two poses). `block` names its element: a failure
 * that comes once the block left the screen is told, then shown when it comes back (UX-99).
 */
export function useFailureReports(block: string) {
  const leftFailures = useContext(LeftFailuresContext);
  const [failures, setFailures] = useState<ReadonlyMap<string, string>>(() => leftFailures.kept(block));
  const onScreen = useRef(false);
  useEffect(() => {
    onScreen.current = true;
    leftFailures.shown(block);
    return () => {
      onScreen.current = false;
    };
  }, [leftFailures, block]);
  const reportFor = (box: NamedBox) => (outcome: BlockOutcome) => {
    if (!onScreen.current) return leftFailures.report(block, box, outcome);
    setFailures((current) => {
      const next = new Map(current);
      if (outcome.ok) next.delete(keyOf(box));
      else next.set(keyOf(box), masteryFailureMessage(box.item, box.role, outcome.wanted, outcome.error));
      return next;
    });
  };
  return { failures: [...failures.values()], reportFor };
}

/** The compact alert under a block (rendu de rangee-videos.md). */
export function MasteryAlert({ message }: { readonly message: string }) {
  return (
    <div className="mastery-alert">
      <Icon name="error" />
      <p role="alert">{message}</p>
    </div>
  );
}

/**
 * The fieldset « Je sais faire » and its two boxes in pills (UX-74): each label starts with a hidden prefix, never an
 * aria-label (UX-75): « Je sais faire Bird en base ».
 */
export function MasteryChoices({
  variant,
  item,
  itemName,
  helpId,
  checked,
  onChange,
  boxRef,
}: {
  /** « row »: a row of the page « Ce que je sais faire » (story 15b, UX-93): the legend names the element, hidden. */
  readonly variant: 'pose' | 'transition' | 'row';
  readonly item: NamedItem;
  readonly itemName: string;
  readonly helpId?: string;
  readonly checked: (box: MasteryBox) => boolean;
  readonly onChange: (role: PracticeRole, checked: boolean) => void;
  readonly boxRef?: (role: PracticeRole, box: HTMLInputElement | null) => void;
}) {
  return (
    <fieldset className={`mastery mastery--${variant}`} aria-describedby={helpId}>
      {variant === 'row' ? (
        <legend className="visually-hidden">{masteryCheckboxPrefix(itemName)}</legend>
      ) : (
        <legend className="mastery__legend">{repertoireLabels.legend}</legend>
      )}
      {helpId && (
        <p className="mastery__help" id={helpId}>
          {repertoireLabels.help}
        </p>
      )}
      <div className="mastery__choices">
        {practiceRoles.map((role) => (
          <label key={role} className={`mastery-choice mastery-choice--${role}`}>
            <input
              ref={(box) => boxRef?.(role, box)}
              type="checkbox"
              checked={checked({ item, role })}
              onChange={(event) => onChange(role, event.target.checked)}
            />
            <span>
              {/* The space outside the hidden part: the accessible name reads « Je sais faire Bird en base ». */}
              <span className="visually-hidden">{masteryCheckboxPrefix(itemName)}</span>
              {` ${repertoireLabels.roles[role]}`}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * While the session or the repertoire is not known (décision B): the frame of the pose, with the size of the block but
 * nothing in it, hidden from assistive technologies and without any box.
 */
function MasterySilhouette() {
  return (
    <div className="mastery-panel mastery-panel--loading" aria-hidden="true">
      <div className="mastery mastery--pose">
        <span className="mastery__legend">{repertoireLabels.legend}</span>
        <span className="mastery__help">{repertoireLabels.help}</span>
        <span className="mastery__choices">
          {practiceRoles.map((role) => (
            <span key={role} className="mastery-choice">
              {repertoireLabels.roles[role]}
            </span>
          ))}
        </span>
      </div>
      {/* The same last line as the block (story 15b, D8), so that the frame keeps its height. */}
      <p className="mastery__more">
        <span>{myRepertoireLabels.allKnownLink}</span>
      </p>
    </div>
  );
}

/**
 * At the top of the body of the page of a pose (UX-72), one frame for five states: the block of the pose, the
 * invitation of a visitor (M10), the message « Impossible de charger… » (M16), the silhouette while loading, or nothing
 * for a person who keeps no repertoire.
 */
export function PoseMastery({ pose }: { readonly pose: { readonly id: string; readonly name: string } }) {
  const state = useContext(MasteryContext);
  const helpId = useId();
  const location = useLocation();
  const { failures, reportFor } = useFailureReports(`pose:${pose.id}`);
  useMasteryDemand();
  const firstBox = useRef<HTMLInputElement | null>(null);
  const focusRequest = state.status === 'ready' ? state.focusRequest : 0;
  const focusHandled = useRef(focusRequest);

  // « Réessayer » loaded the repertoire: its button is gone, the first box takes the focus.
  useEffect(() => {
    if (focusRequest === focusHandled.current) return;
    focusHandled.current = focusRequest;
    firstBox.current?.focus();
  }, [focusRequest]);

  if (state.status === 'loading') return <MasterySilhouette />;
  if (state.status === 'visitor')
    return (
      <div className="mastery-panel mastery-invitation">
        <p>{repertoireLabels.invitation}</p>
        <Link to={signInPath(returnPathFrom(location))}>{repertoireLabels.signIn}</Link>
      </div>
    );
  if (state.status === 'unavailable')
    return (
      <div className="mastery-alert mastery-unavailable">
        <Icon name="error" />
        <div className="mastery-unavailable__content">
          {/* A new node at each failure: read again by screen readers. */}
          <p role="alert" key={state.attempt}>
            {repertoireLabels.loadingFailed}
          </p>
          <button
            type="button"
            className="button button--secondary"
            aria-disabled={state.retrying || undefined}
            onClick={() => (state.retrying ? undefined : state.retry())}
          >
            {state.retrying ? repertoireLabels.retrying : repertoireLabels.retry}
          </button>
        </div>
      </div>
    );
  if (state.status !== 'ready') return null;

  const item: NamedItem = { kind: 'pose', id: pose.id, name: pose.name };
  return (
    <div className="mastery-panel">
      <MasteryChoices
        variant="pose"
        item={item}
        itemName={pose.name}
        helpId={helpId}
        checked={state.checked}
        onChange={(role, checked) => state.want({ item, role }, checked, reportFor({ item, role }))}
        boxRef={(role, box) => {
          if (role === practiceRoles[0]) firstBox.current = box;
        }}
      />
      {failures.map((failure) => (
        <MasteryAlert key={failure} message={failure} />
      ))}
      {/* Story 15b (D8): the last line of the frame, outside the group of boxes: a link, never a button. */}
      <p className="mastery__more">
        <Link to={myRepertoirePath}>{myRepertoireLabels.allKnownLink}</Link>
      </p>
    </div>
  );
}

/** The boxes of a pose, once the repertoire is known (story 15b: a row of the page « Ce que je sais faire »). */
export function usePoseBoxes(pose: { readonly id: string; readonly name: string }) {
  const state = useMastery();
  const { failures, reportFor } = useFailureReports(`pose:${pose.id}`);
  if (state.status !== 'ready') return null;
  const item: NamedItem = { kind: 'pose', id: pose.id, name: pose.name };
  return {
    item,
    itemName: pose.name,
    checked: state.checked,
    change: (role: PracticeRole, checked: boolean) =>
      state.want({ item, role }, checked, reportFor({ item, role })),
    failures,
  };
}

/** The boxes of a transition and the suggestion of its poses (M15), once the repertoire is known. */
export type TransitionBoxes = {
  readonly item: NamedItem;
  readonly itemName: string;
  readonly checked: (box: MasteryBox) => boolean;
  readonly change: (role: PracticeRole, checked: boolean) => void;
  readonly boxRef: (role: PracticeRole, box: HTMLInputElement | null) => void;
  readonly failures: readonly string[];
  /** The poses suggested in the role just checked, not yet checked in it; null when there is nothing to suggest. */
  readonly suggestion: { readonly role: PracticeRole; readonly poses: readonly RepertoirePose[] } | null;
  readonly accept: (role: PracticeRole) => void;
};

/**
 * The boxes of a transition and the suggestion of its poses (M15), shared by the page of a pose and the page « Ce que
 * je sais faire » (story 15b, R5): shown once a box is checked, for the role checked and the poses not yet checked in
 * that role; told once when it appears; gone when used, when the transition is unchecked or could not be recorded.
 * Accepting checks the poses where they are, scrolls nothing and gives the focus back to the box (UX-100).
 */
export function useTransitionSuggestion(transition: TransitionOfPoses): TransitionBoxes | null {
  const state = useMastery();
  const announce = useAnnounce();
  const { failures, reportFor } = useFailureReports(`transition:${transition.id}`);
  const [suggested, setSuggested] = useState<PracticeRole | null>(null);
  const boxes = useRef<Partial<Record<PracticeRole, HTMLInputElement | null>>>({});
  if (state.status !== 'ready') return null;

  const item: NamedItem = { kind: 'transition', ...transition };
  const posesFor = (role: PracticeRole) =>
    posesToSuggest(state.repertoire, transition, role).filter(
      (pose) => !state.checked({ item: { kind: 'pose', id: pose.id }, role }),
    );
  const poses = suggested ? posesFor(suggested) : [];

  const change = (role: PracticeRole, checked: boolean) => {
    if (checked) {
      setSuggested(role);
      const toSuggest = posesFor(role);
      if (toSuggest.length > 0)
        announce(`${poseSuggestionQuestion(role)} ${poseSuggestionButton(toSuggest, role)}`);
    } else if (role === suggested) setSuggested(null);
    const report = reportFor({ item, role });
    state.want({ item, role }, checked, (outcome) => {
      // Not recorded in the role suggested: its poses are no longer suggested.
      if (!outcome.ok && checked) setSuggested((current) => (current === role ? null : current));
      report(outcome);
    });
  };

  const accept = (role: PracticeRole) => {
    setSuggested(null);
    for (const pose of poses) {
      const box: NamedBox = { item: { kind: 'pose', ...pose }, role };
      state.want(box, true, reportFor(box));
    }
    // The button disappears: the focus goes back to the box just checked, and what was checked is told.
    boxes.current[role]?.focus();
    announce(posesCheckedAnnouncement(poses, role));
  };

  return {
    item,
    itemName: masteryItemName(item),
    checked: state.checked,
    change,
    boxRef: (role, box) => {
      boxes.current[role] = box;
    },
    failures,
    suggestion: suggested && poses.length > 0 ? { role: suggested, poses } : null,
    accept,
  };
}

/** The suggestion of the poses (M15), under the boxes of the transition. */
export function MasterySuggestion({ boxes }: { readonly boxes: TransitionBoxes }) {
  const { suggestion, accept } = boxes;
  if (!suggestion) return null;
  return (
    <div className="mastery-suggestion">
      <p>{poseSuggestionQuestion(suggestion.role)}</p>
      <button type="button" className="button button--secondary" onClick={() => accept(suggestion.role)}>
        <Icon name="check" />
        {poseSuggestionButton(suggestion.poses, suggestion.role)}
      </button>
    </div>
  );
}

/**
 * In each transition of the page of a pose, right after its difficulties (UX-73): its block, then its failures and the
 * suggestion of its poses (M15).
 */
export function TransitionMastery({ transition }: { readonly transition: TransitionOfPoses }) {
  const boxes = useTransitionSuggestion(transition);
  if (!boxes) return null;
  return (
    <>
      <MasteryChoices
        variant="transition"
        item={boxes.item}
        itemName={boxes.itemName}
        checked={boxes.checked}
        onChange={boxes.change}
        boxRef={boxes.boxRef}
      />
      {boxes.failures.map((failure) => (
        <MasteryAlert key={failure} message={failure} />
      ))}
      <MasterySuggestion boxes={boxes} />
    </>
  );
}
