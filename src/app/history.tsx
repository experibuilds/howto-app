import { router } from "expo-router";
import { Alert, FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HistoryRow } from "@/components/history-row";
import { Body, Display, Icon, Tap } from "@/components/ui";
import { useApp } from "@/lib/app-context";

export default function History() {
  const { c, t, rtl, history, clearHistory } = useApp();
  const insets = useSafeAreaInsets();
  const row = rtl ? "row-reverse" : "row";

  const confirmClear = () =>
    Alert.alert(t("history.clear"), "", [
      { text: "Cancel", style: "cancel" },
      { text: t("history.clear"), style: "destructive", onPress: clearHistory },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: c.ground, paddingTop: insets.top + 8 }}>
      <View style={{ flexDirection: row, alignItems: "center", gap: 8, paddingHorizontal: 16, marginBottom: 12 }}>
        <Tap onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" style={{ width: 44, alignItems: "center", transform: [{ scaleX: rtl ? -1 : 1 }] }}>
          <Icon name="back" color={c.text} size={22} />
        </Tap>
        <Display style={{ flex: 1, fontSize: 28 }}>{t("history.title")}</Display>
      </View>
      <FlatList
        data={history}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24, gap: 10, flexGrow: 1 }}
        renderItem={({ item }) => <HistoryRow item={item} />}
        ListEmptyComponent={<Body muted style={{ marginTop: 40, textAlign: "center" }}>{t("history.empty")}</Body>}
        ListFooterComponent={history.length ? (
          <Tap onPress={confirmClear} style={{ marginTop: 18, height: 44, paddingHorizontal: 18, borderRadius: 22, borderWidth: 1, borderColor: c.line, alignSelf: "center" }}>
            <Body weight="medium" muted>{t("history.clear")}</Body>
          </Tap>
        ) : undefined}
      />
    </View>
  );
}
