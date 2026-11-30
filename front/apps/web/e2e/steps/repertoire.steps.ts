import { expect, type Locator, type Page, type Request } from '@playwright/test';
import { Given, Then, When } from '../fixtures';
import { posePath } from '../pages/pose-page';
import type { IdentityApi } from '../support/identity-api';
import { defaultPassword } from '../support/people';
import { beforeTheIncidents, type SimulatedApis } from '../support/reachability';
import type { PracticeRole } from '../support/repertoire-api';

// Story 15 « Déclarer ce que je maîtrise » (à l'écran : « Je sais faire »): scenarios @web of
// repertoire/declarer-ce-que-je-maitrise.feature and repertoire/consulter-mon-repertoire.feature.

/** « en base », « en flyer », « en base et en flyer »: the practice roles named by a scenario. */
const rolesOf = (wording: string): PracticeRole[] =>
  (['base', 'flyer'] as const).filter((role) => wording.includes(`en ${role}`));

const emailOf = (identityApi: IdentityApi, name: string) => {
  const person = identityApi.people.get(name);
  if (!person) throw new Error(`Personne inconnue : ${name}`);
  return person.email;
};

/** « la transition de "Throne" vers "Bird" » or « la transition "Ninja Star" ». */
type TransitionWording = { name?: string; from?: string; to?: string };
const aTransition = /la transition (?:de "([^"]+)" vers "([^"]+)"|"([^"]+)")/.source;
const transitionWording = (
  from: string | undefined,
  to: string | undefined,
  name: string | undefined,
): TransitionWording => (name ? { name } : { from: from!, to: to! });

/** « Je sais faire la transition de Throne vers Bird », « Je sais faire la transition Ninja Star ». */
const spokenTransition = (transition: TransitionWording) =>
  transition.name
    ? `la transition ${transition.name}`
    : `la transition de ${transition.from} vers ${transition.to}`;

const masteryBox = (scope: Page | Locator, item: string, role: PracticeRole) =>
  scope.getByRole('checkbox', { name: `Je sais faire ${item} en ${role}`, exact: true });

const anyMasteryBox = (page: Page) =>
  page.getByRole('main').getByRole('checkbox', { name: /^Je sais faire / });

const sectionOf = (page: Page, title: string) => page.getByRole('region', { name: title, exact: true });

const isRepertoireChange = (request: Request) => /\/repertoire\/(poses|transitions)\//.test(request.url());

/** Runs an action, then waits until the declarations or withdrawals it sent are settled (answered or failed). */
const saving = async (page: Page, action: () => Promise<void>, count = 1) => {
  let settled = 0;
  const finished = new Promise<void>((resolve) => {
    const settle = (request: Request) => {
      if (!isRepertoireChange(request) || ++settled < count) return;
      page.off('requestfinished', settle);
      page.off('requestfailed', settle);
      resolve();
    };
    page.on('requestfinished', settle);
    page.on('requestfailed', settle);
  });
  await action();
  await finished;
};

/** Opens the page of the pose as it was before the incidents of the scenario (outage, expired session), if needed. */
const onPoseOf = async (page: Page, apis: SimulatedApis, pose: string) => {
  const path = posePath(apis.catalogApi.poseNamed(pose).id);
  if (page.url().startsWith('http') && new URL(page.url()).pathname === path) return;
  await beforeTheIncidents(apis, async () => {
    await page.goto(path);
    await expect(anyMasteryBox(page).first()).toBeVisible();
  });
};

/** Checks or unchecks a box « Je sais faire », and waits until it is recorded or refused. */
const toggle = async (page: Page, box: Locator, checked: boolean) => {
  await expect(box).toBeChecked({ checked: !checked });
  await saving(page, () => box.click());
};

// --- The repertoire before the scenario ------------------------------------------------------------------------

