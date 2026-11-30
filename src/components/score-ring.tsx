import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import Animated, { Easing, runOnJS, useAnimatedProps, useAnimatedReaction, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { Text, View } from "react-native";
import { fonts } from "@/lib/theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const R = 42;
const C = 2 * Math.PI * R;

/** Signature element: fills like a gauge, light tick per 10 points, soft success at the end. */
export function ScoreRing({ score, size = 76, color, track, textColor, animate = true }: {
  score: number; size?: number; color: string; track: string; textColor: string; animate?: boolean;
}) {
  const p = useSharedValue(animate ? 0 : score / 100);
  const lastTick = useSharedValue(0);

  useEffect(() => {
    p.value = animate ? 0 : score / 100;
    if (animate) p.value = withTiming(score / 100, { duration: 1400, easing: Easing.bezier(0.2, 0.9, 0.2, 1) });
  }, [score, animate, p]);

  useAnimatedReaction(
    () => Math.floor(p.value * 10),
    (tick, prev) => {
      if (animate && prev !== null && tick > prev && tick > lastTick.value) {
        lastTick.value = tick;
        runOnJS(Haptics.selectionAsync)();
      }
    },
  );

  const props = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - p.value) }));

  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel={`Score ${score} of 100`}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle cx="50" cy="50" r={R} stroke={track} strokeWidth={10} fill="none" />
        <AnimatedCircle cx="50" cy="50" r={R} stroke={color} strokeWidth={10} fill="none" strokeLinecap="round"
          strokeDasharray={`${C} ${C}`} animatedProps={props} transform="rotate(-90 50 50)" />
      </Svg>
      <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontFamily: fonts.monoSemi, fontSize: size * 0.3, color: textColor }}>{score}</Text>
      </View>
    </View>
  );
}
