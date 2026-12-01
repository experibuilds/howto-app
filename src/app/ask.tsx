import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, ScrollView, TextInput, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnswerCard } from "@/components/answer-card";
import { DetailsSheet } from "@/components/details-sheet";
import { Searching } from "@/components/searching";
import { Body, Chip, Display, Icon, Tap } from "@/components/ui";
import { ApiError, ask, feedback, refine, type AskResponse, type Option, type RefineQuestion } from "@/lib/api";
import { useApp } from "@/lib/app-context";
import { fonts } from "@/lib/theme";

type State =
  | { kind: "choose" }
  | { kind: "refining" }
  | { kind: "refine"; questions: RefineQuestion[] }
  | { kind: "loading" }
  | { kind: "answer"; res: AskResponse }
  | { kind: "clarify"; res: AskResponse }
  | { kind: "empty"; res: AskResponse }
  | { kind: "error"; message: string; limit: boolean };

export default function Ask() {
  const { q, h } = useLocalSearchParams<{ q?: string; h?: string }>();
  const { c, t, prefs, rtl, history, addHistory, textFont, pingHistoryOpen } = useApp();
  const saved = h ? history.find((x) => x.id === h) : undefined;
  const query = saved?.query ?? String(q ?? "");
  const [fromHistory, setFromHistory] = useState(!!saved);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [index, setIndex] = useState(0);
  const [details, setDetails] = useState<Option | null>(null);
  const [clarification, setClarification] = useState("");
  const [fb, setFb] = useState<"idle" | "better" | "sent">("idle");
  const [better, setBetter] = useState("");
  const [picks, setPicks] = useState<Record<string, string>>({});
  const asked = useRef(false);
  const cardW = width - 32;

  const run = useCallback(async (extra?: string) => {
    setState({ kind: "loading" });
    setIndex(0);
    setFb("idle");
    setFromHistory(false);
    try {
      const res = await ask({ query, clarification: extra, region: prefs.region, city: prefs.city ?? undefined, lang: prefs.lang });
      if (res.status === "clarify") setState({ kind: "clarify", res });
      else if (res.status === "answer" && res.pick) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setState({ kind: "answer", res });
        addHistory(query, res);
      } else setState({ kind: "empty", res });
    } catch (e) {
      const limit = e instanceof ApiError && e.status === 429;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setState({ kind: "error", message: limit ? t("err.limit") : t("err.generic"), limit });
    }
  }, [query, prefs, addHistory, t]);

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    if (saved) {
      setState({ kind: "answer", res: saved.res }); // saved answer: shown from the phone, no engine call
      pingHistoryOpen(); // counts a free reopen for the portal; no content, never an AI request
    }
    else if (prefs.askDetails === false) run();
    else setState({ kind: "choose" }); // optional: best overall, or 1–3 quick questions that fit this request
  }, [run, saved, pingHistoryOpen, prefs.askDetails]);

  const addDetails = async () => {
    setState({ kind: "refining" });
    try {
      const r = await refine({ query, region: prefs.region, city: prefs.city ?? undefined, lang: prefs.lang });
      if (r.questions.length) { setPicks({}); setState({ kind: "refine", questions: r.questions }); }
      else run();
    } catch {
      run(); // the optional step never blocks a search
    }
  };

  const searchWithDetails = (questions: RefineQuestion[]) => {
    const parts = questions.filter((qq) => picks[qq.id]).map((qq) => `${qq.question.replace(/[?؟]\s*$/, "")}: ${picks[qq.id]}`);
    run(parts.length ? parts.join("; ").slice(0, 300) : undefined);
  };

  const res = state.kind === "answer" ? state.res : null;
  const options = res ? [res.pick!, ...res.alternatives] : [];

  const open = async (o: Option) => {
    if (res?.query_id) feedback({ query_id: res.query_id, rank: o.rank, kind: "opened" }).catch(() => {});
    await WebBrowser.openBrowserAsync(o.url, { toolbarColor: c.ground, controlsColor: c.accent });
  };

  const sendFeedback = async (kind: "acted" | "know_better") => {
    if (!res?.query_id) return;
    const o = options[index];
    const isUrl = /^https?:\/\/\S+$/i.test(better.trim());
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setFb("sent");
    feedback({ query_id: res.query_id, rank: o?.rank, kind, ...(kind === "know_better" ? (isUrl ? { better_url: better.trim() } : { note: better.trim().slice(0, 500) }) : {}) }).catch(() => {});
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / cardW);
    if (i !== index) {
      setIndex(i);
      Haptics.selectionAsync();
    }
  };

  const row = rtl ? "row-reverse" : "row";

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.ground }}>
      <View style={{ flex: 1, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12, paddingHorizontal: 16, gap: 14 }}>
        <View style={{ flexDirection: row, alignItems: "center", gap: 8 }}>
          <Tap onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" style={{ width: 44, alignItems: "center", transform: [{ scaleX: rtl ? -1 : 1 }] }}>
            <Icon name="back" color={c.text} size={22} />
          </Tap>
          <View style={{ flex: 1, height: 48, borderRadius: 24, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, justifyContent: "center", paddingHorizontal: 16 }}>
            <Body numberOfLines={1} weight="medium">{query}</Body>
          </View>
          {fromHistory && (
            <Tap onPress={() => run()} accessibilityRole="button" accessibilityLabel={t("history.refresh")}
              style={{ height: 48, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
              <Body weight="semi" style={{ fontSize: 13 }}>{t("history.refresh")}</Body>
            </Tap>
          )}
        </View>

        {state.kind === "choose" && (
          <Animated.View entering={FadeInDown} style={{ flex: 1, justifyContent: "center", gap: 14, paddingHorizontal: 4 }}>
            <Display style={{ fontSize: prefs.lang === "ur" ? 26 : 30, lineHeight: prefs.lang === "ur" ? 50 : 34 }}>{t("d.title")}</Display>
            <Tap onPress={() => run()} accessibilityRole="button"
              style={{ alignItems: rtl ? "flex-end" : "flex-start", justifyContent: "center", gap: 4, minHeight: 84, paddingHorizontal: 22, borderRadius: 28, backgroundColor: c.accent }}>
              <Body weight="semi" style={{ fontSize: 18, color: c.onAccent }}>{t("d.best")}</Body>
              <Body style={{ fontSize: 13, color: c.onAccent, opacity: 0.75 }}>{t("d.bestSub")}</Body>
            </Tap>
            <Tap onPress={addDetails} accessibilityRole="button"
              style={{ alignItems: rtl ? "flex-end" : "flex-start", justifyContent: "center", gap: 4, minHeight: 84, paddingHorizontal: 22, borderRadius: 28, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
              <Body weight="semi" style={{ fontSize: 18 }}>{t("d.add")}</Body>
              <Body muted style={{ fontSize: 13 }}>{t("d.addSub")}</Body>
            </Tap>
          </Animated.View>
        )}

        {state.kind === "refining" && (
          <Animated.View entering={FadeIn} style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 12 }}>
            <ActivityIndicator color={c.accent} />
            <Body muted>{t("d.loading")}</Body>
          </Animated.View>
        )}

        {state.kind === "refine" && (
          <Animated.View entering={FadeInDown} style={{ flex: 1, gap: 12 }}>
            <ScrollView contentContainerStyle={{ gap: 22, paddingHorizontal: 4, paddingVertical: 8 }} keyboardShouldPersistTaps="handled">
              {state.questions.map((qq) => (
                <View key={qq.id} style={{ gap: 10 }}>
                  <Body weight="semi" style={{ fontSize: 16 }}>{qq.question}</Body>
                  <View style={{ flexDirection: row, flexWrap: "wrap", gap: 8 }}>
                    {qq.options.map((o) => (
                      <Chip key={o} label={o} active={picks[qq.id] === o}
                        onPress={() => { Haptics.selectionAsync(); setPicks((p) => ({ ...p, [qq.id]: p[qq.id] === o ? "" : o })); }} />
                    ))}
                  </View>
                </View>
              ))}
            </ScrollView>
            <View style={{ flexDirection: row, gap: 10 }}>
              <Tap onPress={() => searchWithDetails(state.questions)} accessibilityRole="button"
                style={{ flex: 1, height: 56, borderRadius: 28, backgroundColor: c.accent }}>
                <Body weight="semi" style={{ fontSize: 17, color: c.onAccent }}>{t("d.search")}</Body>
              </Tap>
              <Tap onPress={() => run()} accessibilityRole="button"
                style={{ height: 56, paddingHorizontal: 22, borderRadius: 28, borderWidth: 1, borderColor: c.line }}>
                <Body weight="medium">{t("d.skip")}</Body>
              </Tap>
            </View>
          </Animated.View>
        )}

        {state.kind === "loading" && <Animated.View entering={FadeIn} style={{ flex: 1, paddingHorizontal: 4 }}><Searching /></Animated.View>}

        {state.kind === "error" && (
          <Animated.View entering={FadeInDown} style={{ flex: 1, justifyContent: "center", gap: 18, paddingHorizontal: 8 }}>
            <Display>{state.message}</Display>
            {!state.limit && (
              <Tap onPress={() => run()} style={{ alignSelf: rtl ? "flex-end" : "flex-start", height: 48, paddingHorizontal: 22, borderRadius: 24, backgroundColor: c.accent }}>
                <Body weight="semi" style={{ color: c.onAccent }}>{t("retry")}</Body>
              </Tap>
            )}
          </Animated.View>
        )}

        {state.kind === "empty" && (
          <Animated.View entering={FadeInDown} style={{ flex: 1, justifyContent: "center", gap: 12, paddingHorizontal: 8 }}>
            <Display>{t("err.none")}</Display>
            <Body muted>{t("answer.for")} {t(`country.${state.res.region}`)}{state.res.city ? ` · ${state.res.city}` : ""}</Body>
          </Animated.View>
        )}

        {state.kind === "clarify" && (
          <Animated.View entering={FadeInDown} style={{ flex: 1, justifyContent: "center", gap: 18, paddingHorizontal: 8 }}>
            <Display>{state.res.clarifying_question}</Display>
            <View style={{ flexDirection: row, alignItems: "center", gap: 10, height: 60, paddingHorizontal: 18, borderRadius: 30, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
              <TextInput autoFocus value={clarification} onChangeText={setClarification} onSubmitEditing={() => clarification.trim() && run(clarification.trim())}
                returnKeyType="send" maxLength={300} accessibilityLabel="Your answer"
                style={{ flex: 1, fontFamily: textFont("medium"), fontSize: 17, color: c.text, textAlign: rtl ? "right" : "left" }} placeholderTextColor={c.muted} />
              <Tap onPress={() => clarification.trim() && run(clarification.trim())} accessibilityLabel={t("clarify.send")}
                style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.accent, alignItems: "center", transform: [{ scaleX: rtl ? -1 : 1 }] }}>
                <Icon name="arrow" color={c.onAccent} />
              </Tap>
            </View>
          </Animated.View>
        )}

        {res && (
          <Animated.View entering={FadeInDown.springify().damping(18)} style={{ flex: 1, gap: 12 }}>
            <View style={{ flexDirection: row, alignItems: "center", gap: 6, paddingHorizontal: 6 }}>
              <Icon name="pin" color={c.accent} size={14} />
              <Body muted style={{ fontSize: 13 }}>
                {t("answer.for")} {t(`country.${res.region}`)}{res.city ? ` · ${res.city}` : ""}
              </Body>
            </View>
            <FlatList
              data={rtl ? [...options].reverse() : options}
              inverted={false}
              horizontal
              pagingEnabled={false}
              snapToInterval={cardW}
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={onScrollEnd}
              keyExtractor={(o) => o.url}
              style={{ flexGrow: 0, marginHorizontal: -4 }}
              renderItem={({ item }) => (
                <AnswerCard option={item} median={res.local_median_price} isPick={item.rank === 1} width={cardW + 8 - 8}
                  onOpen={() => open(item)} onDetails={() => setDetails(item)} />
              )}
            />

            {options.length > 1 && (
              <View style={{ flexDirection: row, justifyContent: "center", alignItems: "center", gap: 8 }}>
                {options.map((o, i) => (
                  <View key={o.url} style={{ width: i === index ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === index ? (i === 0 ? c.accent : c.alt) : c.line }} />
                ))}
                <Body muted style={{ fontSize: 13, marginHorizontal: 6 }}>{t("answer.swipe")}</Body>
              </View>
            )}

            <View style={{ marginTop: "auto" }}>
              {fb === "idle" && (
                <View style={{ flexDirection: row, justifyContent: "center", alignItems: "center", gap: 4 }}>
                  <Body muted style={{ fontSize: 14 }}>{t("feedback.ask")}</Body>
                  <Tap onPress={() => sendFeedback("acted")} style={{ paddingHorizontal: 10 }}><Body weight="semi" style={{ fontSize: 14 }}>{t("feedback.acted")}</Body></Tap>
                  <Body muted>·</Body>
                  <Tap onPress={() => setFb("better")} style={{ paddingHorizontal: 10 }}><Body weight="semi" style={{ fontSize: 14 }}>{t("feedback.better")}</Body></Tap>
                </View>
              )}
              {fb === "better" && (
                <View style={{ flexDirection: row, alignItems: "center", gap: 10, minHeight: 56, paddingHorizontal: 16, borderRadius: 28, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
                  <TextInput autoFocus value={better} onChangeText={setBetter} placeholder={t("feedback.pasteLink")} placeholderTextColor={c.muted} maxLength={500}
                    autoCapitalize="none" accessibilityLabel={t("feedback.pasteLink")}
                    style={{ flex: 1, fontFamily: textFont(), fontSize: 15, color: c.text, textAlign: rtl ? "right" : "left" }} />
                  <Tap onPress={() => better.trim() && sendFeedback("know_better")} style={{ paddingHorizontal: 14, height: 40, borderRadius: 20, backgroundColor: c.accent }}>
                    <Body weight="semi" style={{ color: c.onAccent, fontFamily: fonts.bodySemi }}>{t("feedback.send")}</Body>
                  </Tap>
                </View>
              )}
              {fb === "sent" && <Animated.View entering={FadeIn}><Body muted style={{ textAlign: "center" }}>{t("feedback.thanks")}</Body></Animated.View>}
            </View>
          </Animated.View>
        )}
      </View>
      <DetailsSheet option={details} compared={res?.compared ?? 0} onClose={() => setDetails(null)} />
    </KeyboardAvoidingView>
  );
}
