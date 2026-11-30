import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { useApp } from "@/lib/app-context";
import { Body, Display, Icon } from "./ui";

const STAGES = [
  { key: "search.understanding", at: 0 },
  { key: "search.checking", at: 1100 },
  { key: "search.comparing", at: 3200 },
  { key: "search.ranking", at: 5600 },
];

/** "The search breathes": thin turning arc, live lines appearing, skeleton with a soft sweep. */
export function Searching() {
  const { c, t, rtl } = useApp();
  const [elapsed, setElapsed] = useState(0);
  const spin = useSharedValue(0);
  const sweep = useSharedValue(0);

  useEffect(() => {
    spin.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1);
    sweep.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.ease) }), -1);
    const started = Date.now();
    const id = setInterval(() => setElapsed(Date.now() - started), 250);
    return () => clearInterval(id);
  }, [spin, sweep]);

  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 360}deg` }] }));
  const sweepStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -200 + sweep.value * 600 }] }));
  const shown = STAGES.filter((s) => elapsed >= s.at);

  return (
    <View style={{ flex: 1, gap: 24 }}>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 16 }}>
        <Animated.View style={spinStyle} accessibilityLabel="Searching">
          <Svg width={44} height={44} viewBox="0 0 44 44">
            <Circle cx="22" cy="22" r="19" stroke={c.line} strokeWidth={3} fill="none" />
            <Path d="M22 3a19 19 0 0 1 19 19" stroke={c.accent} strokeWidth={3} strokeLinecap="round" fill="none" />
          </Svg>
        </Animated.View>
        <Display style={{ flex: 1, fontSize: 24 }}>{t("search.finding")}</Display>
      </View>

      <View style={{ gap: 14 }} accessibilityLiveRegion="polite">
        {shown.map((s, i) => {
          const done = i < shown.length - 1;
          return (
            <Animated.View key={s.key} entering={FadeIn.duration(320)} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 12 }}>
              <View style={{ width: 18, alignItems: "center" }}>
                {done ? <Icon name="check" color={c.good} size={18} /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.accent }} />}
              </View>
              <Body style={{ color: done ? c.text : c.accentText }}>{t(s.key)}</Body>
            </Animated.View>
          );
        })}
      </View>

      <View style={{ marginTop: "auto", borderRadius: 28, backgroundColor: c.surface, padding: 22, gap: 14, overflow: "hidden" }}>
        <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, bottom: 0, width: 160, backgroundColor: c.text, opacity: 0.04 }, sweepStyle]} />
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 8, borderColor: c.line }} />
          <View style={{ flex: 1, gap: 8 }}>
            <View style={{ height: 14, width: "70%", borderRadius: 7, backgroundColor: c.line }} />
            <View style={{ height: 22, width: "45%", borderRadius: 8, backgroundColor: c.line }} />
          </View>
        </View>
        <View style={{ height: 120, borderRadius: 18, backgroundColor: c.surface2 }} />
        <View style={{ height: 12, width: "85%", borderRadius: 6, backgroundColor: c.line }} />
        <View style={{ height: 12, width: "60%", borderRadius: 6, backgroundColor: c.line }} />
      </View>
    </View>
  );
}
