import { expect, type Locator, type Page } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { Given, Then, When } from '../fixtures';
import type { AddPhotoForm } from '../pages/add-photo-form';
import { IdentityForm } from '../pages/identity-pages';
import { posePath } from '../pages/pose-page';
import type { ValidationPage } from '../pages/validation-page';
import type { CatalogApi } from '../support/catalog-api';
import type { IdentityApi } from '../support/identity-api';
import { defaultPassword } from '../support/people';
import type { PhotoApi } from '../support/photo-api';
import { dimensionsNamed, fileNamed } from '../support/photo-files';
import type { PhotoProposalApi } from '../support/photo-proposal-api';
import { beforeTheIncidents, type SimulatedApis } from '../support/reachability';

// Story 11 « Proposer des photos d'une pose »: scenarios @web of contribution/proposer-une-photo-d-une-pose.feature,
// contribution/valider-une-photo-proposee.feature, and the rule « signaler une photo » of
// catalogue/consulter-les-photos-des-poses.feature.

const myProposalsPath = '/mes-propositions';
const proposePhotoPath = (poseId: string) => `${posePath(poseId)}/proposer-une-photo`;
const aPhoto = /une photo \S+ de [\d,]+ Mo de \d+×\d+/.source;

const emailOf = (identityApi: IdentityApi, name: string) =>
  identityApi.people.get(name)?.email ?? `${name.toLowerCase()}@example.org`;

const defaultAltText = (pose: string) => `${pose} vu de profil`;
const defaultCredit = 'Léa Martin';

/** « Photo de Throne »: the card of a photo proposal (in the queue or in « Mes propositions »). */
const cardOf = (page: Page, title: string) => page.getByRole('article', { name: title, exact: true });

const openPose = async (page: Page, catalogApi: CatalogApi, name: string) => {
  await page.goto(posePath(catalogApi.poseNamed(name).id));
  await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
};

/** « N photos »: photos of a pose added before the scenario. */
const addSomePhotos = (photoApi: PhotoApi, pose: string, count: number) => {
  for (let i = photoApi.of(pose).length + 1; i <= count; i++)
    photoApi.add(pose, { altText: `${pose}, photo ${i}`, credit: 'Hugo Bernard', width: 1600, height: 1200 });
};

// --- People -----------------------------------------------------------------------------------------------------

Given(/^(\S+) est administrateur$/, async ({ identityApi }, name: string) => {
  const email = emailOf(identityApi, name);
  identityApi.addAccount(email, defaultPassword, 'administrator');
  identityApi.people.set(name, { email, password: defaultPassword });
});

// --- The invitation on the page of a pose ------------------------------------------------------------------------

const actionsOf = (page: Page) => page.getByRole('main').locator('.pose-page__actions');

Then(
  /^la page de la pose invite (\S+) à « Proposer une photo de (.+) », à côté des invitations à proposer une transition et une modification$/,
  async ({ page }, _who: string, pose: string) => {
    const names = await actionsOf(page)
      .getByRole('link')
      .evaluateAll((links) => links.map((link) => link.textContent?.trim() ?? ''));
    await expect(
      actionsOf(page).getByRole('link', { name: `Proposer une photo de ${pose}`, exact: true }),
    ).toBeVisible();
    // After « Proposer une transition depuis Throne » and « Proposer une modification » (UX-60).
    expect(names.length).toBe(3);
    expect(names[0]).toBe(`Proposer une transition depuis ${pose}`);
    expect(names[1]).toBe('Proposer une modification');
  },
);

Then(/^la page de la pose n'invite pas à proposer une photo de (.+)$/, async ({ page }, pose: string) => {
  // The session is known once the page shows the invitations of a person who may propose, or the sign-in link.
  await expect(page.locator('.pose-page--loaded')).toBeVisible();
  await expect(
    page
      .getByRole('main')
      .getByRole('link', { name: 'Proposer une modification' })
      .or(page.getByRole('banner').getByRole('link', { name: 'Se connecter' })),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: `Proposer une photo de ${pose}`, exact: true })).toHaveCount(0);
});

