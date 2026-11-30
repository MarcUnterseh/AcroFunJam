import type { DifficultyLevel } from '../shared-kernel/difficulty-level';

/** A pose of a listed transition: its identifier and its current name. */
export type TransitionPoseSummary = { readonly id: string; readonly name: string };

/**
 * A published transition as the list of the catalog presents it (story 15b, R11, ADR 0044): its poses under their current
 * names and its difficulties; neither description, tags nor videos.
 */
export type TransitionSummary = {
  readonly id: string;
  readonly name: string | null;
  readonly fromPose: TransitionPoseSummary;
  readonly toPose: TransitionPoseSummary;
  readonly baseDifficulty: DifficultyLevel;
  readonly flyerDifficulty: DifficultyLevel;
};
