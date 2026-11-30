import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Page, type TestInfo } from '@playwright/test';
import { AddPhotoForm } from '../pages/add-photo-form';
import { posePath } from '../pages/pose-page';
import { PhotoApi } from '../support/photo-api';
import { fileNamed } from '../support/photo-files';
import { PhotoProposalApi } from '../support/photo-proposal-api';
import { signIn, test as base, type SimulatedSite } from './simulated-site';

// Story 11 « Proposer des photos d'une pose » (docs/design/ecrans/11-proposer-une-photo.md, maquette
// docs/design/maquettes/11-proposer-une-photo.html): the invitation on the page of a pose, the page « Proposer une photo
// de Throne » (nominal, charter open, blocks on arrival, limits at the sending, confirmation), the cards « Photo de … »
// of « Mes propositions » (statuses, withdrawal) and of the validation queue (room left, 5 photos, decisions, enlargement),
// and « Signaler cette photo » in the enlargement of a pose; at 320 px and 1280 px wide, light and dark themes.
// Output: screenshots/story-11/.

const alice = 'alice@example.org';
const bruno = 'bruno@example.org';

/** The simulated photos and photo proposals, started after the rest of the site so that their routes come first. */
const test = base.extend<{
  photoApi: PhotoApi;
  photoProposalApi: PhotoProposalApi;
  shootView: (screen: string) => Promise<void>;
}>({
  // The enlargements: only what the window shows, the dialog covering it (fullPage would stretch the page behind).
  shootView: async ({ page }, use, testInfo) => {
    await use((screen) => shootViewport(page, testInfo, screen));
  },
  photoApi: async ({ context, site }, use) => {
    const api = new PhotoApi(context, site.identityApi, site.catalogApi);
    await api.start();
    await use(api);
  },
  photoProposalApi: async ({ context, site, photoApi }, use) => {
    const api = new PhotoProposalApi(
      context,
      site.identityApi,
      site.catalogApi,
      site.contributionApi,
      photoApi,
    );
    site.validationApi.photoProposalItems = (requester) => api.queueItems(requester);
    site.myProposalsApi.photoProposalItems = (requester) => api.myItems(requester);
    await api.start();
    await use(api);
  },
});

const screenshotsRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../screenshots');

const shootViewport = async (page: Page, testInfo: TestInfo, screen: string) => {
  const story = path.basename(testInfo.file).replace(/\.screens\.ts$/, '');
  await page.screenshot({
    path: path.join(screenshotsRoot, story, `${screen}-${testInfo.project.name}.png`),
    fullPage: false,
    caret: 'hide',
    animations: 'disabled',
  });
};

/** Bird with 3 photos, Throne and Reverse Bird without any, Folded Leaf. */
const seedExamples = ({ catalogApi }: SimulatedSite, photoApi: PhotoApi) => {
  catalogApi.publish({ name: 'Bird', baseDifficulty: 'beginner', flyerDifficulty: 'beginner' });
  catalogApi.publish({ name: 'Folded Leaf', baseDifficulty: 'beginner', flyerDifficulty: 'discovery' });
  catalogApi.publish({ name: 'Reverse Bird', baseDifficulty: 'intermediate', flyerDifficulty: 'beginner' });
  catalogApi.publish({ name: 'Throne', baseDifficulty: 'beginner', flyerDifficulty: 'discovery' });
  photoApi.add('Bird', { altText: 'Bird vue de profil', credit: 'Léa Martin', width: 1600, height: 1200 });
  photoApi.add('Bird', { altText: 'Bird vue de dessous', credit: 'Hugo Bernard', width: 1200, height: 1600 });
  photoApi.add('Bird', { altText: 'Bird, les prises', credit: 'Lulu Acro', width: 1600, height: 1200 });
};

/** Every image of the page decoded, so that none is caught blank. */
const imagesLoaded = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => [...document.images].every((image) => image.complete && image.naturalWidth > 0)),
    )
    .toBe(true);

