import { Text, View } from "react-native";
import type { Option } from "@/lib/api";
import { useApp } from "@/lib/app-context";
import { fonts } from "@/lib/theme";
import { ScoreRing } from "./score-ring";
import { Body, Display, Icon, Label, Mono, Tap } from "./ui";

function normCurrency(cur: string | null): string | null {
  if (!cur) return null;
  const c = cur.trim().toLowerCase();
  if (["eur", "euro", "euros", "€"].includes(c)) return "EUR";
  if (["pkr", "rs", "rs.", "rupee", "rupees", "₨"].includes(c)) return "PKR";
  return cur.toUpperCase();
}

export function fmtPrice(v: number, cur: string | null) {
  const n = Math.round(v).toLocaleString("en-US");
  const c = normCurrency(cur);
  if (c === "EUR") return `€${n}`;
  if (c === "PKR") return `Rs ${n}`;
  return c ? `${n} ${c}` : n;
}

/** Page titles often carry " | site" or " - Category | site" tails; keep the item name. */
export function cleanTitle(title: string) {
  const t = title.split(/\s[|–]\s/)[0].trim();
  return t.length > 70 ? `${t.slice(0, 68).trim()}…` : t || title;
}

function fmtPosted(posted: string | null, lang: string): string | null {
  if (!posted) return null;
  const d = new Date(posted);
  if (Number.isNaN(d.getTime()) || !/^\d{4}-\d{2}-\d{2}/.test(posted)) return posted;
  const locale = lang === "de" ? "de-DE" : lang === "ur" ? "ur-PK" : "en-GB";
  return d.toLocaleDateString(locale, { day: "numeric", month: "short" });
}

/** The answer card: tag, score ring, title, price, price-vs-local bar, meta, why, one primary action. */
export function AnswerCard({ option, median, isPick, onOpen, onDetails, width }: {
  option: Option; median: number | null; isPick: boolean; onOpen: () => void; onDetails: () => void; width: number;
}) {
  const { c, t, rtl, prefs } = useApp();
  const accent = isPick ? c.accent : c.alt;
  const accentText = isPick ? c.accentText : c.alt;
  const ratio = option.price != null && median ? option.price / median : null;
  const marker = ratio == null ? null : Math.max(4, Math.min(96, (ratio / 2) * 100));
  const diff = ratio == null || !median ? null : Math.round(Math.abs(median - option.price!));
  const row = rtl ? "row-reverse" : "row";

  return (
    <View style={{ width, paddingHorizontal: 4 }}>
      <Tap haptic={false} onPress={onDetails} accessibilityRole="button" accessibilityLabel={`${option.title}, score ${option.score}. Show details`}
        style={{ borderRadius: 30, backgroundColor: c.surface, borderWidth: 1, borderColor: isPick ? c.line : c.alt + "55", padding: 18, gap: 14 }}>
        <View style={{ flexDirection: row, justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: isPick ? c.accent : c.alt + "29" }}>
            <Text style={{ fontFamily: fonts.monoSemi, fontSize: 12, letterSpacing: 1, color: isPick ? c.onAccent : c.alt }}>
              {isPick ? t("answer.pick").toUpperCase() : `${t("answer.alt").toUpperCase()} ${option.rank - 1}`}
            </Text>
          </View>
          <Label style={{ textTransform: "none", letterSpacing: 0 }}>{option.source}</Label>
        </View>

        <View style={{ flexDirection: row, gap: 14, alignItems: "center" }}>
          <ScoreRing score={option.score} color={accent} track={c.line} textColor={c.text} />
          <View style={{ flex: 1, gap: 2 }}>
            <Display numberOfLines={3} style={{ fontSize: 22, lineHeight: 26 }}>{cleanTitle(option.title)}</Display>
            {option.price != null && <Mono style={{ fontSize: 26, color: accentText }}>{fmtPrice(option.price, option.currency)}</Mono>}
          </View>
        </View>

        {marker != null && diff != null && (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: row, justifyContent: "space-between" }}>
              <Body weight="semi" style={{ fontSize: 13, color: Math.abs(1 - ratio!) < 0.03 ? c.text : ratio! < 1 ? c.good : c.bad }}>
                {Math.abs(1 - ratio!) < 0.03 ? t("answer.atmedian") : `${fmtPrice(diff, option.currency)} ${ratio! < 1 ? t("answer.under") : t("answer.over")}`}
              </Body>
              <Mono style={{ fontSize: 12, color: c.muted, fontFamily: fonts.mono }}>{t("answer.median")} {fmtPrice(median!, option.currency)}</Mono>
            </View>
            <View style={{ height: 8, borderRadius: 4, flexDirection: rtl ? "row-reverse" : "row", overflow: "visible" }} accessible accessibilityLabel={`Price is ${Math.round(ratio! * 100)}% of the local median`}>
              <View style={{ flex: 1, backgroundColor: c.good, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 }} />
              <View style={{ flex: 1, backgroundColor: c.accent }} />
              <View style={{ flex: 1, backgroundColor: c.bad, borderTopRightRadius: 4, borderBottomRightRadius: 4 }} />
              <View style={{ position: "absolute", [rtl ? "right" : "left"]: `${marker}%`, top: -5, width: 18, height: 18, marginLeft: rtl ? 0 : -9, marginRight: rtl ? -9 : 0, borderRadius: 9, backgroundColor: c.text, borderWidth: 3, borderColor: c.ground }} />
            </View>
          </View>
        )}

        <View style={{ flexDirection: row, flexWrap: "wrap", gap: 8 }}>
          {[option.location ? `${option.location}${option.distance_km != null ? ` · ${option.distance_km} km` : ""}` : null, fmtPosted(option.posted, prefs.lang),
            option.from_open_web ? t("answer.widerweb") : null].filter(Boolean).map((m) => (
            <View key={m!} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: c.surface2 }}>
              <Text style={{ fontFamily: fonts.mono, fontSize: 12, color: c.text }}>{m}</Text>
            </View>
          ))}
        </View>

        {!!option.why && <Body muted numberOfLines={3}>{option.why}</Body>}

        <Tap onPress={onOpen} accessibilityRole="link" accessibilityLabel={`${t("answer.open")} ${option.source}`}
          style={{ height: 52, borderRadius: 26, backgroundColor: isPick ? c.accent : c.surface2, flexDirection: row, alignItems: "center", justifyContent: "center", gap: 8 }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: isPick ? c.onAccent : c.text }}>{t("answer.open")} · {option.source}</Text>
          <Icon name="external" color={isPick ? c.onAccent : c.text} size={18} />
        </Tap>
      </Tap>
    </View>
  );
}