// --- The page « Proposer une photo » -----------------------------------------------------------------------------

const proposeTitle = (page: Page, pose: string) =>
  page.getByRole('heading', { level: 1, name: `Proposer une photo de ${pose}`, exact: true });

/**
 * The page « Proposer une photo de Throne », opened from the page of the pose as it was before the incidents of the
 * scenario (outage, expired session): the incident happens while the page is open.
 */
const openProposePhotoPage = async (
  page: Page,
  apis: SimulatedApis,
  addPhotoForm: AddPhotoForm,
  pose: string,
): Promise<void> =>
  beforeTheIncidents(apis, async () => {
    await openPose(page, apis.catalogApi, pose);
    await actionsOf(page)
      .getByRole('link', { name: `Proposer une photo de ${pose}`, exact: true })
      .click();
    await expect(proposeTitle(page, pose)).toBeVisible();
    // The form, or the limit told in its place on arrival (UX-61).
    await expect(addPhotoForm.form.or(page.getByRole('main').locator('.stop-panel'))).toBeVisible();
  });

When(
  /^(\S+) commence à proposer sur le site une photo de la pose "([^"]+)"$/,
  async ({ page, identityApi, catalogApi, contributionApi, addPhotoForm }, _who: string, pose: string) =>
    openProposePhotoPage(page, { identityApi, catalogApi, contributionApi }, addPhotoForm, pose),
);

Given(
  /^(\S+) a commencé à proposer sur le site une photo de la pose "([^"]+)", qui avait alors (\d+) photos$/,
  async (
    { page, identityApi, catalogApi, contributionApi, photoApi, addPhotoForm },
    _who: string,
    pose: string,
    count: string,
  ) => {
    addSomePhotos(photoApi, pose, Number(count));
    await openProposePhotoPage(page, { identityApi, catalogApi, contributionApi }, addPhotoForm, pose);
  },
);

Given(
  /^la pose "([^"]+)" a atteint (\d+) photos depuis$/,
  async ({ photoApi }, pose: string, count: string) => addSomePhotos(photoApi, pose, Number(count)),
);

When(
  new RegExp(
    `^(\\S+) propose sur le site, depuis la pose "([^"]+)", (${aPhoto}), avec le texte alternatif « ([^»]+) » et le crédit « ([^»]+) »$`,
  ),
  async (
    { page, identityApi, catalogApi, contributionApi, addPhotoForm },
    _who: string,
    pose: string,
    file: string,
    altText: string,
    credit: string,
  ) => {
    await openProposePhotoPage(page, { identityApi, catalogApi, contributionApi }, addPhotoForm, pose);
    await addPhotoForm.choose(await fileNamed(page, file));
    await addPhotoForm.fill({ altText, credit, rights: true });
    await addPhotoForm.submit();
  },
);

When(
  new RegExp(`^(\\S+) termine de proposer sur le site (${aPhoto}) pour la pose "([^"]+)"$`),
  async ({ page, addPhotoForm }, _who: string, file: string, pose: string) => {
    await addPhotoForm.choose(await fileNamed(page, file));
    await addPhotoForm.fill({ altText: defaultAltText(pose), credit: defaultCredit, rights: true });
    await addPhotoForm.submit();
  },
);

When(
  /^(\S+) choisit sur le site, pour la proposition d'une photo de la pose "([^"]+)", (.+), avec le texte alternatif « ([^»]+) » et le crédit « ([^»]+) »$/,
  async (
    { page, identityApi, catalogApi, contributionApi, addPhotoForm },
    _who: string,
    pose: string,
    file: string,
    altText: string,
    credit: string,
  ) => {
    await openProposePhotoPage(page, { identityApi, catalogApi, contributionApi }, addPhotoForm, pose);
    await addPhotoForm.fill({ altText, credit, rights: true });
    await addPhotoForm.choose(await fileNamed(page, file));
  },
);

