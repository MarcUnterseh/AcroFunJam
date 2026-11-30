import type { PhotoDimensions, PhotoFormat } from '../../domain/shared-kernel/photo';

// Stories 10 and 11 (ADR 0039, ADR 0042). F is the file type of the platform (a File in the browser), opaque to core,
// so that core never depends on the DOM.

/** What the platform finds in a chosen file: its format from its first bytes, its weight, its dimensions when it can. */
export type PhotoFacts = {
  readonly format: PhotoFormat | null;
  readonly size: number;
  /** null: the platform cannot read the photo (HEIC outside Safari): the API checks the dimensions. */
  readonly dimensions: PhotoDimensions | null;
};

/** Port: reads a chosen file (adapter of the site: browserPhotoInspector). */
export interface PhotoInspector<F> {
  inspect(file: F): Promise<PhotoFacts>;
}

/** Port: reduces a photo the platform can read to these dimensions, in JPEG (adapter of the site: canvasPhotoReducer). */
export interface PhotoReducer<F> {
  reduce(file: F, target: PhotoDimensions): Promise<F | null>;
}

/** How a file is sent: its progress and its cancellation. */
export type SendingOptions = {
  /** From 0 to 1, while the file is sent. */
  readonly onProgress?: (sent: number) => void;
  readonly signal?: AbortSignal;
};
