import type { PhotoSources } from '@acrofunjam/core';

// Stories 10 and 11 (ADR 0039, ADR 0042): the parts of a photo the API describes the same way, whoever reads it. The
// server may evolve before the client is regenerated: anything unreadable gives null.

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;
const isString = (value: unknown): value is string => typeof value === 'string';

/** The addresses of the sizes of a photo, or null when they cannot be read. */
export const toPhotoSources = (value: unknown): PhotoSources | null =>
  isRecord(value) && isString(value['thumbnail']) && isString(value['page']) && isString(value['enlarged'])
    ? { thumbnail: value['thumbnail'], page: value['page'], enlarged: value['enlarged'] }
    : null;

/** An int32 of the contract, which may be written as a string; null when it is not a whole number. */
export const toWholeNumber = (value: unknown): number | null => {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof number === 'number' && Number.isInteger(number) && number >= 0 ? number : null;
};

/** The texts and the upright dimensions of a photo, or null when they cannot be read. */
export const toPhotoTexts = (
  value: Record<string, unknown>,
): { altText: string | null; credit: string; width: number; height: number } | null => {
  const { altText, credit } = value;
  const width = toWholeNumber(value['width']);
  const height = toWholeNumber(value['height']);
  if (!(altText === null || isString(altText)) || !isString(credit) || width === null || height === null)
    return null;
  return { altText, credit, width, height };
};
