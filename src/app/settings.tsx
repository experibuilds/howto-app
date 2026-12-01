import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ActivityIndicator, Alert, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Body, Chip, Display, Icon, Label, Tap } from "@/components/ui";
import { deleteMyData, setUsername, type Lang } from "@/lib/api";
import { useApp } from "@/lib/app-context";
import { LANG_LABEL } from "@/lib/i18n";
import { localProblem } from "@/lib/username";

const LANGS: Lang[] = ["en", "de", "roman_ur", "ur"];

export default function Settings() {
  const { c, t, prefs, setPrefs, config, rtl, textFont, username, nextUsernameChange, setUsernameLocal, clearHistory } = useApp();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(username ?? "");
  const [uErr, setUErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(prefs.lang === "de" ? "de-DE" : prefs.lang === "ur" ? "ur-PK" : "en-GB", { day: "numeric", month: "short" });
  const canChange = !nextUsernameChange || new Date(nextUsernameChange) <= new Date();

  const saveName = async () => {
    const name = draft.trim();
    if (name === username) { setEditing(false); return; }
    const local = localProblem(name);
    if (local) { setUErr(t(`u.${local}`)); return; }
    setSaving(true);
    try {
      const r = await setUsername(name);
      if (r.ok) { setUsernameLocal(r.username ?? name, r.next_change_at ?? null); setEditing(false); setUErr(null); }
      else setUErr(t(`u.${r.error ?? "taken"}`).replace("{date}", r.next_change_at ? fmtDate(r.next_change_at) : ""));
    } catch { setUErr(t("u.offline")); } finally { setSaving(false); }
  };
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState<string | null>(null);
  const cities = (config?.cities ?? []).filter((x) => x.region === prefs.region);
  const row = rtl ? "row-reverse" : "row";

  const confirmDelete = () =>
    Alert.alert(t("settings.delete"), "", [
      { text: "Cancel", style: "cancel" },
      { text: t("settings.delete"), style: "destructive", onPress: async () => {
        try { await deleteMyData(); setUsernameLocal(null); clearHistory(); setMsg(t("settings.deleted")); router.replace("/"); } catch { setMsg(t("err.generic")); }
      } },
    ]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32, paddingHorizontal: 20, gap: 26 }}>
      <View style={{ flexDirection: row, justifyContent: "space-between", alignItems: "center" }}>
        <Display style={{ fontSize: 30 }}>{t("settings.title")}</Display>
        <Tap onPress={() => router.back()} accessibilityLabel="Close" style={{ width: 44, alignItems: "center" }}><Icon name="close" color={c.text} /></Tap>
      </View>

      <View style={{ gap: 10 }}>
        <Label>{t("settings.profile")}</Label>
        {!editing ? (
          <>
          <View style={{ flexDirection: row, alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <Body weight="semi" style={{ fontSize: 18 }}>@{username ?? "—"}</Body>
            {canChange && (
              <Tap onPress={() => { setDraft(username ?? ""); setEditing(true); setUErr(null); }} style={{ height: 40, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: c.line }}>
                <Body weight="medium" style={{ fontSize: 14 }}>{t("settings.edit")}</Body>
              </Tap>
            )}
          </View>
          <Body muted style={{ fontSize: 13 }}>
            {canChange ? t("u.rules").replace("{days}", "30") : t("u.cooldown").replace("{date}", fmtDate(nextUsernameChange!))}
          </Body>
          </>
        ) : (
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: row, alignItems: "center", gap: 8, height: 52, paddingHorizontal: 16, borderRadius: 26, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
              <Body muted>@</Body>
              <TextInput value={draft} onChangeText={(v) => setDraft(v.replace(/\s/g, "").slice(0, 20))} autoFocus autoCapitalize="none" autoCorrect={false}
                maxLength={20} onSubmitEditing={saveName} accessibilityLabel={t("settings.profile")}
                style={{ flex: 1, fontFamily: textFont("medium"), fontSize: 16, color: c.text, textAlign: "left", writingDirection: "ltr" }} />
              {saving && <ActivityIndicator color={c.accent} />}
            </View>
            <Body muted style={{ fontSize: 13 }}>{t("u.rules").replace("{days}", "30")}</Body>
            <Body style={{ fontSize: 13, color: c.accentText }}>{t("u.next").replace("{date}", fmtDate(new Date(Date.now() + 30 * 86400e3).toISOString()))}</Body>
            {uErr && <Body style={{ fontSize: 13, color: c.bad }}>{uErr}</Body>}
            <View style={{ flexDirection: row, gap: 8 }}>
              <Chip label={t("settings.save")} active onPress={saveName} />
              <Chip label={t("settings.cancel")} onPress={() => { setEditing(false); setUErr(null); }} />
            </View>
          </View>
        )}
      </View>

      <View style={{ gap: 10 }}>
        <Label>{t("settings.region")}</Label>
        <View style={{ flexDirection: row, flexWrap: "wrap", gap: 8 }}>
          <Chip label={t("country.DE")} active={prefs.region === "DE"} onPress={() => setPrefs({ region: "DE", city: prefs.region === "DE" ? prefs.city : null, regionConfirmed: true })} />
          <Chip label={t("country.PK")} active={prefs.region === "PK"} onPress={() => setPrefs({ region: "PK", city: prefs.region === "PK" ? prefs.city : null, regionConfirmed: true })} />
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

      <View style={{ gap: 10 }}>
        <Label>{t("d.always")}</Label>
        <View style={{ flexDirection: row, gap: 8 }}>
          <Chip label={t("d.add")} active={prefs.askDetails !== false} onPress={() => setPrefs({ askDetails: true })} />
          <Chip label={t("d.best")} active={prefs.askDetails === false} onPress={() => setPrefs({ askDetails: false })} />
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
