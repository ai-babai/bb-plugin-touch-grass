/** Иконки кнопок луга. Цвет берут из currentColor. */

export function ScytheIcon() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      {/* Длинное косьё с двумя ручками */}
      <path d="M17.5 22.5C16.2 16 14.8 9.5 13.6 2.6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M12.9 12.6l3.6-.7M14.4 19.2l3-.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      {/* Полотно: широкий серп от пятки к носку, остриём вниз */}
      <path className="tg-blade" d="M14.4 2.2C9.4 1 3.6 3.6 1 10.4C4.4 6.6 8.8 5 13.9 5.2Z" fill="currentColor" />
    </svg>
  );
}

export function MowerIcon() {
  return (
    <svg viewBox="0 0 16 16" width="100%" height="100%" aria-hidden="true">
      <path d="M2 4.5 5.5 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <path d="M5 9.2h8.5l-1-3H7z" fill="currentColor" />
      <circle cx="6.6" cy="12.2" r="1.7" fill="currentColor" />
      <circle cx="12" cy="12.2" r="1.7" fill="currentColor" />
    </svg>
  );
}

export function SettingsIcon() {
  return (
    <svg viewBox="0 0 16 16" width="100%" height="100%" aria-hidden="true">
      <path d="M3 4.5h10M3 8h10M3 11.5h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <circle cx="6" cy="4.5" r="1.6" fill="currentColor" />
      <circle cx="10.5" cy="8" r="1.6" fill="currentColor" />
      <circle cx="5" cy="11.5" r="1.6" fill="currentColor" />
    </svg>
  );
}

/** «Поделиться»: два сцепленных звена по диагонали — ссылка на расширение. */
export function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      <path
        d="M10 13.5a4.6 4.6 0 0 0 6.9.5l3-3a4.6 4.6 0 0 0-6.5-6.5l-1.7 1.7M14 10.5a4.6 4.6 0 0 0-6.9-.5l-3 3a4.6 4.6 0 0 0 6.5 6.5l1.7-1.7"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

/** Ссылка скопирована. */
export function DoneIcon() {
  return (
    <svg viewBox="0 0 16 16" width="100%" height="100%" aria-hidden="true">
      <path d="m3.5 8.4 3 3 6-6.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function BackIcon() {
  return (
    <svg viewBox="0 0 16 16" width="100%" height="100%" aria-hidden="true">
      <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

const GROWTH_PATHS = {
  gradual: "M1.5 11V9M5.2 11V6.8M8.9 11V4.2M12.6 11V1.5", // каждая следующая чуть выше
  sudden: "M1.5 11V10M5.2 11V10M8.9 11V10M12.6 11V1.5", // долго ничего, потом сразу всё
} as const;

/** Как растёт трава: лесенкой или одним рывком. */
export function GrowthIcon({ kind }: { kind: keyof typeof GROWTH_PATHS }) {
  return (
    <svg viewBox="0 0 14 12" width="16" height="14" aria-hidden="true">
      <path d={GROWTH_PATHS[kind]} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    </svg>
  );
}

const SCOPE_PATHS = {
  chat: { frames: "M1 1h6v10H1zM11 1h6v10h-6z", grass: "M3 10.4V5M5 10.4V6.6M13 10.4V8.4M15 10.4V7.6" }, // два чата, трава разная
  shared: { frames: "M1 1h16v10H1zM9 1v3", grass: "M3 10.4V6.6M6 10.4V5M9 10.4V6.8M12 10.4V5.2M15 10.4V6.6" }, // одна трава на оба
} as const;

/** Чей луг: два чата, у каждого своя трава, или одна на всех. */
export function ScopeIcon({ kind }: { kind: keyof typeof SCOPE_PATHS }) {
  return (
    <svg viewBox="0 0 18 12" width="21" height="14" aria-hidden="true">
      <path d={SCOPE_PATHS[kind].frames} stroke="currentColor" strokeWidth="1" strokeLinejoin="round" fill="none" opacity="0.6" />
      <path d={SCOPE_PATHS[kind].grass} stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

const SIZE_PATHS = {
  compact: "M2 11V8.5M5 11V7M8 11V8M11 11V9",
  full: "M2 11V4M5 11V1.5M8 11V3M11 11V5",
} as const;

export function SizeIcon({ size }: { size: "compact" | "full" | "overgrown" }) {
  if (size === "overgrown") return <OvergrownIcon />;
  return (
    <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
      <path d={SIZE_PATHS[size]} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Заросли: густые изогнутые стебли выше рамки значка, а не ровные столбики. */
function OvergrownIcon() {
  return (
    <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
      <path
        d="M1.2 11.5C1.6 7.5 .6 4.5.4 1.2M3.6 11.5C3.4 7 4.6 3.4 6.4.4M6.2 11.5C6.4 7.6 5 4.2 3 1.6M8.6 11.5C8.4 7.8 9.6 4.6 11.6 2.6M10.8 11.5C11 8.6 10.4 6.6 9.2 5"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
