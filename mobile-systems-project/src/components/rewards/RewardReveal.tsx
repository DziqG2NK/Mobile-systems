import React, { useState } from "react";

import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";

import type { Reward } from "../../types/reward";

type Props = {
  rewards: Reward[];
};

const CARD_WIDTH = 250;
const CARD_GAP = 12;
const CARD_STEP = CARD_WIDTH + CARD_GAP;

export default function RewardReveal({ rewards }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / CARD_STEP);

    setActiveIndex(Math.max(0, Math.min(index, rewards.length - 1)));
  };

  if (rewards.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>TREASURE FOUND!</Text>

      <Text style={styles.subtitle}>
        You discovered {rewards.length} rewards!
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={CARD_STEP}
        snapToAlignment="start"
        disableIntervalMomentum={true}
        contentContainerStyle={styles.scrollContent}
        onMomentumScrollEnd={handleScroll}
      >
        {rewards.map((reward) => (
          <View key={reward.id} style={styles.card}>
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>{reward.icon}</Text>
            </View>

            <Text style={styles.rewardName}>{reward.name}</Text>

            <Text style={styles.description}>{reward.description}</Text>

            <View style={styles.amountBadge}>
              <Text style={styles.amount}>
                +{reward.amount} {reward.type.toUpperCase()}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.pagination}>
        {rewards.map((reward, index) => (
          <View
            key={reward.id}
            style={[styles.dot, activeIndex === index && styles.activeDot]}
          />
        ))}
      </View>

      <Text style={styles.counter}>
        {activeIndex + 1} / {rewards.length}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
  },

  title: {
    color: "#F5D76E",
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: 1,
  },

  subtitle: {
    color: "#B9B5D0",
    fontSize: 14,
    marginTop: 8,
    marginBottom: 25,
  },

  scrollContent: {
    paddingHorizontal: 2,
    gap: CARD_GAP,
  },

  card: {
    width: CARD_WIDTH,
    backgroundColor: "#29254B",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#6654D9",
  },

  iconContainer: {
    width: 110,
    height: 110,
    backgroundColor: "#40376D",
    borderRadius: 55,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#A28AFF",
    marginBottom: 18,
  },

  icon: {
    fontSize: 65,
  },

  rewardName: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },

  description: {
    color: "#B9B5D0",
    textAlign: "center",
    fontSize: 13,
    marginTop: 8,
    minHeight: 36,
  },

  amountBadge: {
    marginTop: 18,
    paddingHorizontal: 20,
    paddingVertical: 11,
    backgroundColor: "#5146A0",
    borderRadius: 15,
  },

  amount: {
    color: "#F5D76E",
    fontSize: 18,
    fontWeight: "900",
  },

  pagination: {
    flexDirection: "row",
    gap: 8,
    marginTop: 20,
  },

  dot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: "#55516F",
  },

  activeDot: {
    width: 22,
    backgroundColor: "#A28AFF",
  },

  counter: {
    color: "#B9B5D0",
    fontSize: 12,
    marginTop: 10,
  },
});
