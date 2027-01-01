// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { dialogs, DialogHost } from './dialog';

afterEach(cleanup);

describe('dialogs', () => {
  it('confirm resolves true on the confirm button and false on Cancel', async () => {
    render(<DialogHost />);
    let p!: Promise<boolean>;
    act(() => void (p = dialogs.confirm({ title: 'T', message: 'M', confirmLabel: 'Yes' })));
    fireEvent.click(screen.getByText('Yes'));
    expect(await p).toBe(true);
    act(() => void (p = dialogs.confirm({ title: 'T', message: 'M' })));
    fireEvent.click(screen.getByText('Cancel'));
    expect(await p).toBe(false);
  });

  it('Escape and a click outside cancel', async () => {
    const { container } = render(<DialogHost />);
    let p!: Promise<boolean>;
    act(() => void (p = dialogs.confirm({ title: 'T', message: 'M' })));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(await p).toBe(false);
    act(() => void (p = dialogs.confirm({ title: 'T', message: 'M' })));
    fireEvent.mouseDown(container.ownerDocument.querySelector('.modal-overlay')!);
    expect(await p).toBe(false);
  });

  it('choose returns the chosen value, or null when dismissed', async () => {
    render(<DialogHost />);
    let p!: Promise<string | null>;
    const ask = () =>
      act(
        () =>
          void (p = dialogs.choose({
            title: 'T',
            message: 'M',
            choices: [
              { label: 'Save', value: 'save' },
              { label: 'Discard', value: 'discard' },
            ],
          })),
      );
    ask();
    fireEvent.click(screen.getByText('Discard'));
    expect(await p).toBe('discard');
    ask();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(await p).toBeNull();
  });
});
