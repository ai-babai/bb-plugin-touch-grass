/**
 * Хранилище луга: localStorage с оповещением. Один луг бывает открыт сразу в нескольких
 * местах: общий на все чаты, соседняя панель, второе окно. Запись в одном месте
 * сообщает остальным, чтобы они перечитали значение, а не затёрли его своим старым.
 */

type Watcher = { keys: readonly string[]; owner: object; changed(key: string): void };
const watchers = new Set<Watcher>();

export function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** owner — кто пишет: ему самому об этой записи не сообщают. */
export function writeStored(key: string, value: string, owner?: object) {
  try {
    if (window.localStorage.getItem(key) === value) return;
    window.localStorage.setItem(key, value);
  } catch {
    return; // Без хранилища выбор и луг живут до закрытия чата.
  }
  for (const w of [...watchers]) if (w.owner !== owner && w.keys.includes(key)) w.changed(key);
}

/** Следит за чужими записями: в этой странице и в других окнах. Возвращает отписку. */
export function watchStored(keys: readonly string[], owner: object, changed: (key: string) => void) {
  const watcher = { keys, owner, changed };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && keys.includes(event.key)) changed(event.key);
  };
  watchers.add(watcher);
  window.addEventListener("storage", onStorage);
  return () => {
    watchers.delete(watcher);
    window.removeEventListener("storage", onStorage);
  };
}

/** Имя луга, общего на все чаты; у своего луга имя — threadId. */
export const SHARED_MEADOW = "shared";

/** Часы (ключ исторически назван по «Зарослям»), сад и срок следующего цветка. */
const MEADOW_PARTS = { clock: "overgrown", garden: "garden", bloom: "bloom" } as const;
type MeadowPart = keyof typeof MEADOW_PARTS;

export function meadowKey(part: MeadowPart, meadowId: string) {
  return `bb-touch-grass:${MEADOW_PARTS[part]}:${meadowId}`;
}

/** Первое включение общего луга: им становится луг открытого чата, а не пустая стерня. */
export function startSharedMeadow(threadId: string) {
  if (readStored(meadowKey("clock", SHARED_MEADOW)) !== null) return;
  for (const part of Object.keys(MEADOW_PARTS) as MeadowPart[]) {
    const own = readStored(meadowKey(part, threadId));
    if (own !== null) writeStored(meadowKey(part, SHARED_MEADOW), own);
  }
}
