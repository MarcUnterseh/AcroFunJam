import { describe, expect, it } from 'vitest';
import {
  masteryCounter,
  myRepertoireLabels,
  noKnownMatchMessage,
  noMatchMessage,
  posesAndTransitions,
  searchAnnouncement,
  sectionEmptyMessage,
  sectionNoMatchMessage,
  transitionGroupTitle,
  transitionRowLabel,
  transitionsOfPoseLink,
  viewAnnouncement,
} from './my-repertoire-labels';

// Story 15b « Ce que je sais faire »: the labels of the page (decouverte.md, R7, R8, R10, R12, UX-94, UX-101, UX-102,
// UX-106, UX-107). A narrow no-break space (U+202F) before « : » and inside the guillemets.
const narrowSpace = String.fromCharCode(0x202f);
const plain = (text: string) => text.replaceAll(narrowSpace, ' ');
const counter = (...args: Parameters<typeof masteryCounter>) => {
  const said = masteryCounter(...args);
  return plain(
    said.kind === 'nothing' ? said.text : said.lines.map((line) => `${line.label} ${line.count}`).join(' '),
  );
};
const none = { poses: 0, transitions: 0 };

describe('masteryCounter', () => {
  it.each([
    [none, none, "Tu n'as encore rien coché."],
    [{ poses: 1, transitions: 0 }, none, 'En base : 1 pose. En flyer : rien de coché.'],
    [none, { poses: 0, transitions: 1 }, 'En base : rien de coché. En flyer : 1 transition.'],
    [{ poses: 1, transitions: 0 }, { poses: 1, transitions: 0 }, 'En base : 1 pose. En flyer : 1 pose.'],
    [
      { poses: 0, transitions: 1 },
      { poses: 2, transitions: 0 },
      'En base : 1 transition. En flyer : 2 poses.',
    ],
    [
      { poses: 2, transitions: 1 },
      { poses: 1, transitions: 0 },
      'En base : 2 poses et 1 transition. En flyer : 1 pose.',
    ],
  ])('should say %j in base and %j in flyer as « %s »', (base, flyer, expected) => {
    expect(counter({ base, flyer })).toBe(expected);
  });

  it('should give each role its own line, base then flyer', () => {
    const said = masteryCounter({ base: { poses: 1, transitions: 0 }, flyer: none });

    expect(said.kind === 'roles' && said.lines.map((line) => line.role)).toEqual(['base', 'flyer']);
  });
});

describe('the rows of the transitions', () => {
  it('should title a group by its start pose', () => {
    expect(transitionGroupTitle({ name: 'Bird' })).toBe('Depuis Bird');
  });

  it('should read an unnamed transition by its end pose, and a named one by its name first', () => {
    expect(transitionRowLabel({ name: null, toPose: { name: 'Throne' } })).toBe('Vers Throne');
    expect(transitionRowLabel({ name: 'Ninja Star', toPose: { name: 'Star' } })).toBe(
      'Ninja Star, vers Star',
    );
  });

  it('should name the link to the transitions of a pose fully, its end hidden', () => {
    expect(transitionsOfPoseLink({ name: 'Bird' })).toEqual({
      visible: 'Ses transitions',
      hidden: 'depuis Bird',
    });
  });
});

describe('the messages of the sections', () => {
  it('should say that the catalog has no pose or no transition yet', () => {
    expect(sectionEmptyMessage('poses')).toBe('Le catalogue ne contient encore aucune pose.');
    expect(sectionEmptyMessage('transitions')).toBe('Le catalogue ne contient encore aucune transition.');
  });

  it('should say that no pose or no transition matches the search', () => {
    expect(plain(sectionNoMatchMessage('poses', 'NINJA'))).toBe('Aucune pose ne correspond à « NINJA ».');
    expect(plain(sectionNoMatchMessage('transitions', 'x'))).toBe('Aucune transition ne correspond à « x ».');
  });

  it('should say that nothing known matches the search in the restricted view', () => {
    expect(plain(sectionNoMatchMessage('poses', 'NINJA', 'known-only'))).toBe(
      'Aucune pose que tu sais faire ne correspond à « NINJA ».',
    );
    expect(plain(sectionNoMatchMessage('transitions', 'x', 'known-only'))).toBe(
      'Aucune transition que tu sais faire ne correspond à « x ».',
    );
  });

  it('should say that nothing matches the search', () => {
    expect(plain(noMatchMessage('Hand to Hand'))).toBe(
      'Aucune pose ni aucune transition ne correspond à « Hand to Hand ».',
    );
    expect(plain(noKnownMatchMessage('bird'))).toBe(
      'Aucune pose ni aucune transition que tu sais faire ne correspond à « bird ».',
    );
  });
});

describe('the announcements', () => {
  it('should count the poses and the transitions in words', () => {
    expect(posesAndTransitions(1, 2)).toBe('1 pose et 2 transitions');
    expect(posesAndTransitions(2, 0)).toBe('2 poses');
    expect(posesAndTransitions(0, 1)).toBe('1 transition');
    expect(posesAndTransitions(0, 0)).toBe('aucune pose ni aucune transition');
  });

  it('should tell how many items match the search', () => {
    expect(searchAnnouncement(1, 2)).toBe('1 pose et 2 transitions correspondent.');
    expect(searchAnnouncement(1, 0)).toBe('1 pose correspond.');
    expect(searchAnnouncement(0, 0)).toBe('Aucune pose ni aucune transition ne correspond.');
  });

  it('should tell how many known items match the search in the restricted view', () => {
    expect(searchAnnouncement(1, 2, 'known-only')).toBe(
      '1 pose et 2 transitions que tu sais faire correspondent.',
    );
    expect(searchAnnouncement(0, 1, 'known-only')).toBe('1 transition que tu sais faire correspond.');
    expect(searchAnnouncement(0, 0, 'known-only')).toBe(
      'Aucune pose ni aucune transition que tu sais faire ne correspond.',
    );
    expect(searchAnnouncement(1, 0, 'whole-catalog')).toBe('1 pose correspond.');
  });

  it('should tell the view chosen and what it presents', () => {
    expect(plain(viewAnnouncement('known-only', 2, 1))).toBe(
      'Seulement ce que je sais faire : 2 poses et 1 transition.',
    );
    expect(plain(viewAnnouncement('whole-catalog', 3, 0))).toBe('Tout le catalogue : 3 poses.');
  });
});

describe('the typography of the labels', () => {
  it('should put a narrow no-break space (U+202F) inside the guillemets and before a colon', () => {
    expect(noMatchMessage('bird')).toBe(
      'Aucune pose ni aucune transition ne correspond à «\u202fbird\u202f».',
    );
    expect(viewAnnouncement('whole-catalog', 1, 0)).toBe('Tout le catalogue\u202f: 1 pose.');
    const said = masteryCounter({ base: { poses: 1, transitions: 0 }, flyer: none });
    expect(said.kind === 'roles' && said.lines[0]?.label).toBe('En base\u202f:');
  });
});

describe('myRepertoireLabels', () => {
  it('should give the long and short labels of the link of the header', () => {
    expect(myRepertoireLabels.headerLink).toBe('Ce que je sais faire');
    expect(myRepertoireLabels.headerLinkShort).toBe('Je sais faire');
  });
});
