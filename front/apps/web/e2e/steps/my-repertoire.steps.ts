import { expect, type Page, type Request } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { Given, Then, When } from '../fixtures';
import type { MyRepertoirePage, PracticeRole } from '../pages/my-repertoire-page';
import { posePath } from '../pages/pose-page';
import type { CatalogApi } from '../support/catalog-api';
import type { IdentityApi } from '../support/identity-api';
import { defaultPassword, expectSignedIn, signInThroughTheSite } from '../support/people';
import { beforeTheIncidents, type SimulatedApis } from '../support/reachability';
import type { RepertoireApi } from '../support/repertoire-api';

// Story 15b « Mon répertoire »: scenarios @web of repertoire/remplir-ce-que-je-sais-faire.feature (R1 to R13).

const pageTitle = 'Ce que je sais faire';
/** Spaces compared as one, whatever they are (the narrow no-break spaces of the labels). */
const spaces = (text: string) => text.replace(/\s+/g, ' ').trim();

const emailOf = (identityApi: IdentityApi, name: string) => {
  const person = identityApi.people.get(name);
  if (!person) throw new Error(`Personne inconnue : ${name}`);
  return person.email;
};

/** « la transition de "Throne" vers "Bird" » or « la transition "Ninja Star" ». */
const aTransition = /la transition (?:de "([^"]+)" vers "([^"]+)"|"([^"]+)")/.source;

/** The spoken name of a transition in the boxes: « la transition de Throne vers Bird », « la transition Ninja Star ». */
const spokenTransition = (from: string | undefined, to: string | undefined, named: string | undefined) =>
  named ? `la transition ${named}` : `la transition de ${from} vers ${to}`;

const yes = (cell: string) => cell === 'oui';

const isRepertoireChange = (request: Request) => /\/repertoire\/(poses|transitions)\//.test(request.url());

/** Runs an action, then waits until the declarations or withdrawals it sent are settled (answered or failed). */
const saving = async (page: Page, action: () => Promise<void>) => {
  const settled = new Promise<void>((resolve) => {
    const settle = (request: Request) => {
      if (!isRepertoireChange(request)) return;
      page.off('requestfinished', settle);
      page.off('requestfailed', settle);
      resolve();
    };
    page.on('requestfinished', settle);
    page.on('requestfailed', settle);
  });
  await action();
  await settled;
};

/** The page « Ce que je sais faire », opened as it was before the incidents of the scenario (outage, expired session). */
const onMyRepertoire = async (myRepertoirePage: MyRepertoirePage, apis: SimulatedApis) => {
  if (await myRepertoirePage.isOpen()) return;
  await beforeTheIncidents(apis, () => myRepertoirePage.open());
};

/** A published transition of the simulated catalog, by its name or by its poses. */
const transitionIn = (catalogApi: CatalogApi, from?: string, to?: string, named?: string) => {
  const transition = catalogApi.transitions.find((published) =>
    named
      ? published.name === named
      : published.name === null &&
        catalogApi.poseWithId(published.fromPoseId)?.name === from &&
        catalogApi.poseWithId(published.toPoseId)?.name === to,
  );
  if (!transition) throw new Error(`Aucune transition publiée ${named ?? `de ${from} vers ${to}`}`);
  return transition;
};

/** A pose or a named transition, by its name: what « le répertoire d'Alice contient » names. */
const declareNamed = (
  catalogApi: CatalogApi,
  repertoireApi: RepertoireApi,
  email: string,
  name: string,
  roles: PracticeRole[],
) => {
  const pose = catalogApi.published.find((published) => published.name === name);
  if (pose) repertoireApi.declare(email, 'pose', pose.id, roles);
  else
    repertoireApi.declare(
      email,
      'transition',
      transitionIn(catalogApi, undefined, undefined, name).id,
      roles,
    );
};

const rolesOf = (wording: string): PracticeRole[] =>
  (['base', 'flyer'] as const).filter((role) => wording.includes(`en ${role}`));

