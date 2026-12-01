import { Redirect, router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, ScrollView, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HistoryRow } from "@/components/history-row";
import { Body, Chip, Display, Icon, Label, Mark, Tap } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { LANG_LABEL } from "@/lib/i18n";
import { fonts } from "@/lib/theme";

const EXAMPLES: Record<string, Record<string, string>> = {
  buy_used: { en: "used bike, max €200", de: "gebrauchtes Fahrrad bis 200 €", roman_ur: "used iPhone 13, 400 euro tak", ur: "استعمال شدہ آئی فون 13" },
  sell: { en: "sell my old sofa", de: "altes Sofa verkaufen", roman_ur: "purana phone bechna hai", ur: "پرانا فون بیچنا ہے" },
  rent: { en: "rent a room near me", de: "WG-Zimmer mieten", roman_ur: "2 bedroom ghar kiraye pe", ur: "کرائے پر گھر" },
  government: { en: "renew my passport", de: "Reisepass beantragen", roman_ur: "CNIC renew karwana", ur: "شناختی کارڈ کی تجدید" },
  start_business: { en: "start a food business", de: "Food Truck starten", roman_ur: "online business shuru karna", ur: "آن لائن کاروبار شروع کرنا" },
};

// Pakistan versions where the money or the office differs (B1: examples follow the country, not the language)
const EXAMPLES_PK: Record<string, Record<string, string>> = {
  buy_used: { en: "used iPhone 13, max 1 lakh", roman_ur: "used iPhone 13, 1 lakh tak" },
  government: { en: "renew my CNIC", roman_ur: "CNIC renew karwana", ur: "شناختی کارڈ کی تجدید" },
};
const DE_OVERRIDES: Record<string, Record<string, string>> = {
  government: { roman_ur: "Anmeldung karwani hai", ur: "شہر میں رہائش کا اندراج (Anmeldung)" },
};

const FEATURED = ["buy_used", "buy_new", "sell", "rent", "government", "start_business", "hire_service", "legal"];

export default function Home() {
  const { c, t, prefs, config, history, rtl, textFont, needsWelcome, username } = useApp();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const intents = config?.intents ?? [];

  const go = (text: string) => {
    const query = text.trim();
    if (query.length < 2) return;
    router.push({ pathname: "/ask", params: { q: query } });
  };

  if (needsWelcome) return <Redirect href="/welcome" />;

  const example = (key: string) => {
    const set = prefs.region === "PK" ? EXAMPLES_PK[key] : DE_OVERRIDES[key];
    return set?.[prefs.lang] ?? EXAMPLES[key]?.[prefs.lang] ?? EXAMPLES[key]?.en ?? "";
  };

  const titleParts = t("home.title").split(" ");
  const split = Math.max(1, titleParts.length - 3);

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.ground }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20, paddingHorizontal: 20, gap: 22 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "center" }}>
          <Tap onPress={() => router.push("/settings")} accessibilityRole="button" accessibilityLabel={`${t("settings.region")}: ${t(`country.${prefs.region}`)}`}
            style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8, height: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
            <Icon name="pin" color={c.accent} size={16} />
            <Text style={{ fontFamily: textFont("medium"), fontSize: 14, color: c.text }}>{t(`country.${prefs.region}`)}{prefs.city ? ` · ${prefs.city}` : ""}</Text>
            <Text style={{ color: c.muted, fontSize: 12 }}>▾</Text>
          </Tap>
          <Tap onPress={() => router.push("/settings")} accessibilityRole="button" accessibilityLabel={`Settings, @${username ?? ""}`}
            style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8, height: 44, paddingHorizontal: 14, maxWidth: 190, borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
            {username ? <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: textFont("medium"), fontSize: 14, color: c.text }}>@{username}</Text> : null}
            <Text style={{ fontFamily: fonts.monoSemi, fontSize: 12, color: c.muted }}>{LANG_LABEL[prefs.lang].slice(0, 2).toUpperCase()}</Text>
          </Tap>
        </View>

        <View style={{ flex: 1, justifyContent: "center", gap: 26 }}>
          <Animated.View entering={FadeInDown.duration(420)} style={{ gap: 14 }}>
            <Mark size={34} />
            <Display style={{ fontSize: prefs.lang === "ur" ? 32 : 40, lineHeight: prefs.lang === "ur" ? 60 : 40, letterSpacing: prefs.lang === "ur" ? 0 : -1.4 }}>
              {titleParts.slice(0, split).join(" ")} <Text style={{ color: c.accentText }}>{titleParts.slice(split).join(" ")}</Text>
            </Display>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(80).duration(420)}
            style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 10, height: 64, paddingLeft: rtl ? 8 : 20, paddingRight: rtl ? 20 : 8, borderRadius: 32, backgroundColor: c.text }}>
            <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => go(q)} returnKeyType="search" placeholder={t("home.placeholder")}
              placeholderTextColor={c.ground === "#0B0C10" ? "#6B6A64" : "#B9B5AA"} accessibilityLabel="Ask HowTo" maxLength={500}
              style={{ flex: 1, fontFamily: textFont("medium"), fontSize: 18, color: c.ground, textAlign: rtl ? "right" : "left", writingDirection: rtl ? "rtl" : "ltr" }} />
            <Tap onPress={() => go(q)} accessibilityRole="button" accessibilityLabel="Find the answer"
              style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.ground, alignItems: "center", transform: [{ scaleX: rtl ? -1 : 1 }] }}>
              <Icon name="arrow" color={c.accent} />
            </Tap>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(160).duration(420)} style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 8 }}>
            {[...intents].sort((a, b) => FEATURED.indexOf(a.key) - FEATURED.indexOf(b.key)).filter((i) => FEATURED.includes(i.key)).map((i) => (
              <Chip key={i.key} label={i.label} onPress={() => setQ(example(i.key))} />
            ))}
          </Animated.View>
        </View>

        {history.length > 0 && (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: rtl ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "center" }}>
              <Label>{t("home.recent")}</Label>
              {history.length > 3 && (
                <Tap onPress={() => router.push("/history")} accessibilityRole="button" style={{ height: 32, paddingHorizontal: 8 }}>
                  <Body weight="semi" style={{ fontSize: 13, color: c.accentText }}>{t("home.seeall")} · {history.length}</Body>
                </Tap>
              )}
            </View>
            {history.slice(0, 3).map((item) => <HistoryRow key={item.id} item={item} />)}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
