import type { CatalogItem, PracticeRole } from '../../domain/repertoire/repertoire';
import type { RepertoireGateway } from './RepertoireGateway';
import { declareMastery, withdrawMastery, type MasteryError } from './repertoire-use-cases';

// Story 15 « Déclarer ce que je maîtrise », UX-76 and M11: the boxes « Je sais faire » of a page, recorded as soon as
// they are checked.

/** A box « Je sais faire »: an element of the catalog in a practice role. */
export type MasteryBox = { readonly item: CatalogItem; readonly role: PracticeRole };

/** How the recording of a box ended: recorded (and the repertoire read again), or refused with what was wanted. */
export type MasteryOutcome =
  { readonly ok: true } | { readonly ok: false; readonly wanted: boolean; readonly error: MasteryError };

export type MasteryRecorder<Box extends MasteryBox = MasteryBox> = {
  /**
   * The person checks (true) or unchecks (false) the box: shown so at once, sent unless a request of the box is in
   * flight (only the last wanted state is sent once it is answered). `report` is told how it ended, if this is still
   * the last wish for the box then.
   */
  want(box: Box, checked: boolean, report?: (outcome: MasteryOutcome) => void): void;
  /** The state the person wants and that is not recorded yet; undefined: the recorded state of the repertoire. */
  wanted(box: MasteryBox): boolean | undefined;
};

const keyOf = ({ item, role }: MasteryBox) => `${item.kind}:${item.id}:${role}`;

/**
 * The recorder of the boxes of a page. A request is never cancelled (not even when leaving the page); each box is
 * recorded on its own; after a success, `recorded` is told at once (the page updates the repertoire it shows, then
 * reads it again) and the box shows the recorded state; after a failure, the box goes back at once to the recorded
 * state. A box changed while its request was in flight sends its last wish once answered, whatever the answer: only
 * the last wish is ever reported.
 */
export const createMasteryRecorder = <Box extends MasteryBox = MasteryBox>({
  gateway,
  recorded,
  onChange,
}: {
  readonly gateway: RepertoireGateway;
  /** The API recorded the box in this state (declared: true, withdrawn: false). */
  readonly recorded: (box: Box, declared: boolean) => void;
  /** The state shown of a box changed. */
  readonly onChange: () => void;
}): MasteryRecorder<Box> => {
  const wishes = new Map<string, boolean>();
  const boxes = new Map<string, Box>();
  const reports = new Map<string, (outcome: MasteryOutcome) => void>();
  const inFlight = new Set<string>();

  const settle = (key: string, outcome?: MasteryOutcome) => {
    const report = reports.get(key);
    wishes.delete(key);
    boxes.delete(key);
    reports.delete(key);
    inFlight.delete(key);
    onChange();
    if (outcome) report?.(outcome);
  };

  const record = async (key: string) => {
    inFlight.add(key);
    let sent = wishes.get(key)!;
    try {
      for (;;) {
        sent = wishes.get(key)!;
        const box = boxes.get(key)!;
        const item: CatalogItem = { kind: box.item.kind, id: box.item.id };
        const result = await (sent ? declareMastery : withdrawMastery)(gateway, item, box.role);
        if (result.ok) recorded(boxes.get(key)!, sent);
        // Changed while it was sent: the last wish is sent (M4: sending the recorded state again is harmless).
        if (wishes.get(key) !== sent) continue;
        return settle(key, result.ok ? { ok: true } : { ok: false, wanted: sent, error: result.error });
      }
    } catch {
      // Never left waiting: the box shows the recorded state again, may be checked again, and the failure is told.
      settle(key, { ok: false, wanted: sent, error: { kind: 'unreachable' } });
    }
  };

  return {
    want(box, checked, report) {
      const key = keyOf(box);
      wishes.set(key, checked);
      boxes.set(key, box);
      if (report) reports.set(key, report);
      else reports.delete(key);
      onChange();
      if (!inFlight.has(key)) void record(key);
    },
    wanted: (box) => wishes.get(keyOf(box)),
  };
};
