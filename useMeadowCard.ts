import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { type Guests, loadPrefs, type MeadowPrefs, PREF_KEYS, savePref } from "./meadow-prefs";
import { startSharedMeadow, watchStored } from "./meadow-store";

/**
 * Состояние карточки луга: сторона (трава/настройки), режим косы и предпочтения.
 * Настройки открывает и закрывает одна и та же кнопка, поэтому фокус остаётся
 * в той же точке; Esc закрывает настройки, а на траве — снимает режим косы.
 * Предпочтения общие: выбор в одном открытом луге сразу виден в остальных.
 */
export function useMeadowCard(threadId: string) {
  const [prefs, setPrefs] = useState(loadPrefs);
  const { current: owner } = useRef({});
  useEffect(() => watchStored(PREF_KEYS, owner, () => setPrefs(loadPrefs())), [owner]);
  const choose = <K extends keyof MeadowPrefs>(name: K, value: MeadowPrefs[K]) => {
    setPrefs(current => ({ ...current, [name]: value }));
    savePref(name, value, owner);
  };
  const [readyAt, setReadyAt] = useState(0);
  const [flowerDeadline, setFlowerDeadline] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [scythe, setScythe] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const scytheRef = useRef<HTMLButtonElement>(null);

  const chooseScope = (scope: MeadowPrefs["scope"]) => {
    if (scope === "shared") startSharedMeadow(threadId);
    choose("scope", scope);
  };

  const toggleGuest = (kind: keyof Guests) => choose("guests", { ...prefs.guests, [kind]: !prefs.guests[kind] });

  const toggleSettings = () => {
    setScythe(false); // на обороте косить нечего
    setFlipped(open => !open);
  };

  const toggleScythe = () => setScythe(on => !on);

  /** Esc внутри луга: сначала закрывает настройки, затем снимает косу. */
  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || (!flipped && !scythe)) return;
    event.preventDefault();
    event.stopPropagation(); // Esc не уходит в чат
    if (flipped) {
      setFlipped(false);
      toggleRef.current?.focus({ preventScroll: true });
    } else {
      setScythe(false);
      scytheRef.current?.focus({ preventScroll: true });
    }
  };

  // Коса включена мышью, а фокус ни на чём: Esc всё равно её снимает.
  useEffect(() => {
    if (!scythe) return;
    const onDocumentKey = (event: KeyboardEvent) => {
      const idle = !document.activeElement || document.activeElement === document.body;
      if (event.key === "Escape" && idle) setScythe(false);
    };
    document.addEventListener("keydown", onDocumentKey);
    return () => document.removeEventListener("keydown", onDocumentKey);
  }, [scythe]);

  return {
    prefs, choose, chooseScope, toggleGuest,
    readyAt, setReadyAt, flowerDeadline, setFlowerDeadline,
    flipped, toggleSettings, toggleRef,
    scythe, toggleScythe, scytheRef,
    onKeyDown,
  };
}

export type MeadowCardState = ReturnType<typeof useMeadowCard>;
