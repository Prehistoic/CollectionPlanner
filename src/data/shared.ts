/**
 * Makes concurrent callers share one running task. React's StrictMode runs effects twice in
 * development, and a screen can be re-entered while a download is in progress: without this each
 * run would start its own download, doubling the requests sent to a rate limited server.
 */
export function sharedTask<T, P>(start: (notify: (progress: P) => void) => Promise<T>) {
  let current: { promise: Promise<T>; listeners: Set<(progress: P) => void> } | null = null;
  return (listener?: (progress: P) => void): Promise<T> => {
    let joined = current;
    if (joined) {
      if (listener) joined.listeners.add(listener);
    } else {
      const listeners = new Set<(progress: P) => void>();
      if (listener) listeners.add(listener); // before `start`, which may report at once
      const run: NonNullable<typeof current> = { listeners, promise: undefined as never };
      current = joined = run;
      run.promise = start((p) => listeners.forEach((l) => l(p))).finally(() => {
        if (current === run) current = null;
      });
    }
    const task = joined;
    return task.promise.finally(() => {
      if (listener) task.listeners.delete(listener);
    });
  };
}
