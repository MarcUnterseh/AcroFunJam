import {
  contributorLine,
  maxPhotosPerPose,
  photoCreditLabel,
  photoPlaceLabel,
  photoProposalCardLabels as labels,
  posePhotoLabels,
  validationLabels,
  validatorTextErrorLabel,
  validatorTextLength,
  type KeptDecision,
  type PendingPosePhotoProposal,
  type RecordedPhotoDecision,
} from '@acrofunjam/core';
import { useEffect, useId, useRef, useState, type Ref } from 'react';
import { Link } from 'react-router';
import { Field, FormAlert, TextAreaField } from '../layout/form-controls';
import { Icon } from '../layout/Icon';
import { posePath } from '../paths';
import { DecisionAlert } from './DecisionAlert';
import { AltTextTerm, PhotoAdjustmentList, ProposedPhotoPreview } from './MyPhotoProposalCard';
import type { Sending } from './useDecisionCard';
import { usePhotoDecision } from './usePhotoDecision';
import { ValidatorTextCounter } from './ValidatorTextCounter';

/**
 * The enlargement of a proposed photo (dialogue-agrandissement.md, story 11): one photo, titled « Photo proposée de
 * Bird », its credit and « Fermer »; neither navigation nor « Signaler cette photo », the validator decides of it.
 */
function ProposedPhotoViewer({
  proposal,
  onClose,
}: {
  readonly proposal: PendingPosePhotoProposal;
  readonly onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const { photo, pose } = proposal;

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      if (typeof element.showModal === 'function') element.showModal();
      else element.setAttribute('open', '');
    }
    close.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="photo-viewer"
      aria-labelledby={titleId}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="photo-viewer__header">
        <h2 id={titleId} className="photo-viewer__title">
          {labels.viewerTitle(pose.name)}
        </h2>
        <button ref={close} type="button" className="button button--secondary" onClick={onClose}>
          <Icon name="close" />
          {posePhotoLabels.close}
        </button>
      </div>
      <div className="photo-viewer__stage">
        <img
          className="photo-img"
          src={proposal.preview.enlarged}
          alt={photo.altText ?? labels.viewerTitle(pose.name)}
          width={photo.width}
          height={photo.height}
        />
      </div>
      <div className="photo-viewer__footer">
        <p className="photo-viewer__credit">{photoCreditLabel(photo.credit)}</p>
      </div>
    </dialog>
  );
}

/**
 * A photo proposal pending validation (docs/design/composants/carte-photo-proposee.md, « File de validation »): its
 * contributor, the photo to judge (enlargeable), its credit, its alternative text and the room left on the pose, then the
 * decisions of a card. A pose with 5 photos leaves only « Gérer les photos de Bird » and « Refuser » (UX-65).
 */