const quotedNames = (text: string) => [...text.matchAll(/"([^"]+)"/g)].map((match) => match[1]!);

// --- People and the catalog before the scenario ---------------------------------------------------------------

const roles = { utilisateur: 'user', validateur: 'validator', administrateur: 'administrator' } as const;

Given(
  /^(\S+) est (utilisateur|validateur|administrateur), connectée? sur le site avec l'adresse "([^"]+)"$/,
  async ({ page, identityApi }, name: string, role: keyof typeof roles, email: string) => {
    identityApi.addAccount(email, defaultPassword, roles[role]);
    identityApi.people.set(name, { email, password: defaultPassword });
    await signInThroughTheSite(page, email, defaultPassword);
    await expectSignedIn(page, email);
  },
);

Given(/^la pose publiée "([^"]+)" dans le catalogue$/, async ({ catalogApi }, name: string) => {
  catalogApi.publish({ name });
});

Given(
  /^(\S+) a proposé la pose "([^"]+)", en attente de validation$/,
  async ({ identityApi, contributionApi }, name: string, pose: string) => {
    contributionApi.addPending({
      name: pose,
      baseDifficulty: 'discovery',
      flyerDifficulty: 'discovery',
      canStartFlow: true,
      canEndFlow: true,
      contributorEmail: identityApi.people.get(name)?.email ?? `${name.toLowerCase()}@example.org`,
    });
  },
);

Given(
  /^(\S+) maîtrise la transition (?:(?:sans nom )?de "([^"]+)" vers "([^"]+)"|"([^"]+)"(?: de "[^"]+" vers "[^"]+")?) (en base|en flyer|en base et en flyer)$/,
  async (
    { identityApi, catalogApi, repertoireApi },
    name: string,
    from: string | undefined,
    to: string | undefined,
    named: string | undefined,
    wording: string,
  ) => {
    repertoireApi.declare(
      emailOf(identityApi, name),
      'transition',
      transitionIn(catalogApi, from, to, named).id,
      rolesOf(wording),
    );
  },
);

/** « rien », « la pose "Bird" en base », « les poses "Bird" et "Star" en flyer, et "Ninja Star" en base »… */
Given(
  /^le répertoire d'(\S+) contient (.+)$/,
  async ({ identityApi, catalogApi, repertoireApi }, name: string, content: string) => {
    if (content === 'rien') return;
    const email = emailOf(identityApi, name);
    for (const clause of content.split(', et '))
      for (const item of quotedNames(clause))
        declareNamed(catalogApi, repertoireApi, email, item, rolesOf(clause));
  },
);

Given('le catalogue est momentanément impossible à charger', async ({ catalogApi }) => {
  catalogApi.setUnreachable(true);
});

// --- Finding the page (R1) -------------------------------------------------------------------------------------

const headerLink = (page: Page) =>
  page.getByRole('navigation', { name: 'Compte' }).getByRole('link', { name: pageTitle, exact: true });

Then(/^l'en-tête propose à (\S+) le lien « Ce que je sais faire »$/, async ({ page }, _name: string) => {
  await expect(headerLink(page)).toBeVisible();
  await expect(headerLink(page)).toHaveAttribute('href', '/je-sais-faire');
});

Then("l'en-tête ne propose pas le lien « Ce que je sais faire »", async ({ page }) => {
  await expect(
    page.getByRole('navigation', { name: 'Compte' }).getByRole('link', { name: 'Se connecter' }),
  ).toBeVisible();
  await expect(headerLink(page)).toHaveCount(0);
});

When(/^(\S+) consulte les poses du catalogue sur un écran étroit$/, async ({ page }, _name: string) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');
});