const openPose = async (page: Page, site: SimulatedSite, name: string) => {
  await page.goto(posePath(site.catalogApi.poseNamed(name).id));
  await expect(page.locator('.pose-page--loaded')).toBeVisible();
  await imagesLoaded(page);
};

const openProposePage = async (page: Page, site: SimulatedSite, pose: string) => {
  await page.goto(`${posePath(site.catalogApi.poseNamed(pose).id)}/proposer-une-photo`);
  await expect(page.getByRole('heading', { level: 1, name: `Proposer une photo de ${pose}` })).toBeVisible();
  await expect(page.locator('form.photo-form').or(page.locator('.stop-panel'))).toBeVisible();
};

const fillForm = async (page: Page, form: AddPhotoForm) => {
  await form.choose(await fileNamed(page, 'une photo JPEG de 2 Mo de 1600×1200'));
  await form.fill({ altText: 'Throne vu de profil', credit: 'Léa Martin', rights: true });
};

test.describe('the invitation on the page of a pose', () => {
  test('Throne, for Alice: « Proposer une photo » after the other proposals', async ({
    page,
    site,
    photoApi,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    await signIn(page, site, alice);
    await openPose(page, site, 'Throne');
    await shoot('pose-invitation');
  });
});

test.describe('the page « Proposer une photo de Throne »', () => {
  test('on arrival, the charter folded', async ({ page, site, photoApi, photoProposalApi, shoot }) => {
    void photoProposalApi;
    seedExamples(site, photoApi);
    await signIn(page, site, alice);
    await openProposePage(page, site, 'Throne');
    await shoot('propose-arrival');
  });

  test('the charter open, the photo chosen, the box ticked', async ({
    page,
    site,
    photoApi,
    photoProposalApi,
    shoot,
  }) => {
    void photoProposalApi;
    seedExamples(site, photoApi);
    await signIn(page, site, alice);
    await openProposePage(page, site, 'Throne');
    await page.getByText("Ce qu'un validateur vérifie", { exact: true }).click();
    await fillForm(page, new AddPhotoForm(page));
    await shoot('propose-filled');
  });

  test('10 photos pending: the block instead of the form', async ({
    page,
    site,
    photoApi,
    photoProposalApi,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    for (let i = 1; i <= 10; i++)
      photoProposalApi.addPending(
        'Bird',
        { altText: `Bird ${i}`, credit: 'Léa Martin', width: 1600, height: 1200 },
        alice,
      );
    await signIn(page, site, alice);
    await openProposePage(page, site, 'Throne');
    await shoot('propose-pending-limit');
  });

  test('a pose with 5 photos: the block instead of the form', async ({
    page,
    site,
    photoApi,
    photoProposalApi,
    shoot,
  }) => {
    void photoProposalApi;
    seedExamples(site, photoApi);
    photoApi.add('Bird', { altText: 'Bird, la sortie', credit: 'Léa Martin', width: 1600, height: 1200 });
    photoApi.add('Bird', { altText: 'Bird vu de dos', credit: 'Hugo Bernard', width: 1600, height: 1200 });
    await signIn(page, site, alice);
    await openProposePage(page, site, 'Bird');
    await shoot('propose-pose-full');
  });

  test('the ceiling of sendings at the sending: an information, the input kept', async ({
    page,
    site,
    photoApi,
    photoProposalApi,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    photoProposalApi.setSendings(alice, 20);
    await signIn(page, site, alice);
    await openProposePage(page, site, 'Throne');
    const form = new AddPhotoForm(page);
    await fillForm(page, form);
    await form.submit();
    await expect(page.getByRole('alert')).toBeVisible();
    await shoot('propose-sending-ceiling');
  });

  test('Throne reached 5 photos during the input: « Proposer la photo » removed', async ({
    page,
    site,
    photoApi,
    photoProposalApi,
    shoot,
  }) => {
    void photoProposalApi;
    seedExamples(site, photoApi);
    await signIn(page, site, alice);
    await openProposePage(page, site, 'Throne');
    for (let i = 1; i <= 5; i++)
      photoApi.add('Throne', { altText: `Throne ${i}`, credit: 'Léa Martin', width: 1600, height: 1200 });
    const form = new AddPhotoForm(page);
    await fillForm(page, form);
    await form.submit();
    await expect(page.getByRole('alert')).toBeVisible();
    await shoot('propose-pose-full-during-input');
  });

  test('the confirmation', async ({ page, site, photoApi, photoProposalApi, shoot }) => {
    void photoProposalApi;
    seedExamples(site, photoApi);
    await signIn(page, site, alice);
    await openProposePage(page, site, 'Throne');
    const form = new AddPhotoForm(page);
    await fillForm(page, form);
    await form.submit();
    await expect(page.getByRole('heading', { name: 'Merci, ta photo de Throne est envoyée.' })).toBeVisible();
    await shoot('propose-sent');
  });
});

/** Alice's photos: pending, accepted with adjustments, rejected, accepted then removed from the pose. */
const seedMyPhotos = (photoApi: PhotoApi, photoProposalApi: PhotoProposalApi) => {
  const photo = { credit: 'Lea Martin', width: 1600, height: 1200 };
  const removed = photoProposalApi.addPending('Bird', { ...photo, altText: 'Bird vue de face' }, alice);
  photoProposalApi.acceptElsewhere(removed);
  photoApi.removeElsewhere('Bird', 'Bird vue de face');
  const rejected = photoProposalApi.addPending('Folded Leaf', { ...photo, altText: 'Folded Leaf' }, alice);
  photoProposalApi.rejectElsewhere(
    rejected,
    'Cette photo montre High Bird, pas Folded Leaf : propose-la sur la page de High Bird.',
  );
  const adjusted = photoProposalApi.addPending(
    'Reverse Bird',
    { ...photo, altText: 'Photo de Reverse Bird' },
    alice,
  );
  photoProposalApi.acceptElsewhere(adjusted, {
    altText: null,
    credit: 'Léa Martin',
    message: 'Accent ajouté au crédit.',
  });
  // A tall portrait: the preview stops at the cap of « Mes propositions » (240 px).
  photoProposalApi.addPending(
    'Throne',
    { credit: 'Léa Martin', altText: 'Throne vu de profil', width: 1200, height: 2000 },
    alice,
  );
};

test.describe('« Mes propositions »', () => {
  test('the photos: pending, accepted with adjustments, rejected, removed from the pose', async ({
    page,
    site,
    photoApi,
    photoProposalApi,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    seedMyPhotos(photoApi, photoProposalApi);
    await signIn(page, site, alice);
    await page.goto('/mes-propositions');
    await expect(page.getByRole('article', { name: 'Photo de Throne' })).toBeVisible();
    await imagesLoaded(page);
    await shoot('my-proposals-photos');
  });

  test('the withdrawal: its confirmation, then its report', async ({
    page,
    site,
    photoApi,
    photoProposalApi,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    photoProposalApi.addPending(
      'Throne',
      { altText: 'Throne vu de profil', credit: 'Léa Martin', width: 1600, height: 1200 },
      alice,
    );
    await signIn(page, site, alice);
    await page.goto('/mes-propositions');
    const card = page.getByRole('article', { name: 'Photo de Throne' });
    await card.getByRole('button', { name: 'Retirer ma proposition de photo de Throne' }).click();
    await imagesLoaded(page);
    await shoot('my-proposals-withdraw-confirm');
    await card
      .getByRole('group')
      .getByRole('button', { name: 'Retirer ma proposition', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Ta proposition de photo de Throne est retirée.' }),
    ).toBeVisible();
    await shoot('my-proposals-withdrawn');
  });
});

test.describe('the validation queue', () => {
  test('the photos: Bird with 3 photos, Reverse Bird without any', async ({
    page,
    site,
    photoApi,
    photoProposalApi,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    // A tall portrait: the preview stops at the cap of the queue (320 px).
    photoProposalApi.addPending(
      'Bird',
      { altText: 'Bird vue de face', credit: 'Léa Martin', width: 1200, height: 2000 },
      alice,
    );
    photoProposalApi.addPending(
      'Reverse Bird',
      { altText: null, credit: 'Hugo Bernard', width: 1600, height: 1200 },
      alice,
    );
    await signIn(page, site, bruno, 'validator');
    await page.goto('/propositions-a-valider');
    await expect(page.getByRole('article', { name: 'Photo de Bird' })).toBeVisible();
    await imagesLoaded(page);
    await shoot('queue-photos');
  });

  test('a pose with 5 photos: manage its photos or reject', async ({
    page,
    site,
    photoApi,
    photoProposalApi,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    photoApi.add('Bird', { altText: 'Bird, la sortie', credit: 'Léa Martin', width: 1600, height: 1200 });
    photoApi.add('Bird', { altText: 'Bird vu de dos', credit: 'Hugo Bernard', width: 1600, height: 1200 });
    photoProposalApi.addPending(
      'Bird',
      { altText: null, credit: 'Hugo Bernard', width: 1200, height: 1600 },
      alice,
    );
    await signIn(page, site, bruno, 'validator');
    await page.goto('/propositions-a-valider');
    await expect(page.getByRole('link', { name: 'Gérer les photos de Bird' })).toBeVisible();
    await imagesLoaded(page);
    await shoot('queue-photo-pose-full');
  });

  test('adjusting, rejecting, the reports and the enlargement', async ({
    page,
    site,
    photoApi,
    photoProposalApi,
    shoot,
    shootView,
  }) => {
    seedExamples(site, photoApi);
    photoProposalApi.addPending(
      'Folded Leaf',
      { altText: 'Photo de Folded Leaf', credit: 'Lea Martin', width: 1600, height: 1200 },
      alice,
    );
    photoProposalApi.addPending(
      'Bird',
      { altText: 'Bird vue de face', credit: 'Léa Martin', width: 1200, height: 1600 },
      alice,
    );
    await signIn(page, site, bruno, 'validator');
    await page.goto('/propositions-a-valider');
    const folded = page.getByRole('article', { name: 'Photo de Folded Leaf' });
    await folded.getByRole('button', { name: 'Ajuster avant de publier' }).click();
    await folded.getByRole('textbox', { name: 'Texte alternatif (facultatif)' }).fill('');
    await folded.getByRole('textbox', { name: 'Crédit' }).fill('Léa Martin');
    await imagesLoaded(page);
    await shoot('queue-photo-adjusting');
    await folded.getByRole('button', { name: 'Vérifier les ajustements' }).click();
    await shoot('queue-photo-summary');
    const bird = page.getByRole('article', { name: 'Photo de Bird' });
    await bird.getByRole('button', { name: 'Refuser', exact: true }).click();
    await shoot('queue-photo-rejecting');
    await bird.getByRole('button', { name: /^Agrandir la photo proposée/ }).click();
    await expect(page.getByRole('dialog', { name: 'Photo proposée de Bird' })).toBeVisible();
    await imagesLoaded(page);
    await shootView('queue-photo-enlargement');
    await page.getByRole('dialog').getByRole('button', { name: 'Fermer' }).click();
    await bird.getByRole('textbox', { name: 'Motif du refus' }).fill('Une seule personne est visible.');
    await bird.getByRole('button', { name: 'Confirmer le refus' }).click();
    await folded.getByRole('button', { name: 'Publier avec ces ajustements' }).click();
    await expect(page.getByRole('heading', { name: 'La photo de Folded Leaf est publiée.' })).toBeVisible();
    await shoot('queue-photo-reports');
  });
});

test.describe('« Signaler cette photo »', () => {
  test('the enlargement of a photo of Bird', async ({ page, site, photoApi, shootView }) => {
    seedExamples(site, photoApi);
    await openPose(page, site, 'Bird');
    await page.getByRole('button', { name: 'Agrandir la photo : Bird vue de dessous', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Signaler cette photo' })).toBeVisible();
    await imagesLoaded(page);
    await shootView('enlargement-report');
  });
});
