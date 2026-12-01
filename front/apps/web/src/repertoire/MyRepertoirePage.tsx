import {
  canKeepRepertoire,
  countMasteries,
  masteryCounter,
  myRepertoireLabels,
  noKnownMatchMessage,
  noMatchMessage,
  posesWithPresentedTransitions,
  repertoireChecklist,
  repertoireViews,
  searchAnnouncement,
  sectionEmptyMessage,
  sectionNoMatchMessage,
  transitionGroupTitle,
  viewAnnouncement,
  type PoseSummary,
  type Repertoire,
  type RepertoireView,
  type SectionOutcome,
  type TransitionSummary,
} from '@acrofunjam/core';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigationType, useSearchParams, type Location } from 'react-router';
import { usePublishedPoses } from '../catalog/usePublishedPoses';
import { usePublishedTransitions } from '../catalog/usePublishedTransitions';
import { returnPathFrom } from '../identity/return-path';
import { useSession } from '../identity/SessionContext';
import { useAnnounce } from '../layout/Announcer';
import { Icon } from '../layout/Icon';
import { TileRadioGroup } from '../layout/TileRadioGroup';
import { useBusyMain } from '../layout/useBusyMain';
import {
  catalogPath,
  myRepertoireSearchParams,
  readMyRepertoireAddress,
  signInPath,
  type MyRepertoireAddress,
} from '../paths';
import { useMastery, useMasteryDemand } from './Mastery';
import { myRepertoirePageState } from './my-repertoire-page-state';
import { PoseRow, RepertoireSkeleton, TransitionRow, transitionGroupId } from './RepertoireRows';

// Story 15b « Mon répertoire » (docs/design/ecrans/15b-ce-que-je-sais-faire.md, ADR 0044): the whole published catalog
// with the boxes « Je sais faire », restricted by a view and a search kept in the address.

const posesTitleId = 'je-sais-faire-poses';
const transitionsTitleId = 'je-sais-faire-transitions';
const searchFieldId = 'je-sais-faire-recherche';

/** UX-101: the search is told about half a second after the last key. */
const searchAnnouncementDelay = 500;
/** UX-108: the loading is told after about a second only. */
const loadingStatusDelay = 1000;

/**
 * R13 (UX-92, UX-99): where the page was left, by entry of the history, found again when coming back: its scroll
 * position, and the link followed (a pose, a transition), which takes the focus back.
 */
const leftEntries = new Map<string, { readonly scroll: number; readonly link: string | null }>();

/** The link of a row followed to leave the page: its address, as written in the page. */
const rowLinkOf = (target: EventTarget | null) =>
  target instanceof Element
    ? (target.closest('.repertoire-list a[href]')?.getAttribute('href') ?? null)
    : null;

/** The link of a row named by its address, if it is still on the page. */
const rowLinkTo = (href: string) =>
  [...document.querySelectorAll<HTMLAnchorElement>('.repertoire-list a[href]')].find(
    (link) => link.getAttribute('href') === href,
  );

/**
 * The state of an address written by the page itself (R13): the entry of the history it replaces, so that the scroll
 * positions are kept by entry and not by key typed, and so that an address changed from outside is told apart.
 */
type OwnAddress = { readonly myRepertoireEntry: string };
const ownEntry = (location: Location) => (location.state as Partial<OwnAddress> | null)?.myRepertoireEntry;
const entryOf = (location: Location) => ownEntry(location) ?? location.key;

/** Gives the focus to an element of the page (a title with tabIndex=-1), bringing it into view. */
const focusById = (id: string) => {
  const target = document.getElementById(id);
  if (!target) return false;
  if (typeof target.scrollIntoView === 'function') target.scrollIntoView({ block: 'start' });
  target.focus({ preventScroll: true });
  return true;
};

