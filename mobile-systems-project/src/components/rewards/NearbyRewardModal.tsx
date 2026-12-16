import React, { useEffect, useState } from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";

import type { RewardPoint } from "../../types/reward";
import type { ChestInteractionType } from "../../types/reward";

import { DEMO_REWARDS } from "../../data/demoRewards";

import ChestInteraction from "./chest/ChestInteraction";
import ChestOpeningAnimation from "./chest/ChestOpeningAnimation";
import RewardReveal from "./RewardReveal";

type Props = {
  point: RewardPoint | null;
  onClose: () => void;
};

type Stage = "challenge" | "opening" | "rewards";

const INTERACTION_TYPES: ChestInteractionType[] = ["tap", "key"];

export default function NearbyRewardModal({ point, onClose }: Props) {
  const [stage, setStage] = useState<Stage>("challenge");

  const [interactionType, setInteractionType] =
    useState<ChestInteractionType>("tap");

  useEffect(() => {
    if (point) {
      setStage("challenge");

      const randomIndex = Math.floor(Math.random() * INTERACTION_TYPES.length);

      setInteractionType(INTERACTION_TYPES[randomIndex]);
    }
  }, [point?.id]);

  const handleUnlock = () => {
    setStage("opening");
  };

  const handleOpeningComplete = () => {
    setStage("rewards");
  };

  if (!point) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={!!point}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          {stage === "challenge" && (
            <>
              <Text style={styles.eyebrow}>TREASURE DISCOVERED</Text>

              <Text style={styles.title}>{point.name}</Text>

              <Text style={styles.description}>
                A mysterious treasure chest has been found. Unlock it to
                discover what's inside!
              </Text>

              <ChestInteraction
                key={`${point.id}-${interactionType}`}
                type={interactionType}
                onUnlock={handleUnlock}
              />
            </>
          )}

          {stage === "opening" && (
            <>
              <Text style={styles.eyebrow}>UNLOCKING TREASURE</Text>

              <ChestOpeningAnimation onComplete={handleOpeningComplete} />
            </>
          )}

          {stage === "rewards" && (
            <>
              <RewardReveal rewards={DEMO_REWARDS} />

              <TouchableOpacity style={styles.button} onPress={onClose}>
                <Text style={styles.buttonText}>COLLECT REWARDS</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(8, 8, 25, 0.9)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },

  modal: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#17172F",
    borderRadius: 25,
    padding: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#5146C8",
    overflow: "hidden",
  },

  eyebrow: {
    color: "#A99AFF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    textAlign: "center",
  },

  title: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "800",
    marginTop: 12,
    textAlign: "center",
  },

  description: {
    color: "#B9B5D0",
    textAlign: "center",
    fontSize: 14,
    marginTop: 12,
    lineHeight: 21,
  },

  button: {
    width: "100%",
    backgroundColor: "#6654D9",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 22,
  },

  buttonText: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 15,
    letterSpacing: 1,
  },
});