When(
  /^(un visiteur|\S+) ouvre directement la page de proposition d'une photo de la pose "([^"]+)"$/,
  async ({ page, catalogApi }, _who: string, pose: string) => {
    await page.goto(proposePhotoPath(catalogApi.poseNamed(pose).id));
  },
);

Then(
  /^le site résume, sous « (.+) », la charte des photos :$/,
  async ({ page }, title: string, rows: DataTable) => {
    const charter = page.getByRole('main').locator('details').filter({ hasText: title });
    await charter.getByText(title, { exact: true }).click();
    await expect(charter.getByRole('listitem')).toHaveText(rows.hashes().map((row) => row['point vérifié']!));
  },
);

Then('le site présente cette explication avant la case des droits', async ({ addPhotoForm }) => {
  const usage = addPhotoForm.form.locator('.photo-usage');
  await expect(usage).toBeVisible();
  const before = await usage.evaluate(
    (explanation, box) =>
      !!(explanation.compareDocumentPosition(box as Node) & Node.DOCUMENT_POSITION_FOLLOWING),
    await addPhotoForm.rights.elementHandle(),
  );
  expect(before).toBe(true);
  // Read with the box: it describes it.
  const id = await usage.getAttribute('id');
  await expect(addPhotoForm.rights).toHaveAttribute('aria-describedby', new RegExp(`(^| )${id}( |$)`));
});

Then(
  /^le site confirme à (\S+) « (.+) » et précise « (.+) »$/,
  async ({ page }, _who: string, title: string, text: string) => {
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.getByRole('main').getByText(text, { exact: true })).toBeVisible();
  },
);

Then(
  /^le site propose à (\S+) de voir ses propositions, de proposer une autre photo de (.+) ou de revenir à (.+)$/,
  async ({ page, catalogApi }, _who: string, pose: string, back: string) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Voir mes propositions', exact: true })).toHaveAttribute(
      'href',
      myProposalsPath,
    );
    await expect(
      main.getByRole('link', { name: `Proposer une autre photo de ${pose}`, exact: true }),
    ).toHaveAttribute('href', proposePhotoPath(catalogApi.poseNamed(pose).id));
    await expect(main.getByRole('link', { name: `Revenir à ${back}`, exact: true })).toHaveAttribute(
      'href',
      posePath(catalogApi.poseNamed(back).id),
    );
  },
);

Then(/^le site indique, sans proposer de choisir une photo, « (.+) »$/, async ({ page }, text: string) => {
  // The title of the block, then its text (h2, p): read as one message.
  const block = page.getByRole('main').locator('.stop-panel');
  const words = text.split(' ').map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  await expect(block).toHaveText(new RegExp(words.join('\\s*')));
  await expect(page.getByRole('main').locator('form')).toHaveCount(0);
  await expect(page.getByText('Choisir une photo')).toHaveCount(0);
});

Then(/^le site signale, à la place du formulaire, « (.+) »$/, async ({ page }, text: string) => {
  // As on arrival: the message replaces the fields, nothing is left to fill in or to abandon.
  await expect(page.getByRole('alert')).toContainText(text);
  await expect(page.getByRole('main').locator('form')).toHaveCount(0);
  await expect(page.getByRole('main').getByLabel('Crédit')).toHaveCount(0);
});

Then(
  /^le site propose à (\S+) de revenir à (.+)$/,
  async ({ page, catalogApi }, _who: string, pose: string) => {
    await expect(
      page.getByRole('main').getByRole('link', { name: `Revenir à ${pose}`, exact: true }),
    ).toHaveAttribute('href', posePath(catalogApi.poseNamed(pose).id));
  },
);

Then(
  /^le site présente à (\S+) la page « Ajouter une photo de (.+) »$/,
  async ({ page, catalogApi, addPhotoForm }, _who: string, pose: string) => {
    await expect(addPhotoForm.title(pose)).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(`${posePath(catalogApi.poseNamed(pose).id)}/ajouter-une-photo`);
  },
);

