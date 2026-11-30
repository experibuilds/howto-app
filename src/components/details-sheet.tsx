import { Modal, Pressable, ScrollView, View } from "react-native";
import Animated, { FadeIn, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Option } from "@/lib/api";
import { useApp } from "@/lib/app-context";
import { Body, Display, Label, Mono } from "./ui";

const KEYS = ["relevance", "price", "trust", "freshness", "distance", "completeness"] as const;

/** Tap → why + scores: transparent ranking, the comparison count and the next steps. */
export function DetailsSheet({ option, compared, onClose }: { option: Option | null; compared: number; onClose: () => void }) {
  const { c, t, rtl } = useApp();
  const insets = useSafeAreaInsets();
  if (!option) return null;
  const row = rtl ? "row-reverse" : "row";
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(200)} style={{ flex: 1, backgroundColor: "#000000AA" }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close details" />
        <Animated.View entering={SlideInDown.springify().damping(18).stiffness(180)}
          style={{ maxHeight: "82%", borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: c.surface, paddingBottom: insets.bottom + 16 }}>
          <View style={{ alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: c.line, marginVertical: 10 }} />
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, gap: 18 }}>
            <View style={{ flexDirection: row, justifyContent: "space-between", alignItems: "baseline" }}>
              <Display style={{ fontSize: 28 }}>{t("details.why")}</Display>
              <Mono style={{ fontSize: 28, color: c.accentText }}>{option.score}</Mono>
            </View>
            <View style={{ gap: 12 }}>
              {KEYS.map((k) => {
                const v = Math.round((option.metrics[k] ?? 0) * 100);
                return (
                  <View key={k} style={{ gap: 6 }} accessible accessibilityLabel={`${t(`m.${k}`)} ${v} of 100`}>
                    <View style={{ flexDirection: row, justifyContent: "space-between" }}>
                      <Body style={{ fontSize: 14 }}>{t(`m.${k}`)}</Body>
                      <Mono style={{ fontSize: 13, color: c.muted }}>{v}</Mono>
                    </View>
                    <View style={{ height: 6, borderRadius: 3, backgroundColor: c.line, flexDirection: row }}>
                      <View style={{ width: `${v}%`, height: 6, borderRadius: 3, backgroundColor: c.accent }} />
                    </View>
                  </View>
                );
              })}
            </View>
            <View style={{ borderRadius: 18, backgroundColor: c.surface2, padding: 14, gap: 4 }}>
              <Label>{t("details.compared")}</Label>
              <Body><Mono>{compared}</Mono> {t("details.options")} · {option.source}</Body>
            </View>
            {option.steps.length > 0 && (
              <View style={{ gap: 10 }}>
                <Label>{t("details.steps")}</Label>
                {option.steps.map((s, i) => (
                  <View key={i} style={{ flexDirection: row, gap: 10 }}>
                    <Mono style={{ color: c.accentText }}>{i + 1}</Mono>
                    <Body style={{ flex: 1 }}>{s}</Body>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}
