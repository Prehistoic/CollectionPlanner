import { useEffect, useSyncExternalStore, type ReactNode } from 'react';

/** Generic modal shell: overlay, Escape to cancel, click outside to cancel, optional × button. */
export function Modal({
  title,
  onClose,
  children,
  width = 420,
  closeButton = false,
}: {
  title: string;
  onClose(): void;
  children: ReactNode;
  width?: number | 'auto';
  closeButton?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} style={{ width }}>
        <h3 className="modal-title">{title}</h3>
        {closeButton && (
          <button className="modal-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        )}
        {children}
      </div>
    </div>
  );
}

interface Choice<T> {
  label: string;
  value: T;
  /** `danger` is a red button, `primary` the accent one. */
  variant?: 'primary' | 'danger';
}

interface Request {
  title: string;
  message: string;
  choices: Choice<unknown>[];
  /** Result when dismissed with Escape, a click outside or the Cancel button. */
  cancelValue: unknown;
  resolve(value: unknown): void;
}

let current: Request | null = null;
const listeners = new Set<() => void>();
const set = (r: Request | null) => {
  current = r;
  listeners.forEach((l) => l());
};

function ask<T>(title: string, message: string, choices: Choice<T>[], cancelValue: T): Promise<T> {
  // A new question replaces an unanswered one, which counts as cancelled.
  current?.resolve(current.cancelValue);
  return new Promise<T>((resolve) =>
    set({ title, message, choices, cancelValue, resolve: resolve as Request['resolve'] }),
  );
}

/** In-app replacements for window.confirm / alert, rendered by <DialogHost />. */
export const dialogs = {
  /** A question with Cancel and one confirming button. */
  confirm: (opts: { title: string; message: string; confirmLabel?: string; danger?: boolean }) =>
    ask<boolean>(
      opts.title,
      opts.message,
      [
        { label: 'Cancel', value: false },
        {
          label: opts.confirmLabel ?? 'Confirm',
          value: true,
          variant: opts.danger ? 'danger' : 'primary',
        },
      ],
      false,
    ),
  /** A message with one OK button. */
  alert: (opts: { title: string; message: string }) =>
    ask<void>(
      opts.title,
      opts.message,
      [{ label: 'OK', value: undefined, variant: 'primary' }],
      undefined,
    ),
  /** A question with several answers (the last is the main one); `null` when dismissed. */
  choose: <T,>(opts: { title: string; message: string; choices: Choice<T>[] }) =>
    ask<T | null>(opts.title, opts.message, opts.choices, null),
};

/** Asks to confirm a destructive action (the confirm button is red). */
export const confirmDanger = (title: string, message: string, confirmLabel: string) =>
  dialogs.confirm({ title, message, confirmLabel, danger: true });

export function DialogHost() {
  const req = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => current,
  );
  if (!req) return null;
  const close = (value: unknown) => {
    set(null);
    req.resolve(value);
  };
  return (
    <Modal title={req.title} onClose={() => close(req.cancelValue)}>
      <p className="modal-message">{req.message}</p>
      <div className="modal-actions">
        {req.choices.map((c, i) => (
          <button
            key={c.label}
            className={
              c.variant === 'danger' ? 'danger-fill' : c.variant === 'primary' ? 'primary' : ''
            }
            autoFocus={i === req.choices.length - 1}
            onClick={() => close(c.value)}
          >
            {c.label}
          </button>
        ))}
      </div>
    </Modal>
  );
}
