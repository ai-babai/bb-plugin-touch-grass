import { isRegrowPeriod } from "./meadow-prefs";
import { meadowKey, readStored, writeStored } from "./meadow-store";

/**
 * Часы луга (своего у чата или общего) — одни для всех размеров: высота травы в долях зависит только от
 * реального времени (Date.now), не от ходов и не от того, открыта ли вкладка.
 * Размер луга задаёт лишь максимум и расположение (Grass.tsx).
 *
 * После покоса каждая травинка линейно отрастает от нижней кромки корпуса до своей полной длины за period.
 * start — запуск часов всего луга (первое включение или полный покос).
 * Ручной срез меняет только свой столбец шириной BIN_PX: столбец получает
 * «потолок» в долях полной высоты луга (не отдельной травинки — линия среза ровная),
 * который отрастает с той же скоростью. Хранится «виртуальный старт» потолка,
 * при котором формула даёт высоту среза в момент среза. Травинка не выше ни
 * часов луга, ни потолка столбца, поэтому readyAt = max(start, старты) + period:
 * полная зрелость наступает через period после самого глубокого из последних срезов.
 *
 * Рост разом (sudden) — те же часы, другой показ: до срока трава стоит у земли, а прокос —
 * на высоте среза; в срок всё сразу взрослое. Сначала срок всего луга, затем, если его косили
 * позже, общий срок прокосов. Поэтому режимы переключаются без потери времени.
 *
 * Контракт смены периода: текущие высоты сохраняются, оставшийся путь
 * пересчитывается под новый период (старты переносятся к now пропорционально).
 *
 * Хранение: localStorage по имени луга, одна запись
 *   { v: 1, p: period мин, s: start мс, c: [[столбец, сдвиг старта от s, с, высота среза, ‰], …] }.
 * У записей до роста разом высоты среза нет: такой прокос ждёт у самой земли.
 * Отросшие и перекрытые столбцы выбрасываются; запись — только после покоса
 * (с отсрочкой), смены периода и при уходе со страницы, а не в кадре.
 */

// Смещение сохранённых срезов в формате v1. Высоту корпуса задаёт рисунок косилки.
const CUT_ORIGIN = 0.16;
const BIN_PX = 6;
const SAVE_DELAY_MS = 800;
const MINUTE = 60_000;

type SavedCut = [bin: number, offset: number, top?: number];
type Saved = { v: 1; p: number; s: number; c: SavedCut[] };
/** at — виртуальный старт столбца, мс; top — высота среза в долях полной высоты луга. */
type Cut = { at: number; top: number };

function isCut(entry: unknown): entry is SavedCut {
  return Array.isArray(entry) && Number.isSafeInteger(entry[0]) && Number.isSafeInteger(entry[1]);
}

function read(meadowId: string): Saved | null {
  try {
    const raw = JSON.parse(readStored(meadowKey("clock", meadowId)) ?? "null") as Saved | null;
    if (raw?.v !== 1 || !Number.isFinite(raw.s) || !isRegrowPeriod(raw.p) || !Array.isArray(raw.c)) return null;
    return { ...raw, c: raw.c.filter(isCut) };
  } catch {
    return null;
  }
}

type ClockOptions = {
  meadowId: string;
  minutes: number;
  sudden: boolean;
  /** Кто пишет часы (meadow-store): своя запись не возвращается через reload. */
  owner: object;
  onReady(readyAt: number): void;
};