Given(
  /^(\S+) est utilisateur, avec l'adresse "([^"]+)"$/,
  async ({ identityApi }, name: string, email: string) => {
    identityApi.addAccount(email, defaultPassword);
    identityApi.people.set(name, { email, password: defaultPassword });
  },
);

Given(
  /^(\S+) maîtrise la pose "([^"]+)" (en base|en flyer|en base et en flyer)$/,
  async ({ identityApi, catalogApi, repertoireApi }, name: string, pose: string, roles: string) => {
    repertoireApi.declare(emailOf(identityApi, name), 'pose', catalogApi.poseNamed(pose).id, rolesOf(roles));
  },
);

Given(
  /^(\S+) maîtrise les poses "([^"]+)" et "([^"]+)" (en base|en flyer|en base et en flyer)$/,
  async (
    { identityApi, catalogApi, repertoireApi },
    name: string,
    first: string,
    second: string,
    roles: string,
  ) => {
    for (const pose of [first, second])
      repertoireApi.declare(
        emailOf(identityApi, name),
        'pose',
        catalogApi.poseNamed(pose).id,
        rolesOf(roles),
      );
  },
);

Given(
  /^le répertoire d'(\S+) est momentanément impossible à charger$/,
  async ({ identityApi, repertoireApi }, name: string) => {
    repertoireApi.makeUnloadable(emailOf(identityApi, name));
  },
);

// --- Declaring and withdrawing on the page of a pose -----------------------------------------------------------

When(
  /^(\S+) (déclare|retire) sur le site (?:maîtriser|sa maîtrise de) la pose "([^"]+)" en (base|flyer)$/,
  async (
    { page, identityApi, catalogApi, contributionApi },
    _name: string,
    verb: string,
    pose: string,
    role: PracticeRole,
  ) => {
    await onPoseOf(page, { identityApi, catalogApi, contributionApi }, pose);
    await toggle(page, masteryBox(page, pose, role), verb === 'déclare');
  },
);

const declareTransition = async (
  page: Page,
  apis: SimulatedApis,
  pose: string,
  transition: TransitionWording,
  role: PracticeRole,
  section?: string,
) => {
  await onPoseOf(page, apis, pose);
  const scope = section ? sectionOf(page, section) : page.getByRole('main');
  await toggle(page, masteryBox(scope, spokenTransition(transition), role).first(), true);
};

When(
  new RegExp(
    `^(\\S+) (?:déclare sur le site|a coché sur le site), depuis (?:la section « ([^»]+) » de )?la page de la pose "([^"]+)", (?:maîtriser )?${aTransition} en (base|flyer)$`,
  ),
  async (
    { page, identityApi, catalogApi, contributionApi },
    _name: string,
    section: string | undefined,
    pose: string,
    from: string | undefined,
    to: string | undefined,
    named: string | undefined,
    role: PracticeRole,
  ) => {
    await declareTransition(
      page,
      { identityApi, catalogApi, contributionApi },
      pose,
      transitionWording(from, to, named),
      role,
      section,
    );
  },
);

When(
  new RegExp(`^(\\S+) retire sur le site sa maîtrise de ${aTransition} en (base|flyer)$`),
  async (
    { page },
    _name: string,
    from: string | undefined,
    to: string | undefined,
    named: string | undefined,
    role: PracticeRole,
  ) => {
    const box = masteryBox(
      page.getByRole('main'),
      spokenTransition(transitionWording(from, to, named)),
      role,
    ).first();
    await toggle(page, box, false);
  },
);

When(
  /^(\S+) consulte de nouveau la pose "([^"]+)" du catalogue$/,
  async ({ page, catalogApi }, _name: string, pose: string) => {
    await page.goto(posePath(catalogApi.poseNamed(pose).id));
  },
);

When(/^(\S+) accepte la suggestion « (.+) »$/, async ({ page }, _name: string, button: string) => {
  const poses = button
    .replace(/^Cocher aussi /, '')
    .replace(/ en (base|flyer)$/, '')
    .split(' et ');
  await saving(
    page,
    () => page.getByRole('main').getByRole('button', { name: button, exact: true }).click(),
    poses.length,
  );
});

