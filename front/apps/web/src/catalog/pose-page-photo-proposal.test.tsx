import { ok, type PosePage } from '@acrofunjam/core';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aPosePhoto, FakeAuthGateway, FakePosePageGateway, renderSite } from '../test/site-harness';

// Story 11 « Proposer des photos d'une pose » (P22, UX-60): the invitation « Proposer une photo » of the page of a pose.

const throne = (photoCount = 0): PosePage => ({
  id: 'pose-throne',
  name: 'Throne',
  baseDifficulty: 'beginner',
  flyerDifficulty: 'discovery',
  canStartFlow: true,
  canEndFlow: true,
  transitionsFrom: [],
  transitionsTo: [],
  tags: [],
  pendingRevision: false,
  photos: Array.from({ length: photoCount }, (_, i) => aPosePhoto({ id: `photo-${i + 1}` })),
});

const account = (capabilities: string[]) => {
  const gateway = new FakeAuthGateway();
  gateway.account = { email: 'alice@example.org', capabilities } as FakeAuthGateway['account'];
  return gateway;
};

const open = (page: PosePage, gateway = account(['propose'])) =>
  renderSite('/poses/pose-throne', { posePage: new FakePosePageGateway(ok(page)), gateway });

const actions = async () =>
  (await screen.findByRole('link', { name: 'Proposer une modification' })).closest<HTMLElement>(
    '.pose-page__actions',
  )!;

describe('the invitation « Proposer une photo »', () => {
  it('should invite to « Proposer une photo de Throne » after the transition and revision invitations', async () => {
    open(throne(4));

    const links = within(await actions()).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Proposer une transition depuis Throne',
      'Proposer une modification',
      'Proposer une photo de Throne',
    ]);
    expect(links[2]).toHaveAccessibleName('Proposer une photo de Throne');
    expect(links[2]).toHaveAttribute('href', '/poses/pose-throne/proposer-une-photo');
  });

  it('should not invite to propose a photo of a pose with 5 photos', async () => {
    open(throne(5));

    expect(
      within(await actions()).queryByRole('link', { name: /^Proposer une photo/ }),
    ).not.toBeInTheDocument();
  });

  it('should not invite a validator, who adds the photo himself', async () => {
    open(throne(), account(['propose', 'validate-proposals', 'manage-photos']));

    expect(
      within(await actions()).queryByRole('link', { name: /^Proposer une photo/ }),
    ).not.toBeInTheDocument();
  });
});
