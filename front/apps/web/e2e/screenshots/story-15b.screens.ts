import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { posePath } from '../pages/pose-page';
import { PhotoApi } from '../support/photo-api';
import { RepertoireApi } from '../support/repertoire-api';
import { signIn, test as base, type SimulatedSite } from './simulated-site';

// Story 15b « Ce que je sais faire » (docs/design/ecrans/15b-ce-que-je-sais-faire.md): the header and its link, the whole
// catalog and the restricted view, an empty restricted view, the search (a section without match, nothing at all, nothing
// known), a failure and the suggestion of a row, the loading, the failures of the readings, an expired session, and the link
// « Tout ce que je sais faire » of the page of a pose. At 320 px and 1280 px wide, light and dark themes, with photos whose
// thumbnails have the real size. Output: screenshots/story-15b/. `shootView` takes only what the window shows.

const alice = 'alice@example.org';

const test = base.extend<{
  photoApi: PhotoApi;
  repertoireApi: RepertoireApi;
  shootView: (screen: string) => Promise<void>;
}>({
  photoApi: async ({ context, site }, use) => {
    const api = new PhotoApi(context, site.identityApi, site.catalogApi);
    await api.start();
    await use(api);
  },
  repertoireApi: async ({ context, site }, use) => {
    const api = new RepertoireApi(context, site.identityApi, site.catalogApi);
    await api.start();
    await use(api);
  },
  shootView: async ({ page }, use, testInfo) => {
    await use((screen) => shootViewport(page, testInfo, screen));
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

/** Bird, Folded Leaf, Star and Throne; Bird and Throne with a photo; three transitions, Ninja Star on Star. */
const seedExamples = ({ catalogApi }: SimulatedSite, photoApi: PhotoApi) => {
  catalogApi.publish({ name: 'Bird', baseDifficulty: 'discovery', flyerDifficulty: 'beginner' });
  catalogApi.publish({ name: 'Folded Leaf', baseDifficulty: 'beginner', flyerDifficulty: 'discovery' });
  catalogApi.publish({ name: 'Star', baseDifficulty: 'intermediate', flyerDifficulty: 'beginner' });
  catalogApi.publish({ name: 'Throne', baseDifficulty: 'discovery', flyerDifficulty: 'discovery' });
  const id = (name: string) => catalogApi.poseNamed(name).id;
  const transition = (from: string, to: string, name: string | null, level: 'beginner' | 'advanced') =>
    catalogApi.publishTransition({
      fromPoseId: id(from),
      toPoseId: id(to),
      name,
      baseDifficulty: level,
      flyerDifficulty: level === 'beginner' ? 'discovery' : level,
      description: null,
    });
  transition('Bird', 'Throne', null, 'beginner');
  transition('Star', 'Star', 'Ninja Star', 'advanced');
  transition('Throne', 'Bird', null, 'beginner');
  photoApi.add('Bird', { altText: 'Bird vue de profil', credit: 'Léa Martin', width: 1600, height: 1200 });
  photoApi.add('Throne', {
    altText: 'Throne vue de profil',
    credit: 'Léa Martin',
    width: 1200,
    height: 1600,
  });
};

/** Alice knows Bird in flyer, Throne in base and in flyer, Ninja Star in base (the example of the screen). */
const knowExamples = ({ catalogApi }: SimulatedSite, repertoireApi: RepertoireApi) => {
  repertoireApi.declare(alice, 'pose', catalogApi.poseNamed('Bird').id, ['flyer']);
  repertoireApi.declare(alice, 'pose', catalogApi.poseNamed('Throne').id, ['base', 'flyer']);
  const ninjaStar = catalogApi.transitions.find((transition) => transition.name === 'Ninja Star')!;
  repertoireApi.declare(alice, 'transition', ninjaStar.id, ['base']);
};

const box = (scope: Page | Locator, name: string) => scope.getByRole('checkbox', { name, exact: true });

/** Every image of the page loaded (the thumbnails are lazy: they are asked for at once here). */
const imagesLoaded = async (page: Page) => {
  await page.evaluate(() => {
    for (const image of document.images) image.loading = 'eager';
  });
  await expect
    .poll(() =>
      page.evaluate(() => [...document.images].every((image) => image.complete && image.naturalWidth > 0)),
    )
    .toBe(true);
};

/** Opens the page « Ce que je sais faire » (with a view or a search in its address), once its body is shown. */
const openMyRepertoire = async (page: Page, query = '', shown?: Locator) => {
  await page.goto(`/je-sais-faire${query}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Ce que je sais faire' })).toBeVisible();
  await expect(
    shown ?? page.getByRole('searchbox', { name: 'Rechercher une pose ou une transition' }),
  ).toBeVisible();
  await imagesLoaded(page);
};

/** Clicks a box, and waits until the declaration is answered (or fails). */
const toggle = async (page: Page, target: Locator) => {
  const settled = page.waitForEvent('requestfinished', (request) =>
    request.url().includes('/practice-roles/'),
  );
  const failed = page.waitForEvent('requestfailed', (request) => request.url().includes('/practice-roles/'));
  await target.click();
  await Promise.race([settled, failed]);
};

test.describe('the header', () => {
  test('a user, then a validator on the page', async ({ page, site, photoApi, repertoireApi, shootView }) => {
    seedExamples(site, photoApi);
    knowExamples(site, repertoireApi);
    await signIn(page, site, alice);
    await shootView('header-user');
    await page
      .getByRole('navigation', { name: 'Compte' })
      .getByRole('button', { name: 'Se déconnecter' })
      .click();
    await signIn(page, site, 'bruno@example.org', 'validator');
    await openMyRepertoire(page);
    await shootView('header-validator-current-page');
  });
});

test.describe('the page « Ce que je sais faire »', () => {
  test('the whole catalog', async ({ page, site, photoApi, repertoireApi, shoot, shootView }) => {
    seedExamples(site, photoApi);
    knowExamples(site, repertoireApi);
    await signIn(page, site, alice);
    await openMyRepertoire(page);
    await shoot('whole-catalog');
    await shootView('whole-catalog-view');
  });

  test('the restricted view, Bird just unchecked', async ({ page, site, photoApi, repertoireApi, shoot }) => {
    seedExamples(site, photoApi);
    knowExamples(site, repertoireApi);
    await signIn(page, site, alice);
    await openMyRepertoire(page, '?vue=je-sais-faire');
    await toggle(page, box(page, 'Je sais faire Bird en flyer'));
    await shoot('known-only');
  });

  test('the restricted view of an empty repertoire', async ({
    page,
    site,
    photoApi,
    repertoireApi: _api,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    await signIn(page, site, alice);
    await openMyRepertoire(page, '?vue=je-sais-faire');
    await expect(page.getByRole('button', { name: 'Voir tout le catalogue' })).toBeVisible();
    await shoot('known-only-empty');
  });

  test('the search « NINJA »: the poses without match', async ({
    page,
    site,
    photoApi,
    repertoireApi,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    knowExamples(site, repertoireApi);
    await signIn(page, site, alice);
    await openMyRepertoire(page, '?recherche=NINJA');
    await shoot('search-section-without-match');
  });

  test('the search « Hand to Hand »: nothing matches', async ({
    page,
    site,
    photoApi,
    repertoireApi,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    knowExamples(site, repertoireApi);
    await signIn(page, site, alice);
    await openMyRepertoire(page, '?recherche=Hand+to+Hand');
    await shoot('search-without-match');
  });

  test('the search « bird » in the restricted view: nothing known matches', async ({
    page,
    site,
    photoApi,
    repertoireApi,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    repertoireApi.declare(alice, 'pose', site.catalogApi.poseNamed('Star').id, ['base']);
    await signIn(page, site, alice);
    await openMyRepertoire(page, '?vue=je-sais-faire&recherche=bird');
    await shoot('search-nothing-known');
  });

  test('Bird in base: AcroFunJam unreachable', async ({ page, site, photoApi, repertoireApi, shootView }) => {
    seedExamples(site, photoApi);
    knowExamples(site, repertoireApi);
    await signIn(page, site, alice);
    await openMyRepertoire(page);
    site.catalogApi.setUnreachable(true);
    await toggle(page, box(page, 'Je sais faire Bird en base'));
    await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
    await page.getByRole('region', { name: 'Poses' }).scrollIntoViewIfNeeded();
    await shootView('check-failed-view');
  });

  test('Throne → Bird in base: the suggestion of its poses', async ({
    page,
    site,
    photoApi,
    repertoireApi: _api,
    shootView,
  }) => {
    seedExamples(site, photoApi);
    await signIn(page, site, alice);
    await openMyRepertoire(page);
    await toggle(page, box(page, 'Je sais faire la transition de Throne vers Bird en base'));
    const suggestion = page.locator('.mastery-suggestion');
    await expect(suggestion).toBeVisible();
    await suggestion.evaluate((element) => element.scrollIntoView({ block: 'center' }));
    await shootView('suggestion-view');
  });

  test('the loading, told after a second', async ({ page, site, photoApi, repertoireApi: _api, shoot }) => {
    seedExamples(site, photoApi);
    await signIn(page, site, alice);
    // The repertoire is never answered: the silhouette stays.
    await page.route('**/repertoire', (route) =>
      route.request().resourceType() === 'document' ? route.fallback() : undefined,
    );
    await page.goto('/je-sais-faire');
    await expect(
      page.getByRole('status').filter({ hasText: 'Chargement de ce que tu sais faire' }),
    ).toBeVisible();
    await shoot('loading');
  });

  test('the catalog cannot be loaded', async ({ page, site, photoApi, repertoireApi: _api, shoot }) => {
    seedExamples(site, photoApi);
    await signIn(page, site, alice);
    site.catalogApi.setUnreachable(true);
    await openMyRepertoire(page, '', page.getByRole('button', { name: 'Réessayer' }));
    await shoot('catalog-failed');
  });

  test('the repertoire cannot be loaded', async ({ page, site, photoApi, repertoireApi, shoot }) => {
    seedExamples(site, photoApi);
    repertoireApi.makeUnloadable(alice);
    await signIn(page, site, alice);
    await openMyRepertoire(page, '', page.getByRole('button', { name: 'Réessayer' }));
    await shoot('repertoire-failed');
  });

  test('the session expired when checking Bird in base', async ({
    page,
    site,
    photoApi,
    repertoireApi: _api,
    shoot,
  }) => {
    seedExamples(site, photoApi);
    await signIn(page, site, alice);
    await openMyRepertoire(page);
    site.identityApi.expireSessionsOf(alice);
    await toggle(page, box(page, 'Je sais faire Bird en base'));
    await expect(page.getByRole('main').getByRole('link', { name: 'Se connecter' })).toBeVisible();
    await shoot('session-expired');
  });
});

test.describe('the page of a pose', () => {
  test('Bird: « Tout ce que je sais faire » in the block', async ({
    page,
    site,
    photoApi,
    repertoireApi,
    shootView,
  }) => {
    seedExamples(site, photoApi);
    knowExamples(site, repertoireApi);
    await signIn(page, site, alice);
    await page.goto(posePath(site.catalogApi.poseNamed('Bird').id));
    const link = page.getByRole('link', { name: 'Tout ce que je sais faire' });
    await expect(link).toBeVisible();
    await link.evaluate((element) => element.scrollIntoView({ block: 'center' }));
    await shootView('pose-block-link-view');
  });
});
