// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { disableNativeContextMenu } from './contextMenu';

describe('disableNativeContextMenu', () => {
  it('cancels the right-click menu everywhere but in text fields', () => {
    document.body.innerHTML = '<div id="page"></div><input id="field" />';
    disableNativeContextMenu();
    const menu = (id: string) => {
      const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      document.getElementById(id)!.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(menu('page')).toBe(true);
    expect(menu('field')).toBe(false);
  });
});
