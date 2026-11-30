// Stories 10 to 12 (ADR 0039, ADR 0041, ADR 0042): a file sent with its progress, XMLHttpRequest in the browser, because
// fetch does not give the progress of a sending. Shared by the photos and videos of the catalog and the photo proposals.

/** A sending in multipart, with its progress (0 to 1) and its cancellation. */
export type UploadRequest = {
  readonly url: string;
  readonly body: FormData;
  readonly onProgress?: (sent: number) => void;
  readonly signal?: AbortSignal;
};

/** Sends a form and gives the status and the JSON body of the answer; rejects with an AbortError when cancelled. */
export type UploadTransport = (
  request: UploadRequest,
) => Promise<{ readonly status: number; readonly body: unknown }>;

/** The transport of the browser: XMLHttpRequest, with the session cookie (same origin, ADR 0011). */
export const xhrUploadTransport: UploadTransport = (request) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', request.url);
    xhr.withCredentials = true;
    xhr.responseType = 'json';
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) request.onProgress?.(event.loaded / event.total);
    };
    // The whole file is sent: the server checks it before answering (« Vérification de la vidéo… », ADR 0041).
    xhr.upload.onload = () => request.onProgress?.(1);
    const abort = () => xhr.abort();
    const settled = () => request.signal?.removeEventListener('abort', abort);
    xhr.onload = () => {
      settled();
      resolve({ status: xhr.status, body: xhr.response as unknown });
    };
    xhr.onerror = () => {
      settled();
      reject(new TypeError('Failed to send'));
    };
    xhr.onabort = () => {
      settled();
      reject(new DOMException('Aborted', 'AbortError'));
    };
    request.signal?.addEventListener('abort', abort, { once: true });
    if (request.signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    xhr.send(request.body);
  });
