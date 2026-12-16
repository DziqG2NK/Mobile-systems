import { FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useGame } from "../state/GameContext";
import { ITEM_ASSETS } from "../items/itemAssets";

export default function ItemsScreen() {
  const { items, setEquipped } = useGame();

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={styles.list}
      ListEmptyComponent={<Text style={styles.empty}>No items yet</Text>}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <Image
            source={ITEM_ASSETS[item.asset]}
            style={styles.icon}
            resizeMode="contain"
          />
          <Text style={styles.name}>{item.name}</Text>
          <Pressable
            style={[styles.button, item.equipped && styles.buttonActive]}
            onPress={() => setEquipped(item.id, !item.equipped)}
          >
            <Text style={styles.buttonText}>
              {item.equipped ? "Unequip" : "Equip"}
            </Text>
          </Pressable>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  empty: { textAlign: "center", marginTop: 40, color: "#888" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#f2f2f2",
  },
  icon: { width: 64, height: 64 },
  name: { flex: 1, fontSize: 18, fontWeight: "600" },
  button: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#4a7c59",
  },
  buttonActive: { backgroundColor: "#999" },
  buttonText: { color: "white", fontWeight: "600" },
});