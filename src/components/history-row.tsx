import { router } from "expo-router";
import { View } from "react-native";
import type { HistoryItem } from "@/lib/app-context";
import { useApp } from "@/lib/app-context";
import { cleanTitle } from "./answer-card";
import { Body, Mono, Tap } from "./ui";

function when(at: number, lang: string) {
  const d = new Date(at);
  const locale = lang === "de" ? "de-DE" : lang === "ur" ? "ur-PK" : "en-GB";
  const sameDay = new Date().toDateString() === d.toDateString();
  return sameDay ? d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString(locale, { day: "numeric", month: "short" });
}

/** One saved answer. Opens from the phone's storage — never a new engine request. */
export function HistoryRow({ item }: { item: HistoryItem }) {
  const { c, prefs, rtl } = useApp();
  const pick = item.res.pick;
  return (
    <Tap onPress={() => router.push({ pathname: "/ask", params: { h: item.id } })} accessibilityRole="button"
      accessibilityLabel={`${item.query}: ${pick ? cleanTitle(pick.title) : ""}`}
      style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 14, padding: 14, borderRadius: 22, backgroundColor: c.surface }}>
      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.surface2, alignItems: "center", justifyContent: "center" }}>
        <Mono style={{ fontSize: 13, color: c.accentText }}>{pick?.score ?? "–"}</Mono>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Body muted numberOfLines={1} style={{ fontSize: 12 }}>{item.query}</Body>
        <Body weight="semi" numberOfLines={1}>{pick ? cleanTitle(pick.title) : ""}</Body>
      </View>
      <Mono style={{ fontSize: 11, color: c.muted }}>{when(item.at, prefs.lang)}</Mono>
    </Tap>
  );
}
