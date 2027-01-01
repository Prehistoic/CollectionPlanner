import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { afterDrag, flushDrag } from './drag';

describe('afterDrag', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    flushDrag();
    vi.useRealTimers();
  });

  it('does nothing until the drag has ended', () => {
    const action = vi.fn();
    afterDrag(action);
    expect(action).not.toHaveBeenCalled();
    flushDrag();
    expect(action).toHaveBeenCalledTimes(1);
    flushDrag();
    expect(action).toHaveBeenCalledTimes(1);
  });
  it('still runs if dragend never comes', () => {
    const action = vi.fn();
    afterDrag(action);
    vi.advanceTimersByTime(500);
    expect(action).toHaveBeenCalledTimes(1);
  });
  it('keeps only the last action', () => {
    const first = vi.fn();
    const last = vi.fn();
    afterDrag(first);
    afterDrag(last);
    flushDrag();
    expect(first).not.toHaveBeenCalled();
    expect(last).toHaveBeenCalledTimes(1);
  });
});