Then(
  /^l'en-tête présente à (\S+) le lien « (.+) », nommé « (.+) » pour les lecteurs d'écran$/,
  async ({ page }, _name: string, visible: string, accessibleName: string) => {
    const link = page
      .getByRole('navigation', { name: 'Compte' })
      .getByRole('link', { name: accessibleName, exact: true });
    await expect(link).toBeVisible();
    // The short label is the one seen; the long one, which names the link, is only hidden visually.
    const width = (text: string) =>
      link.getByText(text, { exact: true }).evaluate((label) => label.getBoundingClientRect().width);
    expect(await width(visible)).toBeGreaterThan(10);
    expect(await width(accessibleName)).toBeLessThanOrEqual(1);
  },
);

When(/^(\S+) ouvre depuis l'en-tête le lien « Ce que je sais faire »$/, async ({ page }, _name: string) => {
  await headerLink(page).click();
});

When('un visiteur ouvre la page « Ce que je sais faire »', async ({ page }) => {
  await page.goto('/je-sais-faire');
});

When(
  /^il se connecte avec l'adresse "([^"]+)", invité par « (.+) »$/,
  async ({ page, signInForm }, email: string, context: string) => {
    await expect(page.getByRole('main').getByText(context, { exact: true })).toBeVisible();
    await signInForm.fill(email, defaultPassword);
    await signInForm.submit();
  },
);

When(
  /^(\S+) ouvre, depuis le bloc « Je sais faire » de la pose, le lien « (.+) »$/,
  async ({ page }, _name: string, link: string) => {
    await page
      .getByRole('main')
      .locator('.mastery-panel')
      .getByRole('link', { name: link, exact: true })
      .click();
  },
);

Then(
  /^la page « Ce que je sais faire » d'(\S+) est présentée$/,
  async ({ page, myRepertoirePage }, _name: string) => {
    await expect(page).toHaveURL(/\/je-sais-faire(\?|$)/);
    await expect(myRepertoirePage.title).toBeVisible();
    await expect(myRepertoirePage.boxes.first()).toBeVisible();
    await expect(page).toHaveTitle('Ce que je sais faire – AcroFunJam');
  },
);

// --- Consulting the page ---------------------------------------------------------------------------------------

When(
  /^(\S+) consulte ce qu'elle sait faire sur le site(?:, dans la vue « (.+) »)?$/,
  async ({ myRepertoirePage }, _name: string, view: string | undefined) => {
    await myRepertoirePage.open();
    if (view) await myRepertoirePage.view(view).check();
  },
);

When(
  /^(\S+) (?:recherche|a recherché) « (.+) » dans ce qu'elle sait faire$/,
  async ({ myRepertoirePage }, _name: string, search: string) => {
    if (!(await myRepertoirePage.isOpen())) await myRepertoirePage.open();
    await myRepertoirePage.searchField.fill(search);
  },
);

When(/^(\S+) choisit « (.+) »$/, async ({ myRepertoirePage }, _name: string, button: string) => {
  await myRepertoirePage.main.getByRole('button', { name: button, exact: true }).click();
});

When(/^(\S+) revient à la page précédente$/, async ({ page }, _name: string) => {
  await page.goBack();
});

// --- What the page presents (R2, R3, R6, R7, R12) ----------------------------------------------------------------

Then(
  'la page « Ce que je sais faire » présente les poses, dans cet ordre :',
  async ({ myRepertoirePage }, table: DataTable) => {
    await expect(myRepertoirePage.boxes.first()).toBeVisible();
    await expect
      .poll(() => myRepertoirePage.presentedPoses())
      .toEqual(
        table.hashes().map((row) => ({
          element: `pose ${row['pose']}`,
          base: yes(row['en base']!),
          flyer: yes(row['en flyer']!),
        })),
      );
  },
);

Then(
  'la page « Ce que je sais faire » présente les transitions, dans cet ordre :',
  async ({ myRepertoirePage }, table: DataTable) => {
    await expect(myRepertoirePage.boxes.first()).toBeVisible();
    await expect
      .poll(async () =>
        (await myRepertoirePage.presentedTransitions()).map(({ from, label, base, flyer }) => ({
          from,
          label,
          base,
          flyer,
        })),
      )
      .toEqual(
        table.hashes().map((row) => ({
          from: row['depuis'],
          label: row['transition'],
          base: yes(row['en base']!),
          flyer: yes(row['en flyer']!),
        })),
      );
  },
);

