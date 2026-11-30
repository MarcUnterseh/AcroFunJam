import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { posePath } from '../pages/pose-page';
import { RepertoireApi } from '../support/repertoire-api';
import { signIn, test as base, type SimulatedSite } from './simulated-site';

// Story 15 « Déclarer ce que je maîtrise » (à l'écran : « Je sais faire », docs/design/ecrans/15-je-sais-faire.md): the
// page of a pose with nothing checked, then checked; the suggestion of the poses; a failure; a repertoire that cannot
// be read, or is loading; an expired session; a visitor; a washing machine shown twice; the markers of the catalog. At 320 px and
// 1280 px wide, light and dark themes. Output: screenshots/story-15/. `shootView` takes only what the window shows
// (the close-ups).

const alice = 'alice@example.org';

/** The simulated repertoire, started after the rest of the site. */
const test = base.extend<{ repertoireApi: RepertoireApi; shootView: (screen: string) => Promise<void> }>({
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

/** Bird, Star and Throne; Throne → Bird without a name, Ninja Star on Star (a washing machine). */
const seedExamples = ({ catalogApi }: SimulatedSite) => {
  catalogApi.publish({ name: 'Bird', baseDifficulty: 'discovery', flyerDifficulty: 'beginner' });
  catalogApi.publish({ name: 'Star', baseDifficulty: 'advanced', flyerDifficulty: 'advanced' });
  catalogApi.publish({ name: 'Throne', baseDifficulty: 'discovery', flyerDifficulty: 'discovery' });
  const id = (name: string) => catalogApi.poseNamed(name).id;
  catalogApi.publishTransition({
    fromPoseId: id('Throne'),
    toPoseId: id('Bird'),
    name: null,
    baseDifficulty: 'beginner',
    flyerDifficulty: 'beginner',
    description: null,
  });
  catalogApi.publishTransition({
    fromPoseId: id('Star'),
    toPoseId: id('Star'),
    name: 'Ninja Star',
    baseDifficulty: 'advanced',
    flyerDifficulty: 'advanced',
    description: null,
  });
};

const transitionOf = (catalogApi: SimulatedSite['catalogApi'], name: string | null) =>
  catalogApi.transitions.find((transition) => transition.name === name)!;

const box = (scope: Page | Locator, name: string) => scope.getByRole('checkbox', { name, exact: true });

/** Opens the page of the pose, once its boxes (or what stands in their place) are shown. */
const openPose = async (page: Page, site: SimulatedSite, pose: string, shown: (page: Page) => Locator) => {
  await page.goto(posePath(site.catalogApi.poseNamed(pose).id));
  await expect(page.locator('.pose-page--loaded')).toBeVisible();
  await expect(shown(page)).toBeVisible();
};

const poseBlock = (pose: string) => (page: Page) => box(page, `Je sais faire ${pose} en base`);

const scrollTo = (locator: Locator) =>
  locator.evaluate((element) => element.scrollIntoView({ block: 'start' }));

/** Clicks a box, and waits until the declaration or the withdrawal is answered (or fails). */
const toggle = async (page: Page, target: Locator) => {
  const settled = page.waitForEvent('requestfinished', (request) =>
    request.url().includes('/practice-roles/'),
  );
  const failed = page.waitForEvent('requestfailed', (request) => request.url().includes('/practice-roles/'));
  await target.click();
  await Promise.race([settled, failed]);
};

test.describe('the page of a pose, for a signed-in person', () => {
  test('Bird, nothing checked', async ({ page, site, repertoireApi: _api, shoot, shootView }) => {
    seedExamples(site);
    await signIn(page, site, alice);
    await openPose(page, site, 'Bird', poseBlock('Bird'));
    await shoot('pose-unchecked');
    await shootView('pose-unchecked-view');
  });

  test('Bird checked in base, Throne → Bird checked in flyer', async ({
    page,
    site,
    repertoireApi,
    shoot,
    shootView,
  }) => {
    seedExamples(site);
    repertoireApi.declare(alice, 'pose', site.catalogApi.poseNamed('Bird').id, ['base']);
    repertoireApi.declare(alice, 'transition', transitionOf(site.catalogApi, null).id, ['flyer']);
    await signIn(page, site, alice);
    await openPose(page, site, 'Bird', poseBlock('Bird'));
    await expect(box(page, 'Je sais faire Bird en base')).toBeChecked();
    await shoot('pose-checked');
    await shootView('pose-checked-view');
    await scrollTo(page.getByRole('region', { name: 'Transitions vers Bird' }));
    await shootView('pose-checked-transition-view');
  });

  test('Star: Ninja Star checked in both sections', async ({ page, site, repertoireApi, shoot }) => {
    seedExamples(site);
    repertoireApi.declare(alice, 'transition', transitionOf(site.catalogApi, 'Ninja Star').id, ['base']);
    await signIn(page, site, alice);
    await openPose(page, site, 'Star', poseBlock('Star'));
    await shoot('washing-machine');
  });

  test('Throne: the suggestion of the poses after checking Throne → Bird in base', async ({
    page,
    site,
    repertoireApi: _api,
    shoot,
    shootView,
  }) => {
    seedExamples(site);
    await signIn(page, site, alice);
    await openPose(page, site, 'Throne', poseBlock('Throne'));
    const transitionBase = box(page, 'Je sais faire la transition de Throne vers Bird en base');
    await toggle(page, transitionBase);
    const suggestion = page.locator('.mastery-suggestion');
    await expect(suggestion).toBeVisible();
    await shoot('suggestion');
    await scrollTo(page.getByRole('region', { name: 'Transitions depuis Throne' }));
    await shootView('suggestion-view');
  });

  test('Throne already checked in base: the suggestion names Bird only', async ({
    page,
    site,
    repertoireApi,
    shootView,
  }) => {
    seedExamples(site);
    repertoireApi.declare(alice, 'pose', site.catalogApi.poseNamed('Throne').id, ['base']);
    await signIn(page, site, alice);
    await openPose(page, site, 'Throne', poseBlock('Throne'));
    await toggle(page, box(page, 'Je sais faire la transition de Throne vers Bird en base'));
    await expect(page.getByRole('button', { name: 'Cocher aussi Bird en base' })).toBeVisible();
    await scrollTo(page.getByRole('region', { name: 'Transitions depuis Throne' }));
    await shootView('suggestion-one-pose-view');
  });

  test('Bird: AcroFunJam unreachable when checking « en base »', async ({
    page,
    site,
    repertoireApi: _api,
    shoot,
    shootView,
  }) => {
    seedExamples(site);
    await signIn(page, site, alice);
    await openPose(page, site, 'Bird', poseBlock('Bird'));
    site.catalogApi.setUnreachable(true);
    await toggle(page, box(page, 'Je sais faire Bird en base'));
    await expect(page.locator('.mastery-alert')).toBeVisible();
    await shoot('failure');
    await shootView('failure-view');
  });

  test('Bird: AcroFunJam unreachable when unchecking Throne → Bird in flyer', async ({
    page,
    site,
    repertoireApi,
    shootView,
  }) => {
    seedExamples(site);
    repertoireApi.declare(alice, 'transition', transitionOf(site.catalogApi, null).id, ['flyer']);
    await signIn(page, site, alice);
    await openPose(page, site, 'Bird', poseBlock('Bird'));
    site.catalogApi.setUnreachable(true);
    await toggle(page, box(page, 'Je sais faire la transition de Throne vers Bird en flyer'));
    const alert = page.getByRole('region', { name: 'Transitions vers Bird' }).locator('.mastery-alert');
    await expect(alert).toBeVisible();
    await scrollTo(page.getByRole('region', { name: 'Transitions vers Bird' }));
    await shootView('failure-transition-view');
  });

  test('Bird: the repertoire cannot be read', async ({ page, site, repertoireApi, shoot, shootView }) => {
    seedExamples(site);
    repertoireApi.makeUnloadable(alice);
    await signIn(page, site, alice);
    await openPose(page, site, 'Bird', (shown) => shown.locator('.mastery-unavailable'));
    await shoot('unavailable');
    await shootView('unavailable-view');
  });

  test('Bird: the repertoire is loading (the silhouette of the frame)', async ({
    page,
    site,
    repertoireApi: _api,
    shoot,
    shootView,
  }) => {
    seedExamples(site);
    await signIn(page, site, alice);
    // Never answered: the page stays on the silhouette (décision B).
    await page.route('**/repertoire', () => new Promise<void>(() => {}));
    await openPose(page, site, 'Bird', (shown) => shown.locator('.mastery-panel--loading'));
    await shoot('loading');
    await shootView('loading-view');
  });

  test('Bird: the session expired when checking « en base »', async ({
    page,
    site,
    repertoireApi: _api,
    shoot,
    shootView,
  }) => {
    seedExamples(site);
    await signIn(page, site, alice);
    await openPose(page, site, 'Bird', poseBlock('Bird'));
    site.identityApi.expireSessionsOf(alice);
    await toggle(page, box(page, 'Je sais faire Bird en base'));
    await expect(page.getByRole('region', { name: 'Session expirée' })).toBeVisible();
    await expect(page.locator('.mastery-invitation')).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await shoot('session-expired');
    await shootView('session-expired-view');
  });
});

test.describe('the page of a pose, for a visitor', () => {
  test('Throne: one invitation to sign in, no box', async ({
    page,
    site,
    repertoireApi: _api,
    shoot,
    shootView,
  }) => {
    seedExamples(site);
    await openPose(page, site, 'Throne', (shown) => shown.locator('.mastery-invitation'));
    await shoot('visitor');
    await shootView('visitor-view');
  });
});

test.describe('the catalog', () => {
  test('the markers « Tu sais la faire… »', async ({ page, site, repertoireApi, shoot }) => {
    seedExamples(site);
    const id = (name: string) => site.catalogApi.poseNamed(name).id;
    repertoireApi.declare(alice, 'pose', id('Bird'), ['base', 'flyer']);
    repertoireApi.declare(alice, 'pose', id('Throne'), ['base']);
    repertoireApi.declare(alice, 'pose', id('Star'), ['flyer']);
    await signIn(page, site, alice);
    await page.goto('/');
    await expect(page.getByText('Tu sais la faire en base et en flyer')).toBeVisible();
    await shoot('catalog-markers');
  });
});
