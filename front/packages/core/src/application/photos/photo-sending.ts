import { fail, ok, type Result } from '../../domain/common/result';
import {
  checkPhotoInput,
  maxPhotoBytes,
  planPhotoUpload,
  type PhotoInputErrors,
  type PhotoUploadPlan,
} from '../../domain/shared-kernel/photo';
import type { PhotoFacts, PhotoInspector, PhotoReducer } from './PhotoFilePort';

// Stories 10 and 11 (ADR 0039, ADR 0042): the chosen file checked as soon as it is chosen, then reduced when it is too
// heavy and the platform can read it, before it is sent (a photo added to a pose, or proposed for it).

/** What the browser found in the chosen file, and what the site will do with it: checked as soon as it is chosen. */
export const examinePhoto = async <F>(
  inspector: PhotoInspector<F>,
  file: F,
): Promise<{ readonly facts: PhotoFacts; readonly plan: PhotoUploadPlan }> => {
  const facts = await inspector.inspect(file);
  return { facts, plan: planPhotoUpload(facts) };
};

/** The input of a photo form: the chosen file (null: none), its texts, the confirmation of the rights. */
export type PhotoFormInput<F> = {
  readonly file: F | null;
  readonly altText: string;
  readonly credit: string;
  readonly rightsConfirmed: boolean;
};

/** Why the chosen photo is not sent: errors of the form, or a file the site refuses before sending it. */
export type PhotoFileError =
  | { readonly kind: 'invalid-input'; readonly errors: PhotoInputErrors }
  | { readonly kind: 'file-refused'; readonly reason: 'format' | 'too-large' | 'too-small' };

/**
 * The file to send: every error of the form at once; the file checked, reduced when it is too heavy and the platform can
 * read it.
 */
export const preparePhotoFile = async <F>(
  ports: { readonly inspector: PhotoInspector<F>; readonly reducer: PhotoReducer<F> },
  input: PhotoFormInput<F>,
): Promise<Result<F, PhotoFileError>> => {
  const errors = checkPhotoInput({ ...input, hasFile: input.file !== null });
  if (Object.keys(errors).length > 0 || input.file === null) return fail({ kind: 'invalid-input', errors });

  const { plan } = await examinePhoto(ports.inspector, input.file);
  if (plan.kind === 'refuse') return fail({ kind: 'file-refused', reason: plan.reason });
  if (plan.kind === 'send') return ok(input.file);
  const reduced = await ports.reducer.reduce(input.file, plan.target);
  if (reduced === null || (await ports.inspector.inspect(reduced)).size > maxPhotoBytes)
    return fail({ kind: 'file-refused', reason: 'too-large' });
  return ok(reduced);
};