Then(
  'la page « Ce que je sais faire » présente exactement :',
  async ({ myRepertoirePage }, table: DataTable) => {
    const expected = table.hashes().map((row) => ({
      element: row['élément'],
      base: yes(row['en base']!),
      flyer: yes(row['en flyer']!),
    }));
    await expect
      .poll(async () => [
        ...(await myRepertoirePage.presentedPoses()),
        ...(await myRepertoirePage.presentedTransitions()).map(({ element, base, flyer }) => ({
          element,
          base,
          flyer,
        })),
      ])
      .toEqual(expected);
  },
);

/** « "Bird" », « aucune », « "Bird → Throne", "Throne → Bird" ». */
Then(
  /^la page « Ce que je sais faire » présente les (poses|transitions) (aucune|".+")$/,
  async ({ myRepertoirePage }, section: string, names: string) => {
    const expected = names === 'aucune' ? [] : quotedNames(names);
    await expect
      .poll(async () =>
        section === 'poses'
          ? (await myRepertoirePage.presentedPoses()).map((row) => row.element.replace(/^pose /, ''))
          : (await myRepertoirePage.presentedTransitions()).map((row) => row.designation),
      )
      .toEqual(expected);
  },
);

Then(
  /^la page « Ce que je sais faire » ne présente pas la pose "([^"]+)"$/,
  async ({ myRepertoirePage }, pose: string) => {
    await expect(myRepertoirePage.boxes.first()).toBeVisible();
    await expect(myRepertoirePage.poseRow(pose)).toHaveCount(0);
    await expect(myRepertoirePage.main.getByText(pose, { exact: true })).toHaveCount(0);
  },
);

Then(
  /^la page « Ce que je sais faire » présente la transition "([^"]+)" de difficulté base "([^"]+)" et de difficulté flyer "([^"]+)"$/,
  async ({ myRepertoirePage }, named: string, base: string, flyer: string) => {
    const row = myRepertoirePage.section('Transitions').getByRole('listitem').filter({ hasText: named });
    const level = (role: string) => row.locator(`.difficulty-inline__${role} dd`);
    await expect(level('base')).toHaveText(new RegExp(`^${base}$`, 'i'));
    await expect(level('flyer')).toHaveText(new RegExp(`^${flyer}$`, 'i'));
  },
);

Then(
  /^la page « Ce que je sais faire » présente la pose "([^"]+)" avec la vignette de sa photo « (.+) »$/,
  async ({ myRepertoirePage, catalogApi }, pose: string, _altText: string) => {
    const main = catalogApi.photosOf(catalogApi.poseNamed(pose).id)[0]!;
    const thumbnail = myRepertoirePage.poseRow(pose).locator('img');
    await expect(thumbnail).toHaveAttribute('src', main.sources.thumbnail);
    // Decorative (R2): the name of the pose is written next to it.
    await expect(thumbnail).toHaveAttribute('alt', '');
    await expect
      .poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0);
  },
);

Then(
  /^la page « Ce que je sais faire » présente la pose "([^"]+)" sans vignette ni espace réservé$/,
  async ({ myRepertoirePage }, pose: string) => {
    await expect(myRepertoirePage.poseRow(pose)).toBeVisible();
    await expect(myRepertoirePage.poseRow(pose).locator('img, .repertoire-row__thumbnail')).toHaveCount(0);
  },
);