export function PhotoProposalCard({
  proposal,
  owner,
  kept,
  onDecided,
}: {
  readonly proposal: PendingPosePhotoProposal;
  readonly owner: string;
  readonly kept?: KeptDecision | undefined;
  readonly onDecided: (recorded: RecordedPhotoDecision) => void;
}) {
  const titleId = useId();
  const decision = usePhotoDecision({ proposal, owner, kept, onDecided });
  const { mode, reason, reasonError, input, note, noteError, alert, sending, refs, closed } = decision;
  const [enlarged, setEnlarged] = useState(false);
  const enlarge = useRef<HTMLButtonElement>(null);
  const { photo, pose } = proposal;
  const contributor = contributorLine(proposal.contributor, proposal.submittedAt);
  const known = proposal.contributor.isYou || proposal.contributor.email !== null;
  const full = decision.full || proposal.photoCount >= maxPhotosPerPose;

  const button = (
    label: string,
    onClick: () => void,
    {
      action,
      busyLabel,
      primary = false,
      ref,
    }: { action?: Sending; busyLabel?: string; primary?: boolean; ref?: Ref<HTMLButtonElement> } = {},
  ) => (
    <button
      ref={ref}
      type="button"
      className={`button ${primary ? 'button--primary' : 'button--secondary'}`}
      aria-disabled={sending !== null || undefined}
      onClick={() => (sending ? undefined : onClick())}
    >
      {action && sending === action ? busyLabel : label}
    </button>
  );
  const acceptButton = button(validationLabels.accept, decision.accept, {
    action: 'accept',
    busyLabel: validationLabels.publishing,
  });
  const rejectButton = button(validationLabels.reject, () => decision.open('rejecting'), {
    ref: refs.reject,
  });
  const manageLink = (
    <Link to={`${posePath(pose.id)}#autres-photos`} className="button button--secondary link-button">
      {labels.manage(pose.name)}
    </Link>
  );
  const reasonLength = validatorTextLength(reason);
  const noteLength = validatorTextLength(note);
  const decisionAlert = alert && (
    <DecisionAlert
      key={decision.attempt}
      alert={alert}
      inputKept={mode !== 'rest'}
      busy={sending !== null}
      onRetry={decision.retry}
      retryRef={refs.retry}
    />
  );

  return (
    <article className="proposal-card proposal-card--photo" aria-labelledby={titleId}>
      <h2 ref={refs.title} id={titleId} className="proposal-card__name" tabIndex={-1}>
        {labels.title(pose.name)}
      </h2>
      <p className="proposal-card__contributor">
        {contributor.before}
        {known ? <strong>{contributor.contributor}</strong> : contributor.contributor}
        <time dateTime={proposal.submittedAt.toISOString()}>{contributor.after}</time>
      </p>
      <figure className="proposal-photo proposal-photo--review">
        <button
          ref={enlarge}
          type="button"
          className="pose-photo__enlarge proposal-photo__frame"
          aria-label={labels.enlarge(photo.altText, pose.name)}
          onClick={() => setEnlarged(true)}
        >
          <ProposedPhotoPreview
            sources={proposal.preview}
            alt=""
            width={photo.width}
            height={photo.height}
            variant="review"
          />
          <span className="pose-photo__zoom" aria-hidden="true">
            <Icon name="zoom" />
          </span>
        </button>
        <figcaption className="proposal-photo__credit">{photoCreditLabel(photo.credit)}</figcaption>
      </figure>
      {mode !== 'adjusting' && mode !== 'summary' && <AltTextTerm altText={photo.altText} />}
      {mode !== 'adjusting' && !full && (
        <p className="proposal-card__room">{photoPlaceLabel(pose.name, proposal.photoCount)}</p>
      )}
      <div className="proposal-card__decision">
        {(closed || mode !== 'adjusting') && decisionAlert}
        {!closed && decision.full && mode === 'rest' && (
          <FormAlert key={decision.attempt} variant="info">
            <Icon name="info" />
            <div className="form-alert__content">
              <p>{labels.limitReachedMeanwhile(pose.name)}</p>
            </div>
          </FormAlert>
        )}
        {!closed && mode === 'rest' && full && !decision.full && (
          <p className="proposal-card__maximum">{photoPlaceLabel(pose.name, maxPhotosPerPose)}</p>
        )}
        {!closed && mode === 'rest' && (
          <div className="proposal-card__actions">
            {full ? (
              <>
                {manageLink}
                {rejectButton}
              </>
            ) : (
              <>
                {acceptButton}
                {button(validationLabels.adjust, () => decision.open('adjusting'), { ref: refs.adjust })}
                {rejectButton}
              </>
            )}
          </div>
        )}
        {!closed && mode === 'rejecting' && (
          <div className="proposal-card__zone">
            <TextAreaField
              ref={refs.reason}
              label={validationLabels.reason}
              help={labels.reasonHelp}
              value={reason}
              onChange={(event) => decision.changeReason(event.target.value)}
              counter={<ValidatorTextCounter length={reasonLength} />}
              error={reasonError ? validatorTextErrorLabel(reasonError, reasonLength) : undefined}
            />
            <div className="proposal-card__actions">
              {button(validationLabels.confirmRejection, decision.reject, {
                action: 'reject',
                busyLabel: validationLabels.rejecting,
                primary: true,
              })}
              {button(validationLabels.cancel, decision.cancel)}
            </div>
          </div>
        )}
        {!closed && mode === 'adjusting' && (
          <div className="proposal-card__zone adjustment-form">
            <h3 className="proposal-card__zone-title">{validationLabels.adjustTitle}</h3>
            <p className="proposal-card__zone-introduction">{validationLabels.adjustIntroduction}</p>
            {decisionAlert ??
              (decision.nothingAdjusted && (
                <FormAlert variant="info">
                  <Icon name="info" />
                  <div className="form-alert__content">
                    <p>{validationLabels.nothingAdjusted}</p>
                    {acceptButton}
                  </div>
                </FormAlert>
              ))}
            <TextAreaField
              ref={refs.altText}
              label={labels.altTextField}
              help={[
                // The help of story 10 first: what makes a good alternative text, then what was proposed.
                `${posePhotoLabels.altTextHelp} ${posePhotoLabels.altTextExample}`,
                labels.proposedAltText(photo.altText),
              ]}
              value={input.altText}
              rows={2}
              onChange={(event) => decision.change('altText', event.target.value)}
              error={decision.errorOf('altText')}
            />
            <Field
              ref={refs.credit}
              label={labels.creditField}
              autoComplete="off"
              value={input.credit}
              onChange={(event) => decision.change('credit', event.target.value)}
              help={labels.proposedCredit(photo.credit)}
              error={decision.errorOf('credit')}
            />
            <div className="proposal-card__actions">
              {button(validationLabels.checkAdjustments, decision.check, { primary: true })}
              {button(validationLabels.cancel, decision.cancel)}
            </div>
          </div>
        )}
        {!closed && mode === 'summary' && (
          <div className="proposal-card__zone adjustment-summary">
            <h3 ref={refs.summary} tabIndex={-1} className="proposal-card__zone-title">
              {validationLabels.summaryTitle}
            </h3>
            <PhotoAdjustmentList adjustments={decision.adjustments} />
            <TextAreaField
              ref={refs.note}
              label={validationLabels.note}
              help={validationLabels.noteHelp}
              value={note}
              onChange={(event) => decision.changeNote(event.target.value)}
              counter={<ValidatorTextCounter length={noteLength} />}
              error={noteError ? validatorTextErrorLabel(noteError, noteLength) : undefined}
            />
            <div className="proposal-card__actions">
              {button(validationLabels.publishAdjusted, decision.publish, {
                action: 'publish',
                busyLabel: validationLabels.publishing,
                primary: true,
              })}
              {button(validationLabels.editAdjustments, decision.editAdjustments)}
              {button(validationLabels.cancel, decision.cancel)}
            </div>
          </div>
        )}
      </div>
      {enlarged && (
        <ProposedPhotoViewer
          proposal={proposal}
          onClose={() => {
            setEnlarged(false);
            enlarge.current?.focus();
          }}
        />
      )}
    </article>
  );
}
