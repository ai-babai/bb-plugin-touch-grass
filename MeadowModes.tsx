import { type ReactNode, useId } from "react";
import { copy } from "./meadow-copy";
import { GrowthIcon, ScopeIcon } from "./meadow-icons";
import type { MeadowCardState } from "./useMeadowCard";

/**
 * Два переключателя под временем отрастания: как растёт трава и чей это луг.
 * В каждом всегда выбран ровно один вариант; рисунок показывает разницу до чтения подписи.
 */
export function MeadowModes({ ui }: { ui: MeadowCardState }) {
  const { growth, scope } = ui.prefs;
  return (
    <div className="tg-modes">
      <Switch caption={copy.growth}>
        <Option chosen={growth === "gradual"} text={copy.gradual} hint={copy.gradualHint}
          icon={<GrowthIcon kind="gradual" />} onChoose={() => ui.choose("growth", "gradual")} />
        <Option chosen={growth === "sudden"} text={copy.sudden} hint={copy.suddenHint}
          icon={<GrowthIcon kind="sudden" />} onChoose={() => ui.choose("growth", "sudden")} />
      </Switch>
      <Switch caption={copy.scope}>
        <Option chosen={scope === "chat"} text={copy.ownMeadow} hint={copy.ownMeadowHint}
          icon={<ScopeIcon kind="chat" />} onChoose={() => ui.chooseScope("chat")} />
        <Option chosen={scope === "shared"} text={copy.sharedMeadow} hint={copy.sharedMeadowHint}
          icon={<ScopeIcon kind="shared" />} onChoose={() => ui.chooseScope("shared")} />
      </Switch>
    </div>
  );
}

function Switch({ caption, children }: { caption: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="tg-mode" role="group" aria-labelledby={id}>
      <span id={id} className="tg-mode-caption">{caption}</span>
      <div className="tg-switch">{children}</div>
    </div>
  );
}

type OptionProps = { chosen: boolean; text: string; hint: string; icon: ReactNode; onChoose(): void };

function Option({ chosen, text, hint, icon, onChoose }: OptionProps) {
  return (
    <button type="button" className="tg-option" aria-pressed={chosen} title={hint} onClick={onChoose}>
      {icon}
      <span>{text}</span>
    </button>
  );
}
