import { describe, expect, it, vi } from 'vitest';
import { checkNow, offerUpdate } from './updates';
import { dialogs } from './dialog';

describe('updates', () => {
  it('reports that updates need the desktop app in a browser', async () => {
    expect(await checkNow()).toMatch(/desktop app/);
  });

  it('does not install when the user declines', async () => {
    vi.spyOn(dialogs, 'confirm').mockResolvedValue(false);
    const install = vi.fn();
    await offerUpdate({ version: '9.9.9', install });
    expect(install).not.toHaveBeenCalled();
  });

  it('installs when accepted and shows a failure', async () => {
    vi.spyOn(dialogs, 'confirm').mockResolvedValue(true);
    const alert = vi.spyOn(dialogs, 'alert').mockResolvedValue();
    const install = vi.fn().mockRejectedValue(new Error('boom'));
    await offerUpdate({ version: '9.9.9', install });
    expect(install).toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith(expect.objectContaining({ title: 'Update failed' }));
  });
});