Then(
  /^le site invite le visiteur à se connecter, puis le ramène à la proposition d'une photo de (.+)$/,
  async ({ page, identityApi, catalogApi }, pose: string) => {
    const form = new IdentityForm(page, 'Se connecter');
    await expect(form.email).toBeVisible();
    await expect(page.getByText('Connecte-toi pour proposer une photo.', { exact: true })).toBeVisible();
    const path = proposePhotoPath(catalogApi.poseNamed(pose).id);
    expect(new URL(page.url()).searchParams.get('retour')).toBe(path);
    identityApi.addAccount('chloe@example.org', defaultPassword, 'user');
    await form.fill('chloe@example.org', defaultPassword);
    await form.submit();
    await expect(proposeTitle(page, pose)).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(path);
  },
);

Then(
  /^le texte alternatif « ([^»]+) » et le crédit « ([^»]+) » sont conservés$/,
  async ({ addPhotoForm }, altText: string, credit: string) => {
    await expect(addPhotoForm.altText).toHaveValue(altText);
    await expect(addPhotoForm.credit).toHaveValue(credit);
  },
);

Then("la case des droits n'est pas cochée", async ({ addPhotoForm }) => {
  await expect(addPhotoForm.rights).not.toBeChecked();
});

// --- Photo proposals made before the scenario --------------------------------------------------------------------

const proposedBefore = (
  photoProposalApi: PhotoProposalApi,
  identityApi: IdentityApi,
  who: string,
  pose: string,
  photo: { altText: string; credit?: string | undefined; width: number; height: number },
) =>
  photoProposalApi.addPending(
    pose,
    { ...photo, credit: photo.credit ?? defaultCredit },
    emailOf(identityApi, who),
  );

Given(
  new RegExp(
    `^(\\S+) a proposé pour la pose "([^"]+)" (${aPhoto}), avec le texte alternatif « ([^»]+) »(?: et le crédit « ([^»]+) »)?$`,
  ),
  async (
    { identityApi, photoProposalApi },
    who: string,
    pose: string,
    file: string,
    altText: string,
    credit: string | undefined,
  ) => {
    proposedBefore(photoProposalApi, identityApi, who, pose, { altText, credit, ...dimensionsNamed(file) });
  },
);

Given(
  /^(\S+) a une proposition de photo de la pose "([^"]+)" (en attente de validation|acceptée|acceptée, puis retirée de la pose|refusée)$/,
  async ({ identityApi, photoProposalApi, photoApi }, who: string, pose: string, status: string) => {
    const proposal = proposedBefore(photoProposalApi, identityApi, who, pose, {
      altText: defaultAltText(pose),
      width: 1600,
      height: 1200,
    });
    if (status.startsWith('acceptée')) photoProposalApi.acceptElsewhere(proposal);
    if (status === 'acceptée, puis retirée de la pose') photoApi.removeElsewhere(pose, defaultAltText(pose));
    if (status === 'refusée') photoProposalApi.rejectElsewhere(proposal, 'Une seule personne est visible.');
  },
);

Given(
  /^(\S+) a (\d+) propositions de photo en attente de validation$/,
  async ({ identityApi, photoProposalApi }, who: string, count: string) => {
    for (let i = 1; i <= Number(count); i++)
      proposedBefore(photoProposalApi, identityApi, who, 'Bird', {
        altText: `Bird, photo proposée ${i}`,
        width: 1600,
        height: 1200,
      });
  },
);

Given(
  /^(\S+) a proposé (\d+) photos au cours de la dernière heure, puis en a retiré (\d+)$/,
  async ({ identityApi, photoProposalApi }, who: string, sent: string, withdrawn: string) => {
    for (let i = 1; i <= Number(sent) - Number(withdrawn); i++)
      proposedBefore(photoProposalApi, identityApi, who, 'Bird', {
        altText: `Bird, photo proposée ${i}`,
        width: 1600,
        height: 1200,
      });
    photoProposalApi.setSendings(emailOf(identityApi, who), Number(sent));
  },
);