When(/^il se connecte depuis l'invitation avec l'adresse "([^"]+)"$/, async ({ page }, email: string) => {
  await page.getByRole('main').getByRole('link', { name: 'Se connecter', exact: true }).click();
  const form = page.getByRole('form', { name: 'Se connecter' });
  await form.getByLabel('Adresse e-mail').fill(email);
  await form.getByLabel('Mot de passe', { exact: true }).fill(defaultPassword);
  await form.getByRole('button', { name: 'Se connecter' }).click();
});

// --- What the page of a pose shows ------------------------------------------------------------------------------

/** The boxes of a pose, once shown: checked or not in each role. */
const expectPoseBoxes = async (page: Page, pose: string, roles: readonly PracticeRole[]) => {
  for (const role of ['base', 'flyer'] as const)
    await expect(masteryBox(page.getByRole('main'), pose, role)).toBeChecked({
      checked: roles.includes(role),
    });
};

Then(
  /^la page de la pose indique qu(?:e |')(\S+) maîtrise "([^"]+)" en (base|flyer), mais pas en (?:base|flyer)$/,
  async ({ page }, _name: string, pose: string, role: PracticeRole) => expectPoseBoxes(page, pose, [role]),
);

Then(
  /^la page de la pose indique qu(?:e |')(\S+) ne maîtrise "([^"]+)" ni en base ni en flyer$/,
  async ({ page }, _name: string, pose: string) => expectPoseBoxes(page, pose, []),
);

Then(
  /^la page de la pose "([^"]+)" indique qu(?:e |')(\S+) maîtrise "([^"]+)" en (base|flyer), mais pas en (?:base|flyer)$/,
  async ({ page, catalogApi }, pagePose: string, _name: string, pose: string, role: PracticeRole) => {
    await page.goto(posePath(catalogApi.poseNamed(pagePose).id));
    await expectPoseBoxes(page, pose, [role]);
  },
);

Then(
  new RegExp(
    `^la section « ([^»]+) » indique (?:aussi )?qu(?:e |')(\\S+) maîtrise ${aTransition} en (base|flyer), mais pas en (?:base|flyer)$`,
  ),
  async (
    { page },
    section: string,
    _name: string,
    from: string | undefined,
    to: string | undefined,
    named: string | undefined,
    role: PracticeRole,
  ) => {
    const item = spokenTransition(transitionWording(from, to, named));
    for (const each of ['base', 'flyer'] as const)
      await expect(masteryBox(sectionOf(page, section), item, each)).toBeChecked({ checked: each === role });
  },
);

Then(
  /^le bloc « Je sais faire » de la pose est accompagné de l'aide « (.+) »$/,
  async ({ page }, help: string) => {
    const pose = (await page.getByRole('heading', { level: 1 }).innerText()).trim();
    const block = page
      .getByRole('group', { name: 'Je sais faire', exact: true })
      .filter({ has: masteryBox(page, pose, 'base') });
    await expect(block).toHaveAccessibleDescription(help);
    // Once only: neither in the transitions nor repeated.
    await expect(page.getByText(help, { exact: true })).toHaveCount(1);
  },
);

Then(
  /^la page de la pose invite une seule fois le visiteur avec « (.+) » et le lien « (.+) »$/,
  async ({ page }, invitation: string, link: string) => {
    const sentence = page.getByRole('main').getByText(invitation, { exact: true });
    await expect(sentence).toHaveCount(1);
    await expect(sentence).toBeVisible();
    await expect(
      page.getByRole('main').locator('.mastery-invitation').getByRole('link', { name: link, exact: true }),
    ).toBeVisible();
  },
);

Then(
  /^la page de la pose ne propose (?:plus )?de déclarer la maîtrise ni de la pose ni de ses transitions$/,
  async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expect(anyMasteryBox(page)).toHaveCount(0);
  },
);

Then(
  /^la page de la pose "([^"]+)" est présentée de nouveau, avec les cases « Je sais faire » d'(\S+)$/,
  async ({ page }, pose: string, _name: string) => {
    await expect(page.getByRole('heading', { level: 1, name: pose, exact: true })).toBeVisible();
    await expectPoseBoxes(page, pose, []);
  },
);

