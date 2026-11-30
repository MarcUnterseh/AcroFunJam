import { describe, expect, it } from 'vitest';
import { examinePhoto, preparePhotoFile } from './photo-sending';
import type { PhotoFacts, PhotoInspector, PhotoReducer } from './PhotoFilePort';

// Stories 10 and 11 (ADR 0039, ADR 0042): the chosen file checked, and reduced when it is too heavy, before it is sent,
// whoever sends it (F = string here, opaque to core).

const mb = 1024 * 1024;
const jpeg = (size: number, width = 1600, height = 1200): PhotoFacts => ({
  format: 'jpeg',
  size,
  dimensions: { width, height },
});
const inspector = (facts: (file: string) => PhotoFacts): PhotoInspector<string> => ({
  inspect: async (file) => facts(file),
});
const reducer: PhotoReducer<string> = {
  reduce: async (file, target) => `${file}@${target.width}x${target.height}`,
};
const texts = { altText: 'Bird vue de profil', credit: 'Léa Martin', rightsConfirmed: true };

describe('examinePhoto', () => {
  it('should tell what the site does with the chosen file, from what the browser found', async () => {
    expect(
      await examinePhoto(
        inspector(() => jpeg(12 * mb, 6000, 4000)),
        'bird.jpg',
      ),
    ).toEqual({
      facts: jpeg(12 * mb, 6000, 4000),
      plan: { kind: 'reduce', target: { width: 2400, height: 1600 } },
    });
  });
});

describe('preparePhotoFile', () => {
  it('should give the chosen file as it is when it can be sent', async () => {
    const ports = { inspector: inspector(() => jpeg(2 * mb)), reducer };

    expect(await preparePhotoFile(ports, { ...texts, file: 'bird.jpg' })).toEqual({
      ok: true,
      value: 'bird.jpg',
    });
  });

  it('should give every error of the form at once when the input is invalid', async () => {
    const ports = { inspector: inspector(() => jpeg(2 * mb)), reducer };

    expect(
      await preparePhotoFile(ports, { file: null, altText: '', credit: ' ', rightsConfirmed: false }),
    ).toEqual({
      ok: false,
      error: { kind: 'invalid-input', errors: { file: 'required', credit: 'required', rights: 'required' } },
    });
  });

  it('should refuse a photo too small', async () => {
    const ports = { inspector: inspector(() => jpeg(mb, 1200, 799)), reducer };

    expect(await preparePhotoFile(ports, { ...texts, file: 'bird.jpg' })).toEqual({
      ok: false,
      error: { kind: 'file-refused', reason: 'too-small' },
    });
  });

  it('should reduce a photo too heavy that the browser can read', async () => {
    const ports = {
      inspector: inspector((file) =>
        file.includes('@') ? jpeg(3 * mb, 2400, 1600) : jpeg(12 * mb, 6000, 4000),
      ),
      reducer,
    };

    expect(await preparePhotoFile(ports, { ...texts, file: 'bird.jpg' })).toEqual({
      ok: true,
      value: 'bird.jpg@2400x1600',
    });
  });

  it('should refuse a photo still too heavy once reduced', async () => {
    const ports = { inspector: inspector(() => jpeg(12 * mb, 6000, 4000)), reducer };

    expect(await preparePhotoFile(ports, { ...texts, file: 'bird.jpg' })).toEqual({
      ok: false,
      error: { kind: 'file-refused', reason: 'too-large' },
    });
  });
});