Given(
  /^(\S+) a refusé la proposition de la photo « ([^»]+) » de la pose "([^"]+)" par (\S+) avec le motif « (.+) »$/,
  async ({ photoProposalApi }, _who: string, altText: string, pose: string, _by: string, reason: string) =>
    photoProposalApi.rejectElsewhere(photoProposalApi.pendingOf(pose, altText), reason),
);

Given(
  /^(\S+) a accepté depuis la proposition de la photo « ([^»]+) » de la pose "([^"]+)" par (\S+)$/,
  async ({ photoProposalApi }, _who: string, altText: string, pose: string, _by: string) =>
    photoProposalApi.acceptElsewhere(photoProposalApi.pendingOf(pose, altText)),
);

// --- « Mes propositions » ----------------------------------------------------------------------------------------

/** The status of a card: « Statut : En attente de validation » (the paragraph, whole). */
const statusOf = (card: Locator) => card.locator('p').filter({ hasText: /^Statut : / });

Then(
  /^le site présente la proposition « (.+) », en attente de validation, avec l'aperçu de la photo « ([^»]+) »$/,
  async ({ page }, title: string, altText: string) => {
    const card = cardOf(page, title);
    await expect(statusOf(card)).toHaveText('Statut : En attente de validation');
    const preview = card.getByRole('img', { name: altText, exact: true });
    await expect(preview).toBeVisible();
    await expect
      .poll(() => preview.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0))
      .toBe(true);
  },
);

Then(
  /^le site indique pour la proposition « (.+) » « (.+) »$/,
  async ({ page }, title: string, text: string) => {
    await expect(cardOf(page, title).getByText(text, { exact: true })).toBeVisible();
  },
);

Then(
  /^le site présente la proposition « (.+) », refusée avec le motif « (.+) »$/,
  async ({ page }, title: string, reason: string) => {
    const card = cardOf(page, title);
    await expect(statusOf(card)).toHaveText(/^Statut : Refusée le /);
    await expect(card.getByText(reason, { exact: true })).toBeVisible();
    // No preview: the photo is deleted after the rejection.
    await expect(card.getByRole('img')).toHaveCount(0);
  },
);

Then(
  /^le site ne propose pas à (\S+) de retirer sa proposition « (.+) »$/,
  async ({ page }, _who: string, title: string) => {
    const card = cardOf(page, title);
    await expect(statusOf(card)).toBeVisible();
    await expect(card.getByRole('button', { name: /^Retirer ma proposition/ })).toHaveCount(0);
  },
);

Then(
  /^le site propose à (\S+) de voir la page de (.+) depuis la proposition « (.+) »$/,
  async ({ page, catalogApi }, _who: string, pose: string, title: string) => {
    await expect(
      cardOf(page, title).getByRole('link', { name: `Voir la page de ${pose}`, exact: true }),
    ).toHaveAttribute('href', posePath(catalogApi.poseNamed(pose).id));
  },
);

/** « Mes propositions », opened as it was before the incidents of the scenario (outage). */
const openMyProposals = async (page: Page, apis: SimulatedApis, title: string) =>
  beforeTheIncidents(apis, async () => {
    if (new URL(page.url().startsWith('http') ? page.url() : 'http://x/').pathname !== myProposalsPath)
      await page.goto(myProposalsPath);
    await expect(cardOf(page, title)).toBeVisible();
  });

const startWithdrawing = async (page: Page, apis: SimulatedApis, title: string) => {
  await openMyProposals(page, apis, title);
  const card = cardOf(page, title);
  await card
    .getByRole('button', {
      name: `Retirer ma proposition de ${title.charAt(0).toLowerCase()}${title.slice(1)}`,
      exact: true,
    })
    .click();
};

const confirmWithdrawal = async (page: Page, title: string) => {
  const zone = cardOf(page, title).getByRole('group');
  await zone.getByRole('button', { name: 'Retirer ma proposition', exact: true }).click();
};

When(
  /^(\S+) (?:commence|a commencé) à retirer sur le site sa proposition « (.+) »$/,
  async ({ page, identityApi, catalogApi, contributionApi }, _who: string, title: string) =>
    startWithdrawing(page, { identityApi, catalogApi, contributionApi }, title),
);

