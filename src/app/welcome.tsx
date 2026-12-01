import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Body, Chip, Display, Icon, Label, Mark, Tap } from "@/components/ui";
import { ApiError, setUsername, usernameAvailable, type UsernameError } from "@/lib/api";
import { useApp, type Region } from "@/lib/app-context";
import { localProblem, suggestUsername } from "@/lib/username";

const USERNAME_DAYS = 30; // portal setting username_change_days; shown as a hint only, the server enforces it

type Check = { state: "idle" | "checking" | "free" | "bad"; reason?: UsernameError | "offline" };

/** First launch (#9 + B1): pick a private username and confirm the country, in one screen, under 5 seconds. */
export default function Welcome() {
  const { c, t, rtl, textFont, prefs, setPrefs, phoneRegion, username, setUsernameLocal } = useApp();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(username ?? suggestUsername());
  const [region, setRegion] = useState<Region>(prefs.regionConfirmed ? prefs.region : phoneRegion);
  const [pickCountry, setPickCountry] = useState(false);
  const [check, setCheck] = useState<Check>({ state: "idle" });
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const row = rtl ? "row-reverse" : "row";

  // live availability, debounced; local rules first so typos never hit the server
  useEffect(() => {
    if (username && name === username) { setCheck({ state: "free" }); return; }
    const local = localProblem(name);
    if (local) { setCheck({ state: "bad", reason: local }); return; }
    const my = ++seq.current;
    setCheck({ state: "checking" });
    const id = setTimeout(async () => {
      try {
        const r = await usernameAvailable(name.trim());
        if (my === seq.current) setCheck(r.available ? { state: "free" } : { state: "bad", reason: r.reason ?? "taken" });
      } catch {
        if (my === seq.current) setCheck({ state: "idle" }); // offline: let Continue try
      }
    }, 350);
    return () => clearTimeout(id);
  }, [name, username]);

  const go = async () => {
    if (busy || check.state === "bad" || check.state === "checking") return;
    setBusy(true);
    try {
      if (name !== username) {
        const r = await setUsername(name.trim());
        if (!r.ok) {
          setCheck({ state: "bad", reason: r.error ?? "taken" });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          return;
        }
        setUsernameLocal(r.username ?? name.trim(), r.next_change_at ?? null);
      }
      setPrefs({ region, city: region === prefs.region ? prefs.city : null, regionConfirmed: true });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/");
    } catch (e) {
      setCheck({ state: "bad", reason: e instanceof ApiError && e.status === 429 ? "taken" : "offline" });
    } finally {
      setBusy(false);
    }
  };

  const hint = check.state === "checking" ? t("u.checking")
    : check.state === "free" ? t("u.free")
    : check.state === "bad" ? t(check.reason === "offline" ? "u.offline" : `u.${check.reason}`)
    : " ";
  const hintColor = check.state === "free" ? c.accentText : check.state === "bad" ? c.bad : c.muted;

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.ground }}>
      <ScrollView keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 28, paddingBottom: insets.bottom + 20, paddingHorizontal: 20, gap: 28, justifyContent: "center" }}>
        <Animated.View entering={FadeInDown.duration(420)} style={{ gap: 12 }}>
          <Mark size={34} />
          <Display style={{ fontSize: prefs.lang === "ur" ? 30 : 38, lineHeight: prefs.lang === "ur" ? 56 : 40, letterSpacing: prefs.lang === "ur" ? 0 : -1.2 }}>
            {t("welcome.title")}
          </Display>
          <Body muted>{t("welcome.sub")}</Body>
          <Body muted style={{ fontSize: 13 }}>{t("u.rules").replace("{days}", String(USERNAME_DAYS))}</Body>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).duration(420)} style={{ gap: 8 }}>
          <View style={{ flexDirection: row, alignItems: "center", gap: 10, height: 64, paddingHorizontal: 20, borderRadius: 32, backgroundColor: c.text }}>
            <Text style={{ fontFamily: textFont("medium"), fontSize: 18, color: c.ground, opacity: 0.5 }}>@</Text>
            <TextInput value={name} onChangeText={(v) => setName(v.replace(/\s/g, "").slice(0, 20))} onSubmitEditing={go}
              autoCapitalize="none" autoCorrect={false} spellCheck={false} returnKeyType="done" maxLength={20}
              accessibilityLabel={t("welcome.title")}
              style={{ flex: 1, fontFamily: textFont("medium"), fontSize: 18, color: c.ground, textAlign: "left", writingDirection: "ltr" }} />
            {check.state === "checking" ? <ActivityIndicator color={c.ground} />
              : check.state === "free" ? <Icon name="check" color={c.accent} /> : null}
          </View>
          <View style={{ flexDirection: row, justifyContent: "space-between", alignItems: "center", minHeight: 32 }}>
            <Body style={{ fontSize: 13, color: hintColor, flex: 1 }}>{hint}</Body>
            <Tap onPress={() => setName(suggestUsername())} accessibilityRole="button" style={{ height: 32, paddingHorizontal: 8 }}>
              <Body weight="semi" style={{ fontSize: 13, color: c.accentText }}>{t("welcome.shuffle")}</Body>
            </Tap>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(160).duration(420)} style={{ gap: 10 }}>
          <Label>{t("welcome.where")}</Label>
          <Tap onPress={() => setPickCountry((v) => !v)} accessibilityRole="button" accessibilityLabel={`${t("welcome.where")} ${t(`country.${region}`)}`}
            style={{ flexDirection: row, alignItems: "center", justifyContent: "space-between", height: 56, paddingHorizontal: 18, borderRadius: 28, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
            <View style={{ flexDirection: row, alignItems: "center", gap: 10 }}>
              <Icon name="pin" color={c.accent} size={18} />
              <Body weight="semi" style={{ fontSize: 17 }}>{t(`country.${region}`)}</Body>
            </View>
            <Text style={{ color: c.muted, fontSize: 14 }}>{pickCountry ? "▴" : "▾"}</Text>
          </Tap>
          {pickCountry && (
            <View style={{ flexDirection: row, gap: 8 }}>
              {(["DE", "PK"] as Region[]).map((r) => (
                <Chip key={r} label={t(`country.${r}`)} active={region === r} onPress={() => { setRegion(r); setPickCountry(false); }} />
              ))}
            </View>
          )}
          <Body muted style={{ fontSize: 13 }}>{t("welcome.whereHint")}</Body>
        </Animated.View>

        <Tap onPress={go} accessibilityRole="button" accessibilityState={{ disabled: check.state !== "free" && check.state !== "idle" }}
          style={{ height: 56, borderRadius: 28, backgroundColor: c.accent, alignItems: "center", justifyContent: "center",
            opacity: check.state === "bad" || check.state === "checking" || busy ? 0.5 : 1 }}>
          {busy ? <ActivityIndicator color={c.onAccent} /> : <Body weight="semi" style={{ fontSize: 17, color: c.onAccent }}>{t("welcome.go")}</Body>}
        </Tap>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
