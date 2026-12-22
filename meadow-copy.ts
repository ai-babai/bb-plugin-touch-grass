const english = {
  regrowth: "Regrowth", mins: "min", timeLeft: "Full in", growNow: "Grow now", grown: "Fully grown",
  meadow: "This chat’s meadow", compact: "Compact", full: "Tall", overgrown: "Overgrown",
  size: "Size", sizeGroup: "Meadow height", guests: "Visitors", guestGroup: "Meadow visitors",
  bee: "Bee", butterfly: "Butterfly", visiting: "enabled", away: "disabled",
  settings: "Meadow settings", back: "Back to meadow",
  growth: "Growth", gradual: "Gradual", sudden: "All at once",
  gradualHint: "The grass rises little by little", suddenHint: "The grass stays at the roots, then shoots up when the time is over",
  leapIn: "Shoots up in",
  scope: "Meadow", ownMeadow: "One per chat", sharedMeadow: "One for all chats", everyChat: "Meadow shared by all chats",
  ownMeadowHint: "Each chat has its own grass, flowers and cut paths", sharedMeadowHint: "The same grass, flowers and cut paths in every chat",
  scythe: "Scythe", takeScythe: "Pick up the scythe to cut a path",
  usingScythe: "Drag at the height you want to cut. Select the scythe again or press Esc to put it away.",
  mower: "Mow the lawn", brush: "Tap or brush a firefly to grow a flower", wakeFirefly: "Wake the firefly",
  share: "Share Touch Grass", copied: "Link copied", copyManually: "Link to Touch Grass — select and copy it",
};

const russian: typeof english = {
  regrowth: "Отрастание", mins: "мин", timeLeft: "До зрелости", growNow: "Вырастить сейчас", grown: "Луг вырос",
  meadow: "Луг этого чата", compact: "Компактный", full: "Высокий", overgrown: "Заросли",
  size: "Размер", sizeGroup: "Размер луга", guests: "Гости", guestGroup: "Гости луга",
  bee: "Пчела", butterfly: "Бабочка", visiting: "прилетает", away: "не прилетает",
  settings: "Настройки луга", back: "Вернуться к лугу",
  growth: "Рост", gradual: "Постепенно", sudden: "Разом по таймеру",
  gradualHint: "Трава понемногу тянется вверх", suddenHint: "Трава ждёт у земли и вырастает разом, когда выйдет время",
  leapIn: "Вырастет через",
  scope: "Луг", ownMeadow: "Свой в каждом чате", sharedMeadow: "Один на все чаты", everyChat: "Общий луг всех чатов",
  ownMeadowHint: "У каждого чата своя трава, цветы и прокосы", sharedMeadowHint: "Одна трава, цветы и прокосы во всех чатах",
  scythe: "Коса: косить вручную", takeScythe: "Взять косу и косить самому",
  usingScythe: "Проведи на высоте среза. Нажми косу ещё раз или Esc, чтобы убрать.",
  mower: "Газонокосилка: покосить луг", brush: "Коснись или погладь огонёк, чтобы вырос цветок", wakeFirefly: "Разбудить светлячка",
  share: "Поделиться Touch Grass", copied: "Ссылка скопирована", copyManually: "Ссылка на Touch Grass — выделите и скопируйте",
};

export function meadowCopy(language: string) {
  return language.toLowerCase().split("-")[0] === "ru" ? russian : english;
}

export const copy = meadowCopy(document.documentElement.lang || navigator.language);