Then(
  /^la page « Ce que je sais faire » présente la transition de "([^"]+)" vers "([^"]+)" sans vignette$/,
  async ({ myRepertoirePage }, from: string, to: string) => {
    const row = myRepertoirePage.transitionRow(from, `Vers ${to}`);
    await expect(row).toBeVisible();
    await expect(row.locator('img')).toHaveCount(0);
  },
);

When(
  /^(\S+) ouvre, depuis ce qu'elle sait faire, la pose "([^"]+)"$/,
  async ({ myRepertoirePage }, _name: string, pose: string) => {
    if (!(await myRepertoirePage.isOpen())) await myRepertoirePage.open();
    await myRepertoirePage.section('Poses').getByRole('link', { name: pose, exact: true }).click();
  },
);

When(
  /^(\S+) ouvre, depuis ce qu'elle sait faire, la transition de "([^"]+)" vers "([^"]+)"$/,
  async ({ myRepertoirePage }, _name: string, from: string, to: string) => {
    if (!(await myRepertoirePage.isOpen())) await myRepertoirePage.open();
    await myRepertoirePage
      .group(from)
      .getByRole('link', { name: `Vers ${to}`, exact: true })
      .click();
  },
);

When(
  /^(\S+) ouvre, depuis ce qu'elle sait faire, les transitions de la pose "([^"]+)"$/,
  async ({ myRepertoirePage }, _name: string, pose: string) => {
    if (!(await myRepertoirePage.isOpen())) await myRepertoirePage.open();
    await myRepertoirePage.main
      .getByRole('link', { name: `Ses transitions depuis ${pose}`, exact: true })
      .click();
  },
);

Then(/^la page de la pose "([^"]+)" est présentée$/, async ({ page, catalogApi }, pose: string) => {
  await expect(page).toHaveURL(new RegExp(`${posePath(catalogApi.poseNamed(pose).id)}$`));
  await expect(page.getByRole('heading', { level: 1, name: pose, exact: true })).toBeVisible();
});

Then(
  /^la page de la pose "([^"]+)" est présentée sur la transition de "([^"]+)" vers "([^"]+)", dans « (.+) »$/,
  async ({ page, catalogApi }, pose: string, from: string, to: string, section: string) => {
    await expect(page.getByRole('heading', { level: 1, name: pose, exact: true })).toBeVisible();
    const anchor = `transition-depuis-${transitionIn(catalogApi, from, to).id}`;
    await expect(page).toHaveURL(new RegExp(`#${anchor}$`));
    // The title of the transition takes the focus, in the section « Transitions depuis … » (D5, UX-97).
    const region = page.getByRole('region', { name: section, exact: true });
    await expect(region.locator(`[id="${anchor}"] :focus`)).toHaveCount(1);
  },
);

Then(
  /^la page « Ce que je sais faire » amène (\S+) au groupe « (.+) »$/,
  async ({ myRepertoirePage }, _name: string, group: string) => {
    const title = myRepertoirePage
      .section('Transitions')
      .getByRole('heading', { level: 3, name: group, exact: true });
    await expect(title).toBeFocused();
    await expect(title).toBeInViewport();
  },
);

Then(
  /^la page « Ce que je sais faire » ne propose pas les transitions de la pose "([^"]+)"$/,
  async ({ myRepertoirePage }, pose: string) => {
    await expect(myRepertoirePage.poseRow(pose)).toBeVisible();
    await expect(
      myRepertoirePage.main.getByRole('link', { name: `Ses transitions depuis ${pose}`, exact: true }),
    ).toHaveCount(0);
  },
);

Then(
  /^la page « Ce que je sais faire » présente la vue « ([^»]+) »$/,
  async ({ myRepertoirePage }, view: string) => {
    await expect(myRepertoirePage.view(view)).toBeChecked();
    await expect(myRepertoirePage.boxes.first()).toBeVisible();
  },
);

Then(
  /^la page « Ce que je sais faire » présente la vue « ([^»]+) » et la recherche « (.+) »$/,
  async ({ page, myRepertoirePage }, view: string, search: string) => {
    await expect(page).toHaveURL(/\/je-sais-faire\?/);
    await expect(myRepertoirePage.view(view)).toBeChecked();
    await expect(myRepertoirePage.searchField).toHaveValue(search);
  },
);