/** Без сохранённых часов луг любого размера начинается короткой травой и растёт за period. */
export function createMeadowClock({ meadowId, minutes, sudden, owner, onReady }: ClockOptions) {
  let period = minutes * MINUTE;
  let start = Date.now();
  let latestStart = start;
  const cuts = new Map<number, Cut>();
  let saveTimer = 0;

  const rate = () => (1 - CUT_ORIGIN) / period;

  const save = () => {
    window.clearTimeout(saveTimer);
    saveTimer = 0;
    prune(Date.now());
    const c = [...cuts].map(([bin, { at, top }]): SavedCut => [bin, Math.round((at - start) / 1000), Math.round(top * 1000)]);
    writeStored(meadowKey("clock", meadowId), JSON.stringify({ v: 1, p: period / MINUTE, s: start, c } satisfies Saved), owner);
  };
  const saveSoon = () => {
    if (!saveTimer) saveTimer = window.setTimeout(save, SAVE_DELAY_MS);
  };

  /** Столбцы, которые уже отросли или не позже старта луга, ничего не меняют. */
  function prune(now: number) {
    // Разом прокосы дорастают вместе, поэтому до общего срока нужны все.
    const grown = (at: number) => (sudden ? now >= readyAt() : at + period <= now);
    for (const [bin, { at }] of cuts) if (at <= start || grown(at)) cuts.delete(bin);
  }

  const readyAt = () => latestStart + period;
  /** Чего ждёт отсчёт: при росте разом сначала луг, затем прокосы, скошенные позже. */
  const deadline = (now: number) => (sudden && now < start + period ? start + period : readyAt());
  let announced = 0;
  /** Сообщает readyAt наружу, только если срок сдвинулся хотя бы на секунду (косилка режет каждый кадр). */
  const announce = () => {
    const next = deadline(Date.now());
    if (Math.abs(next - announced) < 1000) return;
    announced = next;
    onReady(next);
  };

  /** Переносит старты так, чтобы при новом периоде доли на момент now не изменились. */
  const rebase = (from: number, to: number, now: number) => {
    const shift = (at: number) => now - ((now - at) * to) / from;
    start = shift(start);
    latestStart = shift(latestStart);
    for (const cut of cuts.values()) cut.at = shift(cut.at);
    period = to;
  };

  /** Принимает сохранённые часы как есть. false — записи нет. */
  const load = () => {
    const saved = read(meadowId);
    if (!saved) return false;
    window.clearTimeout(saveTimer);
    saveTimer = 0;
    cuts.clear();
    latestStart = start = saved.s;
    for (const [bin, offset, top] of saved.c) {
      const at = start + offset * 1000;
      cuts.set(bin, { at, top: Number.isFinite(top) ? top! / 1000 : 0 });
      latestStart = Math.max(latestStart, at);
    }
    period = saved.p * MINUTE;
    return true;
  };

  if (load()) {
    if (period !== minutes * MINUTE) {
      rebase(period, minutes * MINUTE, Date.now());
      save();
    }
  } else {
    save(); // часы пошли с первого включения
  }
  announce();

  /** Потолок скошенного столбца в долях полной высоты луга. */
  const cutTop = ({ at, top }: Cut, now: number) => {
    if (sudden) return now < readyAt() ? top : 1;
    return CUT_ORIGIN + rate() * (now - at);
  };

  return {
    /**
     * Доля собственной полной длины (0..1) травинки в точке x, px, с относительной
     * длиной h (Blade.h) на момент now (Date.now).
     */
    share(x: number, h: number, now: number, deckShare: number) {
      const floor = Math.min(1, deckShare / h);
      const age = (now - start) / period;
      const grown = floor + (1 - floor) * (sudden ? Number(age >= 1) : age);
      const cut = cuts.get(Math.floor(x / BIN_PX));
      const share = cut ? Math.min(grown, cutTop(cut, now) / h) : grown;
      return Math.max(0, Math.min(1, share));
    },
    /** Когда трава в следующий раз вырастет разом; Infinity — не ждёт или растёт постепенно. */
    leapsAt(now: number) {
      const at = deadline(now);
      return sudden && now < at ? at : Infinity;
    },
    setSudden(next: boolean) {
      sudden = next;
      announce();
    },
    /** Луг изменили в другом месте (общий луг, соседнее окно). */
    reload() {
      if (load()) announce();
    },
    /** Ручной срез столбца с травинкой x до высоты top в долях полной высоты луга. */
    cut(x: number, top: number, now: number) {
      const bin = Math.floor(x / BIN_PX);
      const at = now - (top - CUT_ORIGIN) / rate();
      if (at <= Math.max(start, cuts.get(bin)?.at ?? start)) return;
      cuts.set(bin, { at, top });
      latestStart = Math.max(latestStart, at);
      saveSoon();
      announce();
    },
    /** Полный покос: часы всего луга начинаются заново, прокосы поглощены. */
    restart(now: number) {
      latestStart = start = now;
      cuts.clear();
      save();
      announce();
    },
    /** «Вырастить сейчас»: весь луг этого чата сразу взрослый, прокосы отросли. */
    growNow(now: number) {
      latestStart = start = now - period;
      cuts.clear();
      save();
      announce();
    },
    setMinutes(next: number) {
      if (next * MINUTE === period) return;
      rebase(period, next * MINUTE, Date.now());
      save();
      announce();
    },
    readyAt,
    announce,
    /** Сохранить отложенное сразу (уход со страницы, выключение «Зарослей»). */
    flush() {
      if (saveTimer) save();
    },
  };
}

export type MeadowClock = ReturnType<typeof createMeadowClock>;
