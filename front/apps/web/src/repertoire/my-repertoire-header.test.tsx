import { ok, type Capability } from '@acrofunjam/core';
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FakeAuthGateway, renderSite } from '../test/site-harness';

// Story 15b, R1 (D1, UX-86 to UX-88, en-tete.md « Lien « Ce que je sais faire » »).

const signedIn = (capabilities: Capability[]) => {
  const gateway = new FakeAuthGateway();
  gateway.account = { email: 'bruno@example.org', capabilities };
  return gateway;
};

const accountArea = () => screen.getByRole('navigation', { name: 'Compte' });

describe('The link « Ce que je sais faire » of the header', () => {
  it.each([
    ['a user', ['propose', 'keep-repertoire']],
    ['a validator', ['propose', 'validate-proposals', 'keep-repertoire']],
  ] as const)('should be offered to %s, before the address', async (_who, capabilities) => {
    renderSite('/', { gateway: signedIn([...capabilities]) });

    const link = await within(accountArea()).findByRole('link', { name: 'Ce que je sais faire' });
    expect(link).toHaveAttribute('href', '/je-sais-faire');
    expect(link.compareDocumentPosition(screen.getByText('bruno@example.org'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('should show « Je sais faire » on narrow screens, hidden from assistive technologies', async () => {
    renderSite('/', { gateway: signedIn(['propose', 'keep-repertoire']) });

    const link = await within(accountArea()).findByRole('link', { name: 'Ce que je sais faire' });
    expect(within(link).getByText('Je sais faire')).toHaveAttribute('aria-hidden', 'true');
    expect(within(link).getByText('Ce que je sais faire')).toHaveClass('header-link__long');
  });

  it('should not be offered to a visitor', async () => {
    renderSite('/', { catalog: { listPublishedPoses: async () => ok([]) } });

    await within(accountArea()).findByRole('link', { name: 'Se connecter' });
    expect(within(accountArea()).queryByRole('link', { name: 'Ce que je sais faire' })).toBeNull();
  });

  it('should not be offered while the session is being checked', () => {
    renderSite('/', { gateway: signedIn(['propose', 'keep-repertoire']) });

    expect(within(accountArea()).queryByRole('link', { name: 'Ce que je sais faire' })).toBeNull();
  });

  it('should mark the current page', async () => {
    renderSite('/je-sais-faire', { gateway: signedIn(['propose', 'keep-repertoire']) });

    await waitFor(() =>
      expect(within(accountArea()).getByRole('link', { name: 'Ce que je sais faire' })).toHaveAttribute(
        'aria-current',
        'page',
      ),
    );
  });
});
