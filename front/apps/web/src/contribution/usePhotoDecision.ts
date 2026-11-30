import {
  acceptPhotoProposal,
  photoAdjustmentInputOf,
  photoAdjustmentsOf,
  posePhotoLabels,
  type AcceptPhotoError,
  type KeptDecision,
  type PendingPosePhotoProposal,
  type PhotoAcceptanceOutcome,
  type PhotoAdjustment,
  type PhotoAdjustmentErrors,
  type PhotoAdjustmentInput,
  type RecordedPhotoDecision,
} from '@acrofunjam/core';
import { useRef, useState } from 'react';
import { useDecisionCard } from './useDecisionCard';
import { useValidation } from './ValidationContext';

type PhotoField = keyof PhotoAdjustmentInput;

const errorLabel = (field: PhotoField, errors: PhotoAdjustmentErrors): string | undefined => {
  if (field === 'altText') return errors.altText ? posePhotoLabels.altTextTooLong : undefined;
  if (errors.credit === 'required') return posePhotoLabels.creditRequired;
  return errors.credit ? posePhotoLabels.creditTooLong : undefined;
};

/**
 * The decision on a photo, as its card lets the validator take it (carte-photo-proposee.md): the common decision of a
 * card (useDecisionCard), with the adjusted texts of a photo (alternative text, credit). A pose that reached 5 photos
 * meanwhile (P15) leaves only « Gérer les photos » and « Refuser ».
 */
export function usePhotoDecision({
  proposal,
  owner,
  kept,
  onDecided,
}: {
  readonly proposal: PendingPosePhotoProposal;
  readonly owner: string;
  readonly kept: KeptDecision | undefined;
  readonly onDecided: (recorded: RecordedPhotoDecision) => void;
}) {
  const { gateway, store } = useValidation();
  const proposed = photoAdjustmentInputOf(proposal.photo);
  const [input, setInput] = useState<PhotoAdjustmentInput>(
    kept?.kind === 'photo-acceptance' ? kept.input : proposed,
  );
  const [inputErrors, setInputErrors] = useState<PhotoAdjustmentErrors>({});
  const [nothingAdjusted, setNothingAdjusted] = useState(false);
  const [adjustments, setAdjustments] = useState<readonly PhotoAdjustment[]>([]);
  // The pose reached 5 photos when accepting (P15): told in the card, which then presents the pose as full.
  const [full, setFull] = useState(false);
  const fieldRefs = {
    altText: useRef<HTMLTextAreaElement>(null),
    credit: useRef<HTMLInputElement>(null),
  };
  const card = useDecisionCard<PhotoField>({
    proposal,
    owner,
    kept,
    fieldRefs,
    firstField: 'altText',
    keptAcceptance: (note) => ({ kind: 'photo-acceptance', input, note }),
    onCancel: () => {
      setInput(proposed);
      setInputErrors({});
      setNothingAdjusted(false);
    },
  });
  const { setMode, setFocus, note } = card;
  const pose = proposal.pose.name;

  const ownFailure = (error: AcceptPhotoError): boolean => {
    if (error.kind === 'invalid-input') {
      setMode('adjusting');
      setInputErrors(error.errors);
      setFocus(error.errors.altText ? 'altText' : 'credit');
      return true;
    }
    if (error.kind === 'pose-photo-limit-reached') {
      setMode('rest');
      setFull(true);
      setFocus('title');
      card.setAttempt((n) => n + 1);
      return true;
    }
    return false;
  };

  const accepted = (_outcome: PhotoAcceptanceOutcome) =>
    onDecided({
      proposal: 'pose-photo-proposal',
      decision: 'accepted',
      pose,
      photoCount: proposal.photoCount,
    });
  const accept = () =>
    void card.send(
      'accept',
      () => acceptPhotoProposal(gateway, store, proposal, null, owner),
      accepted,
      ownFailure,
    );
  const publish = () =>
    void card.send(
      'publish',
      () => acceptPhotoProposal(gateway, store, proposal, { input, note }, owner),
      accepted,
      ownFailure,
    );
  const reject = () =>
    card.reject(() => onDecided({ proposal: 'pose-photo-proposal', decision: 'rejected', pose }));

  const change = (field: PhotoField, value: string) => {
    setInput((current) => ({ ...current, [field]: value }));
    setInputErrors((current) => ({ ...current, [field]: undefined }));
    setNothingAdjusted(false);
  };

  /** « Vérifier les ajustements »: the summary, the errors in the zone, or nothing to adjust. */
  const check = () => {
    const checked = photoAdjustmentsOf(proposal.photo, input);
    if (!checked.ok) {
      setInputErrors(checked.error);
      setFocus(checked.error.altText ? 'altText' : 'credit');
      return;
    }
    if (checked.value.length === 0) {
      setNothingAdjusted(true);
      return;
    }
    setAdjustments(checked.value);
    setMode('summary');
    setFocus('summary');
  };
  const editAdjustments = () => {
    setMode('adjusting');
    setFocus('altText');
  };

  return {
    ...card,
    refs: { ...card.refs, ...fieldRefs },
    input,
    nothingAdjusted,
    adjustments,
    full,
    errorOf: (field: PhotoField) => errorLabel(field, inputErrors),
    accept,
    publish,
    reject,
    change,
    check,
    editAdjustments,
  };
}