When(
  /^(\S+) retire sur le site sa proposition « (.+) », après confirmation$/,
  async ({ page, identityApi, catalogApi, contributionApi }, _who: string, title: string) => {
    await startWithdrawing(page, { identityApi, catalogApi, contributionApi }, title);
    await confirmWithdrawal(page, title);
  },
);

When(
  /^(\S+) confirme le retrait de sa proposition « (.+) »$/,
  async ({ page }, _who: string, title: string) => confirmWithdrawal(page, title),
);

Then(/^le site propose « (.+) » ou « (.+) »$/, async ({ page }, first: string, second: string) => {
  for (const name of [first, second])
    await expect(page.getByRole('main').getByRole('button', { name, exact: true })).toBeVisible();
});

Then(
  /^le site présente, à la place de la proposition « (.+) », « (.+) »$/,
  async ({ page }, title: string, report: string) => {
    await expect(page.getByRole('heading', { level: 2, name: report, exact: true })).toBeVisible();
    await expect(cardOf(page, title)).toHaveCount(0);
  },
);

Then(/^le site présente la proposition « (.+) » comme acceptée$/, async ({ page }, title: string) => {
  await expect(statusOf(cardOf(page, title))).toHaveText(/^Statut : Acceptée/);
});

// --- The validation queue ----------------------------------------------------------------------------------------

const openQueue = async (validationPage: ValidationPage) => {
  if (!validationPage.isOpen()) await validationPage.open();
};

Then(
  /^le site présente la proposition « (.+) » par "([^"]+)", avec l'aperçu de la photo « ([^»]+) », créditée « (.+) »$/,
  async ({ page }, title: string, contributor: string, altText: string, credit: string) => {
    const card = cardOf(page, title);
    await expect(card.getByText(new RegExp(`^Proposée par ${contributor} le `))).toBeVisible();
    const enlarge = card.getByRole('button', {
      name: `Agrandir la photo proposée : ${altText}`,
      exact: true,
    });
    await expect(enlarge).toBeVisible();
    await expect
      .poll(() =>
        enlarge
          .locator('img')
          .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
      )
      .toBe(true);
    await expect(card.locator('figcaption')).toHaveText(credit);
  },
);

When(
  /^(\S+) agrandit sur le site la photo de la proposition « (.+) »$/,
  async ({ page, validationPage }, _who: string, title: string) => {
    await openQueue(validationPage);
    await cardOf(page, title)
      .getByRole('button', { name: /^Agrandir la photo proposée/ })
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
  },
);

Then(
  /^le site présente en grand, sous le titre « (.+) », la photo proposée « ([^»]+) »$/,
  async ({ page }, title: string, altText: string) => {
    const dialog = page.getByRole('dialog', { name: title, exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('img', { name: altText, exact: true })).toBeVisible();
  },
);

Then('le site ne propose pas de signaler la photo', async ({ page }) => {
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Signaler cette photo' })).toHaveCount(0);
});

When(
  /^(\S+) accepte sur le site la proposition de la photo « ([^»]+) » de la pose "([^"]+)" par (\S+)$/,
  async ({ page, validationPage }, _who: string, _altText: string, pose: string, _by: string) => {
    await openQueue(validationPage);
    await cardOf(page, `Photo de ${pose}`)
      .getByRole('button', { name: 'Accepter et publier', exact: true })
      .click();
  },
);

When(
  /^(\S+) commence à refuser sur le site la proposition « (.+) »$/,
  async ({ page, validationPage }, _who: string, title: string) => {
    await openQueue(validationPage);
    await cardOf(page, title).getByRole('button', { name: 'Refuser', exact: true }).click();
  },
);

