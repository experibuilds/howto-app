import * as Haptics from "expo-haptics";
import { Pressable, Text, View, type PressableProps, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { useApp } from "@/lib/app-context";
import { fonts } from "@/lib/theme";

const APressable = Animated.createAnimatedComponent(Pressable);

/** Pressable with a springy press-in and a light haptic. Touch target ≥ 44 px. */
export function Tap({ children, style, haptic = true, onPress, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; haptic?: boolean }) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APressable
      {...rest}
      onPressIn={() => { s.value = withSpring(0.96, { damping: 18, stiffness: 300 }); }}
      onPressOut={() => { s.value = withSpring(1, { damping: 14, stiffness: 220 }); }}
      onPress={(e) => { if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress?.(e); }}
      style={[{ minHeight: 44, justifyContent: "center" }, style, anim]}
    >
      {children}
    </APressable>
  );
}

export function Label({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const { c } = useApp();
  return <Text style={[{ fontFamily: fonts.mono, fontSize: 12, letterSpacing: 1.4, textTransform: "uppercase", color: c.muted }, style]}>{children}</Text>;
}

export function Body({ children, style, weight = "regular", muted, numberOfLines }: { children: React.ReactNode; style?: StyleProp<TextStyle>; weight?: "regular" | "medium" | "semi"; muted?: boolean; numberOfLines?: number }) {
  const { c, rtl, textFont } = useApp();
  return (
    <Text numberOfLines={numberOfLines} style={[{ fontFamily: textFont(weight), fontSize: 15, lineHeight: rtl ? 30 : 21, color: muted ? c.muted : c.text, writingDirection: rtl ? "rtl" : "ltr", textAlign: rtl ? "right" : "left" }, style]}>
      {children}
    </Text>
  );
}

export function Display({ children, style, numberOfLines }: { children: React.ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const { c, rtl, prefs } = useApp();
  const urdu = prefs.lang === "ur";
  return (
    <Text numberOfLines={numberOfLines} style={[{ fontFamily: urdu ? fonts.urduBold : fonts.display, fontSize: 26, lineHeight: urdu ? 46 : 28, letterSpacing: urdu ? 0 : -0.5, color: c.text, writingDirection: rtl ? "rtl" : "ltr", textAlign: rtl ? "right" : "left" }, style]}>
      {children}
    </Text>
  );
}

export function Mono({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const { c } = useApp();
  return <Text style={[{ fontFamily: fonts.monoSemi, color: c.text }, style]}>{children}</Text>;
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const { c, textFont } = useApp();
  return (
    <Tap onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }}
      style={{ minHeight: 38, paddingHorizontal: 14, borderRadius: 19, borderWidth: 1, borderColor: active ? c.accent : c.line, backgroundColor: active ? c.accent : "transparent" }}>
      <Text style={{ fontFamily: textFont("medium"), fontSize: 14, color: active ? c.onAccent : c.text }}>{label}</Text>
    </Tap>
  );
}

export function Mark({ size = 28 }: { size?: number }) {
  const { c } = useApp();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: c.text, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: size * 0.36, height: size * 0.36, borderRadius: size, backgroundColor: c.accent }} />
    </View>
  );
}

export function Icon({ name, color, size = 20 }: { name: "arrow" | "back" | "pin" | "close" | "external" | "check" | "settings"; color: string; size?: number }) {
  const paths: Record<string, string> = {
    arrow: "M5 12h14M13 6l6 6-6 6",
    back: "M15 6l-6 6 6 6",
    close: "M6 6l12 12M18 6L6 18",
    external: "M7 17L17 7M9 7h8v8",
    check: "M5 12l5 5 9-10",
    pin: "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z",
    settings: "M4 7h10M18 7h2M4 17h4M12 17h8",
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={paths[name]} />
      {name === "pin" && <Circle cx="12" cy="9.5" r="2.5" />}
      {name === "settings" && <><Circle cx="16" cy="7" r="2" /><Circle cx="10" cy="17" r="2" /></>}
    </Svg>
  );
}
