import { fail, ok } from '@acrofunjam/core';
import { describe, expect, it } from 'vitest';
import { createApiClient } from '../client';
import { createCatalogGateway } from './catalog-gateway';

const apiAnswering = (status: number, body?: unknown) =>
  createApiClient({
    baseUrl: 'http://api.test',
    fetch: async () =>
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
  });

const throne = {
  id: 'p-1',
  name: 'Throne',
  baseDifficulty: 'beginner',
  flyerDifficulty: 'discovery',
  canStartFlow: true,
  canEndFlow: false,
  tags: [{ id: 'tag-lunaire', name: 'lunaire' }],
  thumbnail: null,
};

const unexpectedResponse = fail({
  code: 'catalog.unexpected-response',
  message: 'Le catalogue a renvoyé une réponse inattendue.',
});

describe('createCatalogGateway', () => {
  it('should map the API response to pose summaries, flow boundaries included, when the catalog answers', async () => {
    const gateway = createCatalogGateway(apiAnswering(200, { poses: [throne] }));

    const result = await gateway.listPublishedPoses();

    expect(result).toEqual(
      ok([
        {
          id: 'p-1',
          name: 'Throne',
          baseDifficulty: 'beginner',
          flyerDifficulty: 'discovery',
          canStartFlow: true,
          canEndFlow: false,
          tags: [{ id: 'tag-lunaire', name: 'lunaire' }],
          thumbnail: null,
        },
      ]),
    );
  });

  // Story 9a (ADR 0036): the tags of each pose, under their current names.
  it('should give the thumbnail of the main photo of a pose, story 10', async () => {
    const gateway = createCatalogGateway(
      apiAnswering(200, { poses: [{ ...throne, thumbnail: '/catalog/photos/photo-1/thumbnail' }] }),
    );

    const result = await gateway.listPublishedPoses();

    expect(result.ok && result.value[0]?.thumbnail).toBe('/catalog/photos/photo-1/thumbnail');
  });

  it('should report a pose whose tags cannot be read as an unexpected response', async () => {
    const gateway = createCatalogGateway(
      apiAnswering(200, { poses: [{ ...throne, tags: [{ id: 'tag-x' }] }] }),
    );

    expect(await gateway.listPublishedPoses()).toEqual(unexpectedResponse);
  });

  it('should fail when the request fails', async () => {
    const gateway = createCatalogGateway(apiAnswering(500, { title: 'Internal Server Error' }));

    const result = await gateway.listPublishedPoses();

    expect(result).toEqual(
      fail({ code: 'catalog.unreachable', message: 'Le catalogue est momentanément indisponible.' }),
    );
  });

  it('should fail when the API sends an unknown difficulty code', async () => {
    const gateway = createCatalogGateway(
      apiAnswering(200, { poses: [{ ...throne, baseDifficulty: 'expert' }] }),
    );

    const result = await gateway.listPublishedPoses();

    expect(result).toEqual(unexpectedResponse);
  });

  it.each(['canStartFlow', 'canEndFlow'])(
    'should fail as an unexpected response when the flow boundary %s is missing',
    async (boundary) => {
      const incomplete: Partial<typeof throne> = { ...throne };
      delete incomplete[boundary as keyof typeof throne];
      const gateway = createCatalogGateway(apiAnswering(200, { poses: [incomplete] }));

      const result = await gateway.listPublishedPoses();

      expect(result).toEqual(unexpectedResponse);
    },
  );
});

// Story 15b, R11 (ADR 0044): the published transitions, with their poses under their current names.
describe('createCatalogGateway, listPublishedTransitions', () => {
  const ninjaStar = {
    id: 't-ninja-star',
    name: 'Ninja Star',
    fromPose: { id: 'pose-star', name: 'Star' },
    toPose: { id: 'pose-star', name: 'Star' },
    baseDifficulty: 'advanced',
    flyerDifficulty: 'advanced',
  };

  it('should map the transitions of the API, a transition without name included', async () => {
    const unnamed = { ...ninjaStar, id: 't-bird-throne', name: null };
    const gateway = createCatalogGateway(apiAnswering(200, { transitions: [unnamed, ninjaStar] }));

    expect(await gateway.listPublishedTransitions()).toEqual(ok([unnamed, ninjaStar]));
  });

  it.each([0, 503])('should fail as unreachable when the API answers %i', async (status) => {
    const client =
      status === 0
        ? createApiClient({
            baseUrl: 'http://api.test',
            fetch: async () => {
              throw new TypeError('Failed to fetch');
            },
          })
        : apiAnswering(status, { title: 'Service Unavailable' });

    expect(await createCatalogGateway(client).listPublishedTransitions()).toEqual(
      fail({ code: 'catalog.unreachable', message: 'Le catalogue est momentanément indisponible.' }),
    );
  });

  it('should fail as an unexpected response when a difficulty code is unknown', async () => {
    const gateway = createCatalogGateway(
      apiAnswering(200, { transitions: [{ ...ninjaStar, flyerDifficulty: 'expert' }] }),
    );

    expect(await gateway.listPublishedTransitions()).toEqual(unexpectedResponse);
  });
});
