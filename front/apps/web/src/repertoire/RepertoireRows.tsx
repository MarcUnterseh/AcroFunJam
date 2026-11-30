import {
  difficultyLevelName,
  repertoireLabels,
  transitionRowLabel,
  transitionsOfPoseLink,
  type DifficultyLevel,
  type PoseSummary,
  type TransitionSummary,
} from '@acrofunjam/core';
import { Link } from 'react-router';
import { DifficultyMoon } from '../catalog/DifficultyMoon';
import { posePath, transitionOnPosePagePath } from '../paths';
import {
  MasteryAlert,
  MasteryChoices,
  MasterySuggestion,
  usePoseBoxes,
  useTransitionSuggestion,
} from './Mastery';

// Story 15b « Ce que je sais faire » (docs/design/composants/rangee-repertoire.md): one row per element, without any card.

/** The id of the title « Depuis Bird », where « Ses transitions » leads (R12). */
export const transitionGroupId = (poseId: string): string => `depuis-${poseId}`;

/** The compact difficulties: the role always written, in its colour, the moon of the same colour (UX-93). */
function DifficultyInline({
  difficulties,
}: {
  readonly difficulties: {
    readonly baseDifficulty: DifficultyLevel;
    readonly flyerDifficulty: DifficultyLevel;
  };
}) {
  const pairs = [
    ['base', 'Base', difficulties.baseDifficulty],
    ['flyer', 'Flyer', difficulties.flyerDifficulty],
  ] as const;
  return (
    <dl className="difficulty-inline">
      {pairs.map(([role, label, level]) => (
        <div key={role} className={`difficulty-inline__${role}`}>
          <dt>{label}</dt>
          <dd>
            <DifficultyMoon level={level} />
            {difficultyLevelName(level)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * A pose: its name (to its page), its difficulties, « Ses transitions » when its group is presented (R12), the thumbnail
 * of its main photo (decorative, R2), its boxes, then its failures. Order of the tabulation: name, « Ses transitions »,
 * « en base », « en flyer ».
 */
export function PoseRow({
  pose,
  offersTransitions,
  onShowTransitions,
}: {
  readonly pose: PoseSummary;
  readonly offersTransitions: boolean;
  readonly onShowTransitions: (poseId: string) => void;
}) {
  const boxes = usePoseBoxes(pose);
  if (!boxes) return null;
  const link = transitionsOfPoseLink(pose);
  return (
    <li className="repertoire-row repertoire-row--pose">
      <div className="repertoire-row__info">
        <p className="repertoire-row__title">
          <Link className="repertoire-row__name" to={posePath(pose.id)}>
            {pose.name}
          </Link>
        </p>
        <div className="repertoire-row__meta">
          <DifficultyInline difficulties={pose} />
          {offersTransitions && (
            <a
              className="repertoire-row__more"
              href={`#${transitionGroupId(pose.id)}`}
              onClick={(event) => {
                event.preventDefault();
                onShowTransitions(pose.id);
              }}
            >
              {link.visible}{' '}
              <span className="visually-hidden">{link.hidden}</span>
            </a>
          )}
        </div>
      </div>
      {pose.thumbnail && (
        <img
          className="repertoire-row__thumbnail"
          src={pose.thumbnail}
          alt=""
          width={80}
          height={80}
          loading="lazy"
          decoding="async"
        />
      )}
      <MasteryChoices
        variant="row"
        item={boxes.item}
        itemName={boxes.itemName}
        checked={boxes.checked}
        onChange={boxes.change}
      />
      {boxes.failures.map((failure) => (
        <MasteryAlert key={failure} message={failure} />
      ))}
    </li>
  );
}

/**
 * A transition, under « Depuis … » (UX-94): « Vers Throne » or « Ninja Star, vers Star », leading to it on the page of its
 * start pose (D5); its difficulties, its boxes, its failures and the suggestion of its poses (R5). Never a thumbnail.
 */
export function TransitionRow({ transition }: { readonly transition: TransitionSummary }) {
  const boxes = useTransitionSuggestion(transition);
  if (!boxes) return null;
  return (
    <li className="repertoire-row repertoire-row--transition">
      <div className="repertoire-row__info">
        <p className="repertoire-row__title">
          <Link className="repertoire-row__name" to={transitionOnPosePagePath(transition)}>
            {transitionRowLabel(transition)}
          </Link>
        </p>
        <div className="repertoire-row__meta">
          <DifficultyInline difficulties={transition} />
        </div>
      </div>
      <MasteryChoices
        variant="row"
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
    </li>
  );
}

/** The inert silhouette of the page while loading (UX-108): its layout, without any control. */
export function RepertoireSkeleton() {
  return (
    <div className="repertoire-skeleton" aria-hidden="true">
      <span className="skeleton-bar" style={{ inlineSize: '60%' }} />
      <span className="skeleton-bar skeleton-bar--sm" style={{ inlineSize: '85%' }} />
      <div className="skeleton-field" />
      <div className="skeleton-list">
        {[50, 60, 40].map((width) => (
          <div key={width} className="skeleton-row">
            <div>
              <span className="skeleton-bar" style={{ inlineSize: `${width}%` }} />
              <span className="skeleton-bar skeleton-bar--sm" style={{ inlineSize: '80%' }} />
            </div>
            <div className="skeleton-row__thumb" />
            <div className="skeleton-row__pills">
              {Object.values(repertoireLabels.roles).map((role) => (
                <span key={role} className="skeleton-pill" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
