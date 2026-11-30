import { describe, expect, it, vi } from 'vitest';
import { fail, ok, type Result } from '../../domain/common/result';
import { emptyRepertoire, type CatalogItem, type PracticeRole } from '../../domain/repertoire/repertoire';
import { createMasteryRecorder, type MasteryBox, type MasteryOutcome } from './mastery-recorder';
import type { RepertoireFailure, RepertoireGateway } from './RepertoireGateway';

// Story 15, UX-76 and M11: a box « Je sais faire » is recorded as soon as it is checked; only the last wanted state is
// sent, a request is never cancelled, the box goes back to its recorded state when recording fails, and the repertoire
// is updated at once after a success (then read again by the page).

type Answer = Result<void, RepertoireFailure>;

/** A gateway whose answers are held until released, in the order of the requests. */
class HeldGateway implements RepertoireGateway {
  readonly sent: Array<{ change: 'declare' | 'withdraw'; item: CatalogItem; role: PracticeRole }> = [];
  private readonly held: Array<(answer: Answer) => void> = [];

  getMyRepertoire = async () => ok(emptyRepertoire);

  declareMastery = (item: CatalogItem, role: PracticeRole) => this.hold('declare', item, role);

  withdrawMastery = (item: CatalogItem, role: PracticeRole) => this.hold('withdraw', item, role);

  private hold(change: 'declare' | 'withdraw', item: CatalogItem, role: PracticeRole) {
    this.sent.push({ change, item, role });
    return new Promise<Answer>((resolve) => this.held.push(resolve));
  }

