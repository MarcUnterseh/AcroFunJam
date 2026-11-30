import { ok, type PosePage } from '@acrofunjam/core';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aPosePhoto, FakePosePageGateway, renderSite } from '../test/site-harness';

// Story 11 (P25, Q330, UX-66): « Signaler cette photo » in the enlargement of the page of a pose, without an account.

const bird: PosePage = {
  id: 'pose-bird',
  name: 'Bird',
  baseDifficulty: 'discovery',
  flyerDifficulty: 'beginner',
  canStartFlow: true,
  canEndFlow: true,
  transitionsFrom: [],
  transitionsTo: [],
  tags: [],
  pendingRevision: false,
  photos: [
    aPosePhoto({ id: 'p1', altText: 'Bird vue de profil', credit: 'Léa Martin' }),
    aPosePhoto({ id: 'p2', altText: 'Bird vue de face', credit: 'Hugo Bernard' }),
  ],
};

describe('« Signaler cette photo »', () => {
  it('should offer « Signaler cette photo » in the enlargement, the address written next to it', async () => {
    renderSite('/poses/pose-bird?photo=2', { posePage: new FakePosePageGateway(ok(bird)) });

    const dialog = await screen.findByRole('dialog', { name: 'Photo 2 sur 2 de Bird' });
    const link = within(dialog).getByRole('link', { name: 'Signaler cette photo' });
    const href = new URL(link.getAttribute('href')!);
    expect(href.protocol).toBe('mailto:');
    expect(href.pathname).toBe('contact@acrofunjam.fr');
    expect(href.searchParams.get('subject')).toBe('Signalement de la photo 2 de Bird');
    const body = href.searchParams.get('body')!;
    expect(body).toContain(`Photo : photo 2 sur 2 de la page ${location.origin}/poses/pose-bird`);
    expect(body).toContain(`Fichier : ${location.origin}${aPosePhoto({ id: 'p2' }).sources.enlarged}`);
    expect(body).toContain('Texte alternatif : Bird vue de face');
    expect(body).toContain('Crédit : Hugo Bernard');
    expect(within(dialog).getByText('Par e-mail à contact@acrofunjam.fr')).toBeInTheDocument();
  });
});
