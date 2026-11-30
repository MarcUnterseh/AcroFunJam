import { describe, expect, it } from 'vitest';
import {
  masteryCheckboxName,
  masteryFailureMessage,
  masteryItemName,
  masteryMarker,
  masteryNotRecorded,
  posesCheckedAnnouncement,
  poseSuggestionButton,
  poseSuggestionQuestion,
  repertoireLabels,
} from './repertoire-labels';

// Story 15: on screen, « Je sais faire », never « Je maîtrise » nor « valider » (décision 1). A narrow no-break space
// (U+202F) before « : » and « ? » (décision D du 2026-11-30).

const throne = { id: 'pose-throne', name: 'Throne' };
const bird = { id: 'pose-bird', name: 'Bird' };
const star = { id: 'pose-star', name: 'Star' };

describe('repertoireLabels', () => {
  it('should word the block, its help, the invitation of a visitor and the loading failure', () => {
    expect(repertoireLabels).toMatchObject({
      legend: 'Je sais faire',
      roles: { base: 'en base', flyer: 'en flyer' },
      help: 'Enregistré dès que tu coches.',
      invitation: 'Connecte-toi pour noter les poses et les transitions que tu sais faire.',
      signIn: 'Se connecter',
      loadingFailed:
        'Impossible de charger ce que tu sais faire. Vérifie ta connexion Internet, puis réessaie.',
      retry: 'Réessayer',
      retrying: 'Nouvelle tentative…',
    });
  });
});

describe('masteryItemName', () => {
  it('should name a pose by its name', () => {
    expect(masteryItemName({ kind: 'pose', name: 'Bird' })).toBe('Bird');
  });

  it('should name a transition without a name by its poses', () => {
    expect(masteryItemName({ kind: 'transition', name: null, fromPose: throne, toPose: bird })).toBe(
      'la transition de Throne vers Bird',
    );
  });

  it('should name a named transition by its name', () => {
    expect(masteryItemName({ kind: 'transition', name: 'Ninja Star', fromPose: star, toPose: star })).toBe(
      'la transition Ninja Star',
    );
  });
});

describe('masteryCheckboxName', () => {
  it.each([
    ['Bird', 'base', 'Je sais faire Bird en base'],
    [
      'la transition de Throne vers Bird',
      'flyer',
      'Je sais faire la transition de Throne vers Bird en flyer',
    ],
    ['la transition Ninja Star', 'base', 'Je sais faire la transition Ninja Star en base'],
  ] as const)('should name the box of %s in %s « %s »', (item, role, name) => {
    expect(masteryCheckboxName(item, role)).toBe(name);
  });
});

describe('masteryMarker', () => {
  it.each([
    [['base'], 'Tu sais la faire en base'],
    [['flyer'], 'Tu sais la faire en flyer'],
    [['base', 'flyer'], 'Tu sais la faire en base et en flyer'],
  ] as const)('should mark a pose mastered %j « %s »', (roles, marker) => {
    expect(masteryMarker(roles)).toBe(marker);
  });

  it('should mark nothing when the pose is not mastered', () => {
    expect(masteryMarker([])).toBeNull();
  });
});

const birdPose = { kind: 'pose', name: 'Bird' } as const;
const throneToBird = { kind: 'transition', name: null, fromPose: throne, toPose: bird } as const;

describe('masteryFailureMessage', () => {
  it('should say a declaration could not be recorded because AcroFunJam is unreachable', () => {
    expect(masteryFailureMessage(birdPose, 'base', true, { kind: 'unreachable' })).toBe(
      "Impossible d'enregistrer que tu sais faire Bird en base : AcroFunJam est injoignable. Vérifie ta connexion Internet, puis réessaie.",
    );
  });

  it('should say a withdrawal could not be recorded because AcroFunJam is unreachable', () => {
    expect(masteryFailureMessage(birdPose, 'base', false, { kind: 'unreachable' })).toBe(
      'Impossible de retirer Bird en base de ce que tu sais faire : AcroFunJam est injoignable. Vérifie ta connexion Internet, puis réessaie.',
    );
  });

  it('should say the pose is no longer in the catalog, and ask to reload the page', () => {
    expect(masteryFailureMessage(birdPose, 'base', true, { kind: 'not-found' })).toBe(
      "Impossible d'enregistrer que tu sais faire Bird en base : cette pose n'est plus dans le catalogue. Recharge la page pour le voir à jour.",
    );
  });

  it('should say the transition is no longer in the catalog, and ask to reload the page', () => {
    expect(masteryFailureMessage(throneToBird, 'flyer', true, { kind: 'not-found' })).toBe(
      "Impossible d'enregistrer que tu sais faire la transition de Throne vers Bird en flyer : cette transition n'est plus dans le catalogue. Recharge la page pour le voir à jour.",
    );
  });

  it('should say the site was updated, and ask to reload the page then try again', () => {
    expect(masteryFailureMessage(birdPose, 'flyer', true, { kind: 'outdated' })).toBe(
      "Impossible d'enregistrer que tu sais faire Bird en flyer : le site a été mis à jour. Recharge la page, puis réessaie.",
    );
  });
});

describe('masteryNotRecorded', () => {
  it('should say, in the banner of an expired session, which choice was not recorded', () => {
    expect(masteryNotRecorded(['Bird en base'])).toBe("ton choix pour Bird en base n'a pas été enregistré");
  });

  it('should name a transition without any agreement to make', () => {
    expect(masteryNotRecorded(['la transition de Throne vers Bird en flyer'])).toBe(
      "ton choix pour la transition de Throne vers Bird en flyer n'a pas été enregistré",
    );
  });

  it('should gather several choices not recorded', () => {
    expect(masteryNotRecorded(['Throne en base', 'Bird en base', 'Star en flyer'])).toBe(
      "tes choix pour Throne en base, Bird en base et Star en flyer n'ont pas été enregistrés",
    );
  });
});

describe('pose suggestion', () => {
  it('should ask whether the poses are mastered in the role', () => {
    expect(poseSuggestionQuestion('base')).toBe('Et ses poses, tu sais les faire en base ?');
  });

  it.each([
    [[throne, bird], 'base', 'Cocher aussi Throne et Bird en base'],
    [[bird], 'base', 'Cocher aussi Bird en base'],
    [[star], 'flyer', 'Cocher aussi Star en flyer'],
  ] as const)('should offer to check %j in %s « %s »', (poses, role, button) => {
    expect(poseSuggestionButton(poses, role)).toBe(button);
  });
});

describe('posesCheckedAnnouncement', () => {
  it.each([
    [[throne, bird], 'base', 'Throne et Bird cochées en base'],
    [[star], 'flyer', 'Star cochée en flyer'],
  ] as const)('should tell that %j were checked in %s « %s »', (poses, role, announcement) => {
    expect(posesCheckedAnnouncement(poses, role)).toBe(announcement);
  });
});
