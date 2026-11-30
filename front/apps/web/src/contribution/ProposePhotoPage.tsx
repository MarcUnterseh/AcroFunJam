import {
  canManagePhotos,
  canPropose,
  getPhotoProposalAccess,
  posePageLabels,
  posePhotoLabels,
  proposePhotoLabels as labels,
  type PhotoProposalAccess,
} from '@acrofunjam/core';
import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { BackLink, PhotoForm } from '../catalog/AddPhotoPage';
import { LoadingFailure, PoseNotFound, usePosePage } from '../catalog/PosePageRoute';
import { useSession } from '../identity/SessionContext';
import { useAnnounce } from '../layout/Announcer';
import { Icon } from '../layout/Icon';
import { addPhotoPath, catalogPath, myProposalsPath, posePath, proposePhotoPath, signInPath } from '../paths';
import { usePhotoProposalPorts } from './PhotoProposalContext';

// Story 11 « Proposer des photos d'une pose »: the page « Proposer une photo de Throne »
// (docs/design/ecrans/11-proposer-une-photo.md § 2, P22, UX-61 to UX-63).

/** UX-62: the charter of the photos, folded, read before choosing the photo. */
function PhotoCharter() {
  return (
    <details className="photo-charter tag-meanings">
      <summary className="tag-meanings__summary">
        {labels.charterTitle}
        <Icon name="chevronDown" />
      </summary>
      <ol className="photo-charter__list">
        {labels.charter.map(({ lead, rest }) => (
          <li key={lead}>
            <strong>{lead}</strong>
            {rest}
          </li>
        ))}
      </ol>
    </details>
  );
}

/** UX-61: a limit known on arrival, told in place of the form (panneau-sans-flow.md): information, never an error. */
function StopPanel({
  title,
  text,
  link,
  titleRef,
}: {
  readonly title: string;
  readonly text?: string | undefined;
  readonly link: { readonly to: string; readonly label: string };
  /** Takes the focus once the refusal is known, so that it is announced. */
  readonly titleRef: RefObject<HTMLHeadingElement | null>;
}) {
  const titleId = useId();
  return (
    <section className="no-flow stop-panel" aria-labelledby={titleId}>
      <Icon name="info" />
      <div className="no-flow__message">
        <h2 ref={titleRef} id={titleId} tabIndex={-1}>
          {title}
        </h2>
        {text && <p>{text}</p>}
      </div>
      <div className="form-actions">
        <Link to={link.to} className="button button--secondary link-button">
          {link.label}
        </Link>
      </div>
    </section>
  );
}

