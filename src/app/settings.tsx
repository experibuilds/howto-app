import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Body, Chip, Display, Icon, Label, Tap } from "@/components/ui";
import { deleteMyData, type Lang } from "@/lib/api";
import { useApp } from "@/lib/app-context";
import { LANG_LABEL } from "@/lib/i18n";

const LANGS: Lang[] = ["en", "de", "roman_ur", "ur"];

export default function Settings() {
  const { c, t, prefs, setPrefs, config, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState<string | null>(null);
  const cities = (config?.cities ?? []).filter((x) => x.region === prefs.region);
  const row = rtl ? "row-reverse" : "row";

  const confirmDelete = () =>
    Alert.alert(t("settings.delete"), "", [
      { text: "Cancel", style: "cancel" },
      { text: t("settings.delete"), style: "destructive", onPress: async () => {
        try { await deleteMyData(); setMsg(t("settings.deleted")); } catch { setMsg(t("err.generic")); }
      } },
    ]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32, paddingHorizontal: 20, gap: 26 }}>
      <View style={{ flexDirection: row, justifyContent: "space-between", alignItems: "center" }}>
        <Display style={{ fontSize: 30 }}>{t("settings.title")}</Display>
        <Tap onPress={() => router.back()} accessibilityLabel="Close" style={{ width: 44, alignItems: "center" }}><Icon name="close" color={c.text} /></Tap>
      </View>

      <View style={{ gap: 10 }}>
        <Label>{t("settings.region")}</Label>
        <View style={{ flexDirection: row, flexWrap: "wrap", gap: 8 }}>
          <Chip label="Germany" active={prefs.region === "DE"} onPress={() => setPrefs({ region: "DE", city: null })} />
          <Chip label="Pakistan" active={prefs.region === "PK"} onPress={() => setPrefs({ region: "PK", city: null })} />
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Label>{t("settings.city")}</Label>
        <View style={{ flexDirection: row, flexWrap: "wrap", gap: 8 }}>
          {cities.map((x) => <Chip key={x.name} label={x.name} active={prefs.city === x.name} onPress={() => setPrefs({ city: prefs.city === x.name ? null : x.name })} />)}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Label>{t("settings.lang")}</Label>
        <View style={{ flexDirection: row, flexWrap: "wrap", gap: 8 }}>
          {LANGS.map((l) => <Chip key={l} label={LANG_LABEL[l]} active={prefs.lang === l} onPress={() => setPrefs({ lang: l })} />)}
        </View>
      </View>

      <View style={{ gap: 12, marginTop: 12 }}>
        <Tap onPress={() => WebBrowser.openBrowserAsync("https://gethowto.vercel.app/privacy")} style={{ height: 48, paddingHorizontal: 18, borderRadius: 24, borderWidth: 1, borderColor: c.line, alignSelf: rtl ? "flex-end" : "flex-start" }}>
          <Body weight="medium">{t("settings.privacy")}</Body>
        </Tap>
        <Tap onPress={confirmDelete} style={{ height: 48, paddingHorizontal: 18, borderRadius: 24, borderWidth: 1, borderColor: c.bad, alignSelf: rtl ? "flex-end" : "flex-start" }}>
          <Body weight="medium" style={{ color: c.bad }}>{t("settings.delete")}</Body>
        </Tap>
        {msg && <Body muted>{msg}</Body>}
      </View>
    </ScrollView>
  );
}
