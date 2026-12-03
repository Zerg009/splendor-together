import type { ThemePack } from "@splendor/art";
import { cardById } from "@splendor/engine";
import { cardArtUrl } from "../../lib/artPack.js";
import { GemIcon } from "../GemIcon.js";

/** A card shrunk to its header strip: the painting, its prestige and its gem. */
export function MiniCard({
  theme,
  cardId,
  width,
}: {
  readonly theme: ThemePack;
  readonly cardId: string;
  readonly width: number;
}) {
  const card = cardById(cardId);
  const art = cardArtUrl(card);
  const ink = Math.max(8, Math.round(width * 0.26));
  return (
    <>
      {art !== undefined && <img src={art} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <div
        className="relative flex items-center justify-between bg-[var(--parchment)]/90 px-[3px] py-[1px] leading-none"
        style={{ fontSize: ink }}
      >
        <span className="ch-numeral text-[var(--ink)]">{card.points > 0 ? card.points : ""}</span>
        <GemIcon theme={theme} color={card.bonus} size={ink} />
      </div>
    </>
  );
}