/** UX-63: the photo is received; one proposal is one photo, another can follow without going back to the pose. */
function PhotoSent({
  poseId,
  poseName,
  canProposeAnother,
  onProposeAnother,
}: {
  readonly poseId: string;
  readonly poseName: string;
  /** Known again after the sending: not offered once the pose has 5 photos or the contributor 10 pending. */
  readonly canProposeAnother: boolean;
  readonly onProposeAnother: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const textId = useId();
  useEffect(() => title.current?.focus(), []);
  return (
    <div className="proposal-success">
      <div className="success-panel">
        <Icon name="burst" />
        <h2 ref={title} tabIndex={-1} className="success-panel__title" aria-describedby={textId}>
          {labels.successTitle(poseName)}
        </h2>
        <p id={textId} className="success-panel__text">
          {labels.successText(poseName)}
        </p>
      </div>
      <div className="proposal-success__actions">
        <Link to={myProposalsPath} className="button button--secondary link-button">
          {labels.seeMyProposals}
        </Link>
        {canProposeAnother && (
          <Link
            to={proposePhotoPath(poseId)}
            className="button button--secondary link-button"
            onClick={onProposeAnother}
          >
            {labels.proposeAnother(poseName)}
          </Link>
        )}
        <Link to={posePath(poseId)} className="button button--secondary link-button">
          {labels.backTo(poseName)}
        </Link>
      </div>
    </div>
  );
}

/**
 * The page « Proposer une photo de Throne », for a person who may propose: a visitor is sent to the sign-in page and
 * comes back here, a validator or an administrator to « Ajouter une photo » (P22). Whether a photo can be proposed is
 * known on arrival (UX-61): the pose with 5 photos, then the 10 pending photos, are told in place of the form.
 */
export function ProposePhotoPage() {
  const { id: poseId = '' } = useParams();
  const { session } = useSession();
  const { gateway } = usePhotoProposalPorts();
  const { data: page, error, refetch } = usePosePage(poseId);
  const announce = useAnnounce();
  const [retrying, setRetrying] = useState(false);
  const [access, setAccess] = useState<PhotoProposalAccess | null>(null);
  const [sent, setSent] = useState(false);
  // A new form for each photo: « Proposer une autre photo » starts again from an empty input.
  const [round, setRound] = useState(0);
  // The access is checked on arrival, after each sending and for each new photo.
  const [check, setCheck] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  const stopTitle = useRef<HTMLHeadingElement>(null);
  // The focus is given once the access is known: on arrival, and for « Proposer une autre photo ».
  const focusPending = useRef(true);
  const notFound = page === undefined && error?.failure.kind === 'not-found';
  const name = page?.name;
  const photoCount = page ? (page.photos ?? []).length : null;
  const signedIn = session.status === 'signedIn';

  useEffect(() => {
    if (name) document.title = `${labels.pageTitle(name)} – AcroFunJam`;
    else if (notFound) document.title = `${posePageLabels.notFoundTitle} – AcroFunJam`;
  }, [name, notFound]);

  // The title names the pose once it is read and the access is known: it takes the focus then, or the title of the
  // block that says why a photo cannot be proposed, so that it is announced.
  useEffect(() => {
    if (!name || !focusPending.current || session.status === 'checking' || (signedIn && access === null))
      return;
    focusPending.current = false;
    if (access && access.kind !== 'allowed') stopTitle.current?.focus();
    else title.current?.focus();
  }, [name, access, signedIn, session.status]);

  // UX-61: known before the photo is chosen. When AcroFunJam cannot tell, the form is offered: it decides at the sending.
  useEffect(() => {
    if (photoCount === null || !signedIn) return;
    let current = true;
    void getPhotoProposalAccess(gateway, photoCount).then((answer) => {
      if (current) setAccess(answer.ok ? answer.value : { kind: 'allowed' });
    });
    return () => {
      current = false;
    };
  }, [gateway, photoCount, signedIn, check]);

  const retry = async () => {
    setRetrying(true);
    const result = await refetch();
    setRetrying(false);
    if (result.isError) announce(posePageLabels.loadingFailed);
  };

  if (session.status === 'visitor' && session.notice !== 'expired')
    return <Navigate to={signInPath(proposePhotoPath(poseId))} replace />;
  if (session.status === 'signedIn' && canManagePhotos(session))
    return <Navigate to={addPhotoPath(poseId)} replace />;
  if (session.status === 'signedIn' && !canPropose(session)) return <Navigate to={catalogPath} replace />;

  if (notFound)
    return (
      <section className="photo-page">
        <BackLink poseId={poseId} notFound />
        <PoseNotFound />
      </section>
    );

  const content = () => {
    if (!page)
      return error || retrying ? (
        <LoadingFailure
          outdated={error?.failure.kind === 'outdated'}
          retrying={retrying}
          onRetry={() => void retry()}
        />
      ) : (
        <p role="status" className="catalog__status">
          {posePageLabels.loading}
        </p>
      );
    if (sent)
      return (
        <PhotoSent
          poseId={poseId}
          poseName={page.name}
          canProposeAnother={access?.kind === 'allowed'}
          onProposeAnother={() => {
            focusPending.current = true;
            setAccess(null);
            setCheck((n) => n + 1);
            setSent(false);
            setRound((n) => n + 1);
          }}
        />
      );
    if (access === null)
      return (
        <p role="status" className="catalog__status">
          {labels.checking}
        </p>
      );
    if (access.kind === 'pose-full')
      return (
        <StopPanel
          titleRef={stopTitle}
          title={labels.poseFullTitle(page.name)}
          link={{ to: posePath(poseId), label: labels.backTo(page.name) }}
        />
      );
    if (access.kind === 'pending-limit')
      return (
        <StopPanel
          titleRef={stopTitle}
          title={labels.pendingLimitTitle(access.max)}
          text={labels.pendingLimitText}
          link={{ to: myProposalsPath, label: labels.seeMyProposals }}
        />
      );
    return (
      <>
        <div className="photo-page__intro">
          <p>{labels.introduction(page.name)}</p>
          <p>{posePhotoLabels.allFieldsRequired}</p>
        </div>
        <PhotoCharter />
        <PhotoForm
          key={round}
          poseId={poseId}
          poseName={page.name}
          proposing={{
            onProposed: () => {
              // Checked again: « Proposer une autre photo » is offered only if another one can be proposed.
              setAccess(null);
              setCheck((n) => n + 1);
              setSent(true);
            },
          }}
        />
      </>
    );
  };

  // Without the form (a limit, the confirmation), the page is not drawn as a panel: the block is the only card.
  const carded = page && !sent && access?.kind === 'allowed';
  return (
    <section className={`photo-page${carded ? '' : ' photo-page--plain'}`}>
      <BackLink poseId={poseId} name={name} notFound={false} />
      <h1 ref={title} tabIndex={-1}>
        {name ? labels.pageTitle(name) : labels.invite}
      </h1>
      {content()}
    </section>
  );
}
