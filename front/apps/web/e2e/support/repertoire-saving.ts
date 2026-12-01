import type { Page, Request } from '@playwright/test';

// Stories 15 and 15b: the boxes « Je sais faire » are recorded as soon as they are checked; a step waits for it.

const isRepertoireChange = (request: Request) => /\/repertoire\/(poses|transitions)\//.test(request.url());

/**
 * Runs an action, then waits until the `count` declarations or withdrawals it sends are settled (answered or failed):
 * one per box checked, one per pose checked by « Cocher aussi … ».
 */
export const saving = async (page: Page, action: () => Promise<void>, count = 1) => {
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