// --- Messages of the page ----------------------------------------------------------------------------------------

Then(
  /^la page « Ce que je sais faire » indique « (.+?) »(?: avec le bouton « (.+) »)?$/,
  async ({ myRepertoirePage }, message: string, button: string | undefined) => {
    await expect(myRepertoirePage.title).toBeVisible();
    await expect.poll(async () => spaces(await myRepertoirePage.main.innerText())).toContain(spaces(message));
    if (button)
      await expect(myRepertoirePage.main.getByRole('button', { name: button, exact: true })).toBeVisible();
  },
);

Then(
  /^la page « Ce que je sais faire » indique qu(?:e |')(\S+) ne maîtrise "([^"]+)" ni en base ni en flyer$/,
  async ({ myRepertoirePage }, _name: string, pose: string) => {
    for (const role of ['base', 'flyer'] as const)
      await expect(myRepertoirePage.box(pose, role)).not.toBeChecked();
  },
);

Then('la page « Ce que je sais faire » ne propose aucune case', async ({ page, myRepertoirePage }) => {
  await expect(myRepertoirePage.title).toBeVisible();
  await expect(myRepertoirePage.main.getByRole('alert')).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(myRepertoirePage.boxes).toHaveCount(0);
});

Then(
  /^la page « Ce que je sais faire » signale « (.+) » avec le bouton « (.+) »$/,
  async ({ myRepertoirePage }, message: string, button: string) => {
    await expect(myRepertoirePage.main.getByRole('alert')).toHaveText(message);
    await expect(myRepertoirePage.main.getByRole('button', { name: button, exact: true })).toBeVisible();
  },
);

Then(
  /^la page « Ce que je sais faire » présente seulement « (.+) » avec le lien « (.+) »$/,
  async ({ myRepertoirePage }, invitation: string, link: string) => {
    await expect(myRepertoirePage.main.getByText(invitation, { exact: true })).toBeVisible();
    await expect(myRepertoirePage.main.getByRole('link', { name: link, exact: true })).toBeVisible();
    await expect(myRepertoirePage.boxes).toHaveCount(0);
    await expect(myRepertoirePage.searchField).toHaveCount(0);
  },
);

// --- Checking on the page (R4, R5) ------------------------------------------------------------------------------

When(
  new RegExp(
    `^(\\S+) (déclare|retire|a coché|a retiré) sur la page « Ce que je sais faire » (?:maîtriser |sa maîtrise de )?(?:la pose "([^"]+)"|${aTransition}) en (base|flyer)$`,
  ),
  async (
    { page, myRepertoirePage, identityApi, catalogApi, contributionApi },
    _name: string,
    verb: string,
    pose: string | undefined,
    from: string | undefined,
    to: string | undefined,
    named: string | undefined,
    role: PracticeRole,
  ) => {
    await onMyRepertoire(myRepertoirePage, { identityApi, catalogApi, contributionApi });
    const box = myRepertoirePage.box(pose ?? spokenTransition(from, to, named), role);
    const checked = verb === 'déclare' || verb === 'a coché';
    await expect(box).toBeChecked({ checked: !checked });
    await saving(page, () => box.click());
  },
);

Then(
  new RegExp(
    `^la section « ([^»]+) » indique qu(?:e |')(\\S+) ne maîtrise ${aTransition} ni en base ni en flyer$`,
  ),
  async (
    { page },
    section: string,
    _name: string,
    from: string | undefined,
    to: string | undefined,
    named: string | undefined,
  ) => {
    const region = page.getByRole('region', { name: section, exact: true });
    for (const role of ['base', 'flyer'] as const)
      await expect(
        region.getByRole('checkbox', {
          name: `Je sais faire ${spokenTransition(from, to, named)} en ${role}`,
          exact: true,
        }),
      ).not.toBeChecked();
  },
);
