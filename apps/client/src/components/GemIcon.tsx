import type { ThemePack } from "@splendor/art";
import type { TokenColor } from "@splendor/engine";

export function GemIcon({ theme, color, size = 20 }: { theme: ThemePack; color: TokenColor; size?: number }) {
  const visual = theme.gems[color];
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-label={color} role="img" className="shrink-0">
      <path d={visual.path} fill={visual.fill} stroke={visual.accent} strokeWidth={1.5} />
    </svg>
  );
}

export function TokenPip({ theme, color, count }: { theme: ThemePack; color: TokenColor; count: number }) {
  if (count <= 0) return null;
  return (
    <span className="inline-flex items-center gap-0.5 rounded-full bg-black/10 px-1.5 py-0.5 text-xs font-semibold text-stone-800">
      <GemIcon theme={theme} color={color} size={13} />
      {count}
    </span>
  );
}