/** UX-95: a link within the page, which gives the focus to its target instead of changing the address. */
function PageLink({
  target,
  className = 'page-link',
  children,
}: {
  readonly target: string;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return (
    <a
      className={className}
      href={`#${target}`}
      onClick={(event) => {
        event.preventDefault();
        focusById(target);
      }}
    >
      {children}
    </a>
  );
}

/** The counter (R8): one line per role, never told (UX-77), never a score. */
function MasteryCounter({ repertoire }: { readonly repertoire: Repertoire }) {
  const said = masteryCounter(countMasteries(repertoire));
  if (said.kind === 'nothing') return <p className="repertoire-count">{said.text}</p>;
  return (
    <p className="repertoire-count">
      {said.lines.map((line, index) => (
        <span key={line.role} className={`repertoire-count__role repertoire-count__role--${line.role}`}>
          <span>
            <strong>{line.label}</strong> {line.count}
          </span>
          {index < said.lines.length - 1 && ' '}
        </span>
      ))}
    </p>
  );
}

/** The search field (champ-recherche.md): a magnifier, « Effacer la recherche » when not empty; « Échap » clears too. */
function SearchField({
  value,
  onChange,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const clear = () => {
    onChange('');
    field.current?.focus();
  };
  return (
    <search className="field field--search">
      <label htmlFor={searchFieldId}>{myRepertoireLabels.search}</label>
      <div className="field__search">
        <Icon name="search" />
        <input
          ref={field}
          id={searchFieldId}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && value !== '') {
              event.preventDefault();
              clear();
            }
            // « Entrée » closes the virtual keyboard; nothing is sent.
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        {value !== '' && (
          <button type="button" className="field__clear" onClick={clear}>
            <Icon name="close" />
            <span className="visually-hidden">{myRepertoireLabels.clearSearch}</span>
          </button>
        )}
      </div>
    </search>
  );
}

/** A section (« Poses », « Transitions »): its title, then its list, or the sentence saying why it is empty. */
function Section({
  titleId,
  title,
  outcome,
  emptyMessage,
  children,
}: {
  readonly titleId: string;
  readonly title: string;
  readonly outcome: SectionOutcome;
  readonly emptyMessage: string;
  readonly children: ReactNode;
}) {
  if (outcome === 'omitted') return null;
  return (
    <section className="repertoire-section" aria-labelledby={titleId}>
      <h2 id={titleId} tabIndex={-1}>
        {title}
      </h2>
      {outcome === 'presented' ? (
        <>
          {children}
          <PageLink target={searchFieldId}>{myRepertoireLabels.backToSearch}</PageLink>
        </>
      ) : (
        <p className="repertoire-section__empty">{emptyMessage}</p>
      )}
    </section>
  );
}

/** The page once the catalog and the repertoire are known: counter, help, search, views, then the two sections. */
function Checklist({
  poses,
  transitions,
  repertoire,
}: {
  readonly poses: readonly PoseSummary[];
  readonly transitions: readonly TransitionSummary[];
  readonly repertoire: Repertoire;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigationType = useNavigationType();
  // The address keeps the view and the search (R13); the page answers at once, the address follows.
  const [address, setAddress] = useState(() => readMyRepertoireAddress(searchParams));
  const { view, search } = address;
  const announce = useAnnounce();
  const viewRadios = useRef<HTMLDivElement>(null);
  // D3 (UX-104): the repertoire retained at the loading, the last change of view or search; the boxes read the current one.
  const [retained, setRetained] = useState(repertoire);
  // An address changed from outside the page (the link of the header, the history): the page follows it.
  const [seenEntry, setSeenEntry] = useState(location.key);
  if (location.key !== seenEntry) {
    setSeenEntry(location.key);
    const written = navigationType === 'REPLACE' && ownEntry(location) !== undefined;
    if (!written) {
      setAddress(readMyRepertoireAddress(searchParams));
      setRetained(repertoire);
    }
  }
  const catalog = { poses, transitions };
  const checklist = repertoireChecklist(catalog, retained, view, search);
  const { outcome } = checklist;
  const withTransitions = posesWithPresentedTransitions(checklist);
  const transitionCount = checklist.groups.reduce((count, group) => count + group.transitions.length, 0);
  const viewName = useId();

  const go = (next: MyRepertoireAddress) => {
    setAddress(next);
    setRetained(repertoire);
    // R13 (UX-92): replaced, never an entry of the history per key.
    setSearchParams(myRepertoireSearchParams(next), {
      replace: true,
      state: { myRepertoireEntry: entryOf(location) } satisfies OwnAddress,
    });
  };

  const chooseView = (next: RepertoireView, focus = false) => {
    go({ view: next, search });
    const shown = repertoireChecklist(catalog, repertoire, next, search);
    const shownTransitions = shown.groups.reduce((count, group) => count + group.transitions.length, 0);
    announce(viewAnnouncement(next, shown.poses.length, shownTransitions));
    // UX-105: the focus goes to the view now chosen.
    if (focus) viewRadios.current?.querySelector<HTMLInputElement>(`input[value="${next}"]`)?.focus();
  };

  // UX-101: told once the typing pauses, not at each key, nor at the arrival.
  const typedSearch = useRef(search);
  const counts = useRef({ poses: 0, transitions: 0, view });
  counts.current = { poses: checklist.poses.length, transitions: transitionCount, view };
  useEffect(() => {
    if (typedSearch.current === search) return;
    typedSearch.current = search;
    const timer = setTimeout(
      () =>
        announce(searchAnnouncement(counts.current.poses, counts.current.transitions, counts.current.view)),
      searchAnnouncementDelay,
    );
    return () => clearTimeout(timer);
  }, [search, announce]);

  const nothing =
    outcome.kind === 'nothing-known'
      ? { text: myRepertoireLabels.nothingKnown, action: myRepertoireLabels.showWholeCatalog }
      : outcome.kind === 'no-known-match'
        ? { text: noKnownMatchMessage(search), action: myRepertoireLabels.searchWholeCatalog }
        : outcome.kind === 'no-match'
          ? { text: noMatchMessage(search), action: null }
          : null;

  return (
    <>
      {/* UX-105: the counter is hidden while the restricted view is empty. */}
      {outcome.kind !== 'nothing-known' && <MasteryCounter repertoire={repertoire} />}
      <p className="repertoire-help">{myRepertoireLabels.help}</p>
      <div className="repertoire-tools">
        <SearchField value={search} onChange={(value) => go({ view, search: value })} />
        <div ref={viewRadios} className="repertoire-views">
          <TileRadioGroup
            legend={myRepertoireLabels.viewsLegend}
            name={viewName}
            layout="inline"
            options={repertoireViews.map((value) => ({ value, label: myRepertoireLabels.views[value] }))}
            value={view}
            onChange={(next) => chooseView(next)}
          />
        </div>
      </div>
      {nothing ? (
        <div className="catalog-empty">
          <p>{nothing.text}</p>
          {nothing.action && (
            <button
              type="button"
              className="button button--secondary"
              onClick={() => chooseView('whole-catalog', true)}
            >
              {nothing.action}
            </button>
          )}
        </div>
      ) : (
        outcome.kind === 'presented' && (
          <>
            {outcome.transitions !== 'omitted' && (
              <PageLink target={transitionsTitleId} className="page-link repertoire-skip">
                {myRepertoireLabels.skipToTransitions}
              </PageLink>
            )}
            <Section
              titleId={posesTitleId}
              title={myRepertoireLabels.posesTitle}
              outcome={outcome.poses}
              emptyMessage={
                outcome.poses === 'no-match'
                  ? sectionNoMatchMessage('poses', search, view)
                  : sectionEmptyMessage('poses')
              }
            >
              <ul className="repertoire-list repertoire-list--poses" role="list">
                {checklist.poses.map((pose) => (
                  <PoseRow
                    key={pose.id}
                    pose={pose}
                    offersTransitions={withTransitions.has(pose.id)}
                    onShowTransitions={(poseId) => focusById(transitionGroupId(poseId))}
                  />
                ))}
              </ul>
            </Section>
            <Section
              titleId={transitionsTitleId}
              title={myRepertoireLabels.transitionsTitle}
              outcome={outcome.transitions}
              emptyMessage={
                outcome.transitions === 'no-match'
                  ? sectionNoMatchMessage('transitions', search, view)
                  : sectionEmptyMessage('transitions')
              }
            >
              {checklist.groups.map((group) => (
                <div key={group.fromPose.id} className="repertoire-group">
                  <h3
                    id={transitionGroupId(group.fromPose.id)}
                    className="repertoire-group-title"
                    tabIndex={-1}
                  >
                    {transitionGroupTitle(group.fromPose)}
                  </h3>
                  <ul className="repertoire-list repertoire-list--transitions" role="list">
                    {group.transitions.map((transition) => (
                      <TransitionRow key={transition.id} transition={transition} />
                    ))}
                  </ul>
                </div>
              ))}
            </Section>
          </>
        )
      )}
    </>
  );
}

/** A failure of a reading (D6): one message, « Réessayer », nothing else (an incident never looks like an empty list). */
function LoadingFailure({
  message,
  retrying,
  onRetry,
}: {
  readonly message: string;
  readonly retrying: boolean;
  readonly onRetry: () => void;
}) {
  return (
    <div className="form-alert">
      <Icon name="error" />
      <div className="form-alert__content">
        <p role="alert">{message}</p>
        <button
          type="button"
          className="button button--secondary"
          aria-disabled={retrying || undefined}
          onClick={() => (retrying ? undefined : onRetry())}
        >
          {retrying ? myRepertoireLabels.retrying : myRepertoireLabels.retry}
        </button>
      </div>
    </div>
  );
}

/** The body of the page for a person keeping a repertoire: the three readings, then the checklist (R9). */
function MyRepertoireBody() {
  const poses = usePublishedPoses();
  const transitions = usePublishedTransitions();
  const mastery = useMastery();
  useMasteryDemand();
  const location = useLocation();
  const state = myRepertoirePageState(
    poses,
    transitions,
    mastery.status === 'ready' ? 'ready' : mastery.status === 'unavailable' ? 'unavailable' : 'loading',
  );
  const [catalogRetrying, setCatalogRetrying] = useState(false);
  const [loadingTold, setLoadingTold] = useState(false);
  // UX-109: after « Réessayer », the title « Poses » takes the focus once everything is known.
  const focusAfterRetry = useRef(false);

  useEffect(() => {
    if (state.kind !== 'loading') return;
    const timer = setTimeout(() => setLoadingTold(true), loadingStatusDelay);
    return () => clearTimeout(timer);
  }, [state.kind]);

  useEffect(() => {
    if (state.kind !== 'ready' || !focusAfterRetry.current) return;
    focusAfterRetry.current = false;
    if (!focusById(posesTitleId)) focusById(searchFieldId);
  }, [state.kind]);

  // R13 (UX-92, UX-99): back on this entry of the history, the list is where it was left, the focus on the link
  // followed. By entry of the history: the addresses the page replaces while typing share the entry of the first one.
  const entry = entryOf(location);
  useEffect(() => {
    if (state.kind !== 'ready') return;
    const left = leftEntries.get(entry);
    let link: string | null = null;
    const followed = (event: MouseEvent) => {
      link = rowLinkOf(event.target) ?? link;
    };
    document.addEventListener('click', followed, true);
    // After the focus given to the title of the page on arrival (FocusOnNavigation), which brings it into view.
    const frame = left
      ? requestAnimationFrame(() => {
          if (left.link) rowLinkTo(left.link)?.focus({ preventScroll: true });
          if (left.scroll) window.scrollTo(0, left.scroll);
        })
      : undefined;
    return () => {
      document.removeEventListener('click', followed, true);
      if (frame !== undefined) cancelAnimationFrame(frame);
      leftEntries.set(entry, { scroll: window.scrollY, link });
    };
  }, [state.kind, entry]);

  if (state.kind === 'loading')
    return (
      <>
        {/* UX-108: the status is there, empty, from the start, so that its text is told when it comes. */}
        <p className="repertoire-status" role="status">
          {loadingTold && myRepertoireLabels.loading}
        </p>
        <RepertoireSkeleton />
      </>
    );
  if (state.kind === 'catalog-failed')
    return (
      <LoadingFailure
        message={myRepertoireLabels.catalogLoadingFailed}
        retrying={catalogRetrying}
        onRetry={() => {
          focusAfterRetry.current = true;
          setCatalogRetrying(true);
          const failed = [poses, transitions].filter((reading) => reading.status === 'error');
          void Promise.all(failed.map((reading) => reading.refetch())).finally(() =>
            setCatalogRetrying(false),
          );
        }}
      />
    );
  if (state.kind === 'repertoire-failed' && mastery.status === 'unavailable')
    return (
      <LoadingFailure
        key={mastery.attempt}
        message={myRepertoireLabels.repertoireLoadingFailed}
        retrying={mastery.retrying}
        onRetry={() => {
          focusAfterRetry.current = true;
          mastery.retry();
        }}
      />
    );
  if (state.kind !== 'ready' || mastery.status !== 'ready') return null;
  return <Checklist poses={state.poses} transitions={state.transitions} repertoire={mastery.repertoire} />;
}

/** D7 (UX-110): the session expired, the body gives way to the invitation, which comes back to the same view and search. */
function SignInInvitation() {
  const location = useLocation();
  return (
    <div className="mastery-panel mastery-invitation">
      <p>{myRepertoireLabels.signInContext}</p>
      <Link to={signInPath(returnPathFrom(location))}>{myRepertoireLabels.signIn}</Link>
    </div>
  );
}

/**
 * Page « Ce que je sais faire » (R1): for a person keeping a repertoire. A visitor is sent to the sign-in page and comes
 * back here (Q369); signing out leads to the catalog; an expired session leaves the invitation in place of the body.
 */
export function MyRepertoirePage() {
  const { session } = useSession();
  const location = useLocation();
  const keeps = canKeepRepertoire(session);
  // Derived from the previous renders: the page was shown to this person.
  const [owner, setOwner] = useState<string | null>(null);
  if (keeps && session.status === 'signedIn' && session.email !== owner) setOwner(session.email);

  useEffect(() => {
    document.title = myRepertoireLabels.documentTitle;
  }, []);
  useBusyMain(session.status === 'checking');

  const expired = session.status === 'visitor' && session.notice === 'expired';
  if (session.status === 'visitor' && !expired)
    return <Navigate to={owner ? catalogPath : signInPath(returnPathFrom(location))} replace />;
  if (session.status === 'signedIn' && !keeps) return <Navigate to={catalogPath} replace />;

  return (
    <div className="repertoire-page">
      <h1 tabIndex={-1}>{myRepertoireLabels.title}</h1>
      {expired && <SignInInvitation />}
      {keeps && session.status === 'signedIn' && <MyRepertoireBody />}
    </div>
  );
}