  async answer(answer: Answer = ok(undefined)) {
    this.held.shift()!(answer);
    // Lets the recorder go on (the answer, then the reading of the repertoire).
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

const birdInBase: MasteryBox = { item: { kind: 'pose', id: 'pose-bird' }, role: 'base' };
const birdInFlyer: MasteryBox = { item: { kind: 'pose', id: 'pose-bird' }, role: 'flyer' };

const recorderWith = (
  gateway: HeldGateway,
  recorded = vi.fn<(box: MasteryBox, declared: boolean) => void>(),
) => {
  const onChange = vi.fn();
  const recorder = createMasteryRecorder({ gateway, recorded, onChange });
  return { recorder, recorded, onChange };
};

describe('createMasteryRecorder', () => {
  it('should declare the mastery as soon as the box is checked, and show it checked meanwhile', () => {
    const gateway = new HeldGateway();
    const { recorder, onChange } = recorderWith(gateway);

    recorder.want(birdInBase, true);

    expect(gateway.sent).toEqual([{ change: 'declare', ...birdInBase }]);
    expect(recorder.wanted(birdInBase)).toBe(true);
    expect(recorder.wanted(birdInFlyer)).toBeUndefined();
    expect(onChange).toHaveBeenCalled();
  });

  it('should withdraw the mastery when the box is unchecked', () => {
    const gateway = new HeldGateway();
    const { recorder } = recorderWith(gateway);

    recorder.want(birdInFlyer, false);

    expect(gateway.sent).toEqual([{ change: 'withdraw', ...birdInFlyer }]);
  });

  it('should tell at once what was recorded after a success, then show the recorded state', async () => {
    const gateway = new HeldGateway();
    const { recorder, recorded } = recorderWith(gateway);
    const report = vi.fn<(outcome: MasteryOutcome) => void>();

    recorder.want(birdInBase, true, report);
    await gateway.answer();

    expect(recorded).toHaveBeenCalledExactlyOnceWith(birdInBase, true);
    expect(recorder.wanted(birdInBase)).toBeUndefined();
    expect(report).toHaveBeenCalledWith({ ok: true });
  });

  it('should send only the last wanted state when toggled again while saving', async () => {
    const gateway = new HeldGateway();
    const { recorder } = recorderWith(gateway);

    recorder.want(birdInBase, true);
    recorder.want(birdInBase, false);
    recorder.want(birdInBase, true);
    recorder.want(birdInBase, false);
    expect(gateway.sent).toHaveLength(1);

    await gateway.answer();

    expect(gateway.sent).toEqual([
      { change: 'declare', ...birdInBase },
      { change: 'withdraw', ...birdInBase },
    ]);
    expect(recorder.wanted(birdInBase)).toBe(false);
  });

  it('should send nothing more when toggled back to the state being sent', async () => {
    const gateway = new HeldGateway();
    const { recorder, recorded } = recorderWith(gateway);

    recorder.want(birdInBase, true);
    recorder.want(birdInBase, false);
    recorder.want(birdInBase, true);
    await gateway.answer();

    expect(gateway.sent).toHaveLength(1);
    expect(recorded).toHaveBeenCalledOnce();
  });

  it('should never cancel a request in flight: each box is recorded on its own', async () => {
    const gateway = new HeldGateway();
    const { recorder } = recorderWith(gateway);

    recorder.want(birdInBase, true);
    recorder.want(birdInFlyer, true);

    expect(gateway.sent).toEqual([
      { change: 'declare', ...birdInBase },
      { change: 'declare', ...birdInFlyer },
    ]);
  });

  it('should go back to the recorded state when saving fails, and report what was wanted', async () => {
    const gateway = new HeldGateway();
    const { recorder, recorded } = recorderWith(gateway);
    const report = vi.fn<(outcome: MasteryOutcome) => void>();

    recorder.want(birdInBase, true, report);
    await gateway.answer(fail({ kind: 'unreachable' }));

    expect(recorder.wanted(birdInBase)).toBeUndefined();
    expect(recorded).not.toHaveBeenCalled();
    expect(report).toHaveBeenCalledWith({ ok: false, wanted: true, error: { kind: 'unreachable' } });
  });

  it('should report an expired session when the API asks to sign in again', async () => {
    const gateway = new HeldGateway();
    const { recorder } = recorderWith(gateway);
    const report = vi.fn<(outcome: MasteryOutcome) => void>();

    recorder.want(birdInFlyer, false, report);
    await gateway.answer(fail({ kind: 'unauthenticated' }));

    expect(report).toHaveBeenCalledWith({ ok: false, wanted: false, error: { kind: 'session-expired' } });
  });

  it('should report the outcome to the last box that wanted it', async () => {
    const gateway = new HeldGateway();
    const { recorder } = recorderWith(gateway);
    const first = vi.fn<(outcome: MasteryOutcome) => void>();
    const last = vi.fn<(outcome: MasteryOutcome) => void>();

    recorder.want(birdInBase, true, first);
    recorder.want(birdInBase, true, last);
    await gateway.answer();

    expect(first).not.toHaveBeenCalled();
    expect(last).toHaveBeenCalledWith({ ok: true });
  });

  it('should tell what was recorded, then send the last wish, when the box changed while saving', async () => {
    const gateway = new HeldGateway();
    const { recorder, recorded } = recorderWith(gateway);

    recorder.want(birdInBase, true);
    recorder.want(birdInBase, false);
    await gateway.answer();

    expect(recorded).toHaveBeenCalledExactlyOnceWith(birdInBase, true);
    expect(gateway.sent.at(-1)).toEqual({ change: 'withdraw', ...birdInBase });
  });

  it('should send the last wish instead of reporting a failure of a state no longer wanted', async () => {
    const gateway = new HeldGateway();
    const { recorder, recorded } = recorderWith(gateway);
    const report = vi.fn<(outcome: MasteryOutcome) => void>();

    recorder.want(birdInBase, true);
    recorder.want(birdInBase, false, report);
    await gateway.answer(fail({ kind: 'unreachable' }));

    expect(gateway.sent).toEqual([
      { change: 'declare', ...birdInBase },
      { change: 'withdraw', ...birdInBase },
    ]);
    expect(report).not.toHaveBeenCalled();
    expect(recorder.wanted(birdInBase)).toBe(false);

    await gateway.answer();

    expect(report).toHaveBeenCalledWith({ ok: true });
    expect(recorded).toHaveBeenCalledExactlyOnceWith(birdInBase, false);
  });

  it('should give the box back and report a failure when the answer cannot be handled', async () => {
    const gateway = new HeldGateway();
    const { recorder } = recorderWith(
      gateway,
      vi.fn(() => {
        throw new Error('cache');
      }),
    );
    const report = vi.fn<(outcome: MasteryOutcome) => void>();

    recorder.want(birdInBase, true, report);
    await gateway.answer();

    expect(recorder.wanted(birdInBase)).toBeUndefined();
    expect(report).toHaveBeenCalledWith({ ok: false, wanted: true, error: { kind: 'unreachable' } });
    recorder.want(birdInBase, true);
    expect(gateway.sent).toHaveLength(2);
  });

  it('should send only the identifier of the element, whatever the box carries', () => {
    const gateway = new HeldGateway();
    const { recorder } = recorderWith(gateway);

    recorder.want(
      { item: { kind: 'pose', id: 'pose-bird', name: 'Bird' } as CatalogItem, role: 'base' },
      true,
    );

    expect(gateway.sent).toEqual([{ change: 'declare', ...birdInBase }]);
  });
});
