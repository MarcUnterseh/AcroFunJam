// Story 15b, R7 (Q360): the search by name of the page « Ce que je sais faire ». Neither the case, the accents nor the
// hyphens count: « etoile » finds « Étoile », « high bird » finds « High-Bird ».

/** The key a name or a search is compared by: lower case, accents removed, every other sign a single space. */
export const nameSearchKey = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** The name contains the search, compared by their keys; a blank search matches every name. */
export const nameMatches = (name: string, search: string): boolean =>
  nameSearchKey(name).includes(nameSearchKey(search));