Then(/^le site précise pour le motif de refus « (.+) »$/, async ({ page }, help: string) => {
  const reason = page.getByRole('textbox', { name: 'Motif du refus', exact: true });
  await expect(reason).toBeVisible();
  await expect(reason).toHaveAccessibleDescription(new RegExp(help.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

When(
  /^(\S+) refuse sur le site la proposition de la photo « ([^»]+) » de la pose "([^"]+)" par (\S+) avec le motif « (.+) »$/,
  async (
    { page, validationPage },
    _who: string,
    _altText: string,
    pose: string,
    _by: string,
    reason: string,
  ) => {
    await openQueue(validationPage);
    const card = cardOf(page, `Photo de ${pose}`);
    await card.getByRole('button', { name: 'Refuser', exact: true }).click();
    await card.getByRole('textbox', { name: 'Motif du refus', exact: true }).fill(reason);
    await card.getByRole('button', { name: 'Confirmer le refus', exact: true }).click();
  },
);

Then(
  /^le site ne propose pas d'accepter la proposition « (.+) », mais de la refuser ou de « (.+) »$/,
  async ({ page, catalogApi }, title: string, manage: string) => {
    const card = cardOf(page, title);
    await expect(card.getByRole('button', { name: 'Refuser', exact: true })).toBeVisible();
    const pose = title.replace(/^Photo de /, '');
    await expect(card.getByRole('link', { name: manage, exact: true })).toHaveAttribute(
      'href',
      `${posePath(catalogApi.poseNamed(pose).id)}#autres-photos`,
    );
    await expect(card.getByRole('button', { name: 'Accepter et publier' })).toHaveCount(0);
    await expect(card.getByRole('button', { name: 'Ajuster avant de publier' })).toHaveCount(0);
  },
);

// --- « Signaler cette photo » ------------------------------------------------------------------------------------

/** The message prepared by « Signaler cette photo »: its address, its subject and its body, from the mailto link. */
const preparedMessages = new WeakMap<Page, URL>();

const reportLink = (page: Page) =>
  page.getByRole('dialog').getByRole('link', { name: 'Signaler cette photo', exact: true });

When('le visiteur signale la photo', async ({ page }) => {
  // The message is prepared by the mail client of the visitor: the link that opens it is read.
  const href = await reportLink(page).getAttribute('href');
  preparedMessages.set(page, new URL(href!));
});

const prepared = (page: Page) => {
  const message = preparedMessages.get(page);
  if (!message) throw new Error('Aucun message préparé');
  return {
    to: message.pathname,
    subject: message.searchParams.get('subject') ?? '',
    body: message.searchParams.get('body') ?? '',
  };
};

Then(
  /^le site prépare un message à (\S+), intitulé « (.+) »$/,
  async ({ page }, address: string, subject: string) => {
    const message = prepared(page);
    expect(message.to).toBe(address);
    expect(message.subject).toBe(subject);
  },
);

Then(
  /^le message préparé désigne la photo par la page de la pose et son rang « ([^»]+) », l'adresse de son fichier, son texte alternatif « ([^»]+) » et son crédit « ([^»]+) »$/,
  async ({ page, photoApi, catalogApi }, rank: string, altText: string, credit: string) => {
    const { body } = prepared(page);
    const photo = photoApi.of('Bird').find((stored) => stored.altText === altText)!;
    const origin = new URL(page.url()).origin;
    expect(body).toContain(`${rank} de la page ${origin}${posePath(catalogApi.poseNamed('Bird').id)}`);
    expect(body).toContain(`${origin}/catalog/photos/${photo.id}/enlarged`);
    expect(body).toContain(altText);
    expect(body).toContain(credit);
  },
);

Then('le message préparé invite à décrire ce qui pose problème', async ({ page }) => {
  expect(prepared(page).body).toMatch(/Ce qui pose problème :\s*$/);
});

When(/^le visiteur consulte l'agrandissement de la photo « ([^»]+) »$/, async ({ page }, altText: string) => {
  await expect(page.getByRole('dialog').getByRole('img', { name: altText, exact: true })).toBeVisible();
});

Then(/^le site invite à « (.+) » et indique « (.+) »$/, async ({ page }, link: string, text: string) => {
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('link', { name: link, exact: true })).toBeVisible();
  await expect(dialog.getByText(text, { exact: true })).toBeVisible();
});
