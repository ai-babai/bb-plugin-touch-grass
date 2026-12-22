import { REGROW_MIN, REGROW_MAX } from "./regrow-scale";
import { readStored, writeStored } from "./meadow-store";
import type { GuestChoice } from "./meadow-visitors";

/**
 * Предпочтения луга, общие для всех чатов: размер, гости, срок и характер роста, свой или общий луг.
 * Хранятся в localStorage; без хранилища выбор живёт до закрытия чата.
 */

/** compact и full — высота полосы; overgrown — полоса компактная, а трава растёт над лентой чата. */
export type MeadowSize = "compact" | "full" | "overgrown";
export const MEADOW_SIZES: readonly MeadowSize[] = ["compact", "full", "overgrown"];
export type Guests = GuestChoice;
/** gradual — трава тянется весь срок; sudden — ждёт у земли и вырастает разом, когда срок вышел. */
export type GrowthStyle = "gradual" | "sudden";
/** chat — у каждого чата свой луг; shared — один луг на все чаты. */
export type MeadowScope = "chat" | "shared";

export function isRegrowPeriod(minutes: number): boolean {
  return Number.isInteger(minutes) && minutes >= REGROW_MIN && minutes <= REGROW_MAX;
}

const PERIOD_KEY = "bb-touch-grass:regrow-minutes";
const SIZE_KEY = "bb-touch-grass:size";
const GUESTS_KEY = "bb-touch-grass:guests";
const GROWTH_KEY = "bb-touch-grass:growth";
const SCOPE_KEY = "bb-touch-grass:scope";
const COMPACT_SCALE = 0.5; // компактный луг: половина высоты зрелого луга

export const DEFAULT_GUESTS: Guests = { bee: true, butterfly: true };

/** Масштаб полосы у композера. «Заросли» занимают компактную полосу, траву над ней считает движок. */
export function scaleFor(size: MeadowSize): number {
  return size === "full" ? 1 : COMPACT_SCALE;
}

function loadRegrowMinutes(): number {
  const stored = Number(readStored(PERIOD_KEY));
  return isRegrowPeriod(stored) ? stored : 40;
}

function loadSize(): MeadowSize {
  const saved = readStored(SIZE_KEY);
  // Первое открытие — «Заросли»; явно сохранённый выбор (в том числе compact и full) остаётся.
  return MEADOW_SIZES.find(size => size === saved) ?? "overgrown";
}

function parseGuests(raw: string | null): Guests {
  try {
    const value = JSON.parse(raw ?? "{}") as Partial<Guests> | null;
    return { bee: value?.bee !== false, butterfly: value?.butterfly !== false };
  } catch {
    return { ...DEFAULT_GUESTS };
  }
}

export type MeadowPrefs = { size: MeadowSize; guests: Guests; minutes: number; growth: GrowthStyle; scope: MeadowScope };

export function loadPrefs(): MeadowPrefs {
  return {
    size: loadSize(),
    guests: parseGuests(readStored(GUESTS_KEY)),
    minutes: loadRegrowMinutes(),
    growth: readStored(GROWTH_KEY) === "sudden" ? "sudden" : "gradual",
    scope: readStored(SCOPE_KEY) === "shared" ? "shared" : "chat",
  };
}

const KEY_OF = { size: SIZE_KEY, guests: GUESTS_KEY, minutes: PERIOD_KEY, growth: GROWTH_KEY, scope: SCOPE_KEY } as const;
export const PREF_KEYS = Object.values(KEY_OF);

/** Записывает одно предпочтение; owner — кто выбрал, остальные открытые луга перечитают. */
export function savePref<K extends keyof MeadowPrefs>(name: K, value: MeadowPrefs[K], owner: object) {
  writeStored(KEY_OF[name], typeof value === "object" ? JSON.stringify(value) : String(value), owner);
}
