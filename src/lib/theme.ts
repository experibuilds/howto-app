// "Lantern" design tokens. Server-driven overrides arrive via /v1/config → theme (portal-editable).
export type Palette = {
  ground: string; surface: string; surface2: string; line: string; text: string; muted: string;
  accent: string; accentText: string; onAccent: string; alt: string; good: string; bad: string;
};

export const dark: Palette = {
  ground: "#0B0C10", surface: "#15171E", surface2: "#1D2029", line: "#262934", text: "#F3EFE6", muted: "#9A9890",
  accent: "#FFB547", accentText: "#FFB547", onAccent: "#0B0C10", alt: "#8E83FF", good: "#5FD39A", bad: "#E9705B",
};

export const light: Palette = {
  ground: "#F3EFE6", surface: "#FFFFFF", surface2: "#F3EFE6", line: "#E4DED1", text: "#14151A", muted: "#5E5B53",
  accent: "#FFB547", accentText: "#8A5200", onAccent: "#14151A", alt: "#5B4FE0", good: "#1D7A4E", bad: "#C2412D",
};

export const fonts = {
  display: "BricolageGrotesque_800ExtraBold",
  displaySemi: "BricolageGrotesque_600SemiBold",
  body: "InstrumentSans_400Regular",
  bodyMedium: "InstrumentSans_500Medium",
  bodySemi: "InstrumentSans_600SemiBold",
  mono: "IBMPlexMono_400Regular",
  monoSemi: "IBMPlexMono_600SemiBold",
  urdu: "NotoNastaliqUrdu_400Regular",
  urduBold: "NotoNastaliqUrdu_700Bold",
};

export const motion = { springDamping: 18, springStiffness: 180, ringMs: 1400, revealMs: 420 };

export function mergePalette(base: Palette, server?: Record<string, string>): Palette {
  if (!server) return base;
  const out = { ...base };
  (Object.keys(base) as (keyof Palette)[]).forEach((k) => {
    if (typeof server[k] === "string" && /^#[0-9a-f]{6}$/i.test(server[k])) out[k] = server[k];
  });
  return out;
}
