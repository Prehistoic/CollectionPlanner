import { describe, expect, it, vi } from 'vitest';
import { sharedTask } from './shared';

describe('sharedTask', () => {
  it('starts one task for concurrent callers and tells each of the progress', async () => {
    let release!: (v: string) => void;
    const start = vi.fn(
      (notify: (p: number) => void) =>
        new Promise<string>((resolve) => {
          notify(1);
          release = resolve;
        }),
    );
    const run = sharedTask(start);
    const a: number[] = [];
    const b: number[] = [];
    const first = run((p) => a.push(p));
    const second = run((p) => b.push(p));
    release('done');
    expect(await Promise.all([first, second])).toEqual(['done', 'done']);
    expect(start).toHaveBeenCalledTimes(1);
    expect(a).toEqual([1]); // only the progress sent while it was listening
  });

  it('starts a new task after the previous one finished or failed', async () => {
    const start = vi.fn(async () => {
      if (start.mock.calls.length === 1) throw new Error('boom');
      return 'ok';
    });
    const run = sharedTask(start);
    await expect(run()).rejects.toThrow('boom');
    await expect(run()).resolves.toBe('ok');
    expect(start).toHaveBeenCalledTimes(2);
  });
});