Then(
  /^la page de la pose signale « (.+) » avec le bouton « (.+) »$/,
  async ({ page }, message: string, button: string) => {
    const alert = page.getByRole('main').getByRole('alert').filter({ hasText: message });
    await expect(alert).toHaveText(message);
    await expect(
      page
        .getByRole('main')
        .locator('.mastery-unavailable')
        .getByRole('button', { name: button, exact: true }),
    ).toBeVisible();
  },
);

Then(/^le site invite (\S+) à se reconnecter$/, async ({ page }, _name: string) => {
  const banner = page.getByRole('region', { name: 'Session expirée' });
  await expect(banner).toContainText('Ta session a expiré.');
  await expect(banner.getByRole('link', { name: 'Se connecter' })).toBeVisible();
});

// Décision A (2026-11-30): the banner says what was not recorded, and its link takes the focus.
Then(
  /^le site invite (\S+) à se reconnecter avec « (.+) »$/,
  async ({ page }, _name: string, sentence: string) => {
    const banner = page.getByRole('region', { name: 'Session expirée' });
    await expect(banner).toContainText(sentence);
    await expect(banner.getByRole('link', { name: 'Se connecter' })).toBeFocused();
    await expect(page.getByRole('alert')).toHaveCount(0);
  },
);

// --- The suggestion of the poses (M15) ------------------------------------------------------------------------

const suggestionButtons = (page: Page) =>
  page.getByRole('main').getByRole('button', { name: /^Cocher aussi / });

Then(
  /^le site suggère à (\S+) « (.+) » avec le bouton « (.+) »$/,
  async ({ page }, _name: string, question: string, button: string) => {
    await expect(page.getByRole('main').getByText(question, { exact: true })).toBeVisible();
    await expect(suggestionButtons(page)).toHaveAccessibleName(button);
  },
);

Then(/^le site suggère à (\S+) le bouton « (.+) »$/, async ({ page }, _name: string, button: string) => {
  await expect(suggestionButtons(page)).toHaveAccessibleName(button);
});

Then(/^le site ne suggère pas à (\S+) de cocher d'autres poses$/, async ({ page }, _name: string) => {
  await expect(suggestionButtons(page)).toHaveCount(0);
  await expect(page.getByRole('main').getByText(/^Et ses poses, tu sais les faire/)).toHaveCount(0);
});

// --- The catalog (M14) ------------------------------------------------------------------------------------------

const cardOf = (page: Page, pose: string) =>
  page
    .getByRole('list', { name: 'Poses du catalogue' })
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { level: 2, name: pose, exact: true }) });

const masteryMarkers = (scope: Page | Locator) => scope.getByText(/^Tu sais la faire/);

Then(/^la carte de la pose "([^"]+)" indique « (.+) »$/, async ({ page }, pose: string, marker: string) => {
  await expect(masteryMarkers(cardOf(page, pose))).toHaveText(marker);
});

Then(/^la carte de la pose "([^"]+)" n'indique aucune maîtrise$/, async ({ page }, pose: string) => {
  await expect(cardOf(page, pose)).toBeVisible();
  await expect(masteryMarkers(cardOf(page, pose))).toHaveCount(0);
});

Then("aucune carte du catalogue n'indique de maîtrise", async ({ page }) => {
  await expect(page.getByRole('list', { name: 'Poses du catalogue' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(masteryMarkers(page.getByRole('main'))).toHaveCount(0);
});

Then('le catalogue ne signale aucune erreur', async ({ page }) => {
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
});
