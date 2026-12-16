import React, { Ref } from "react";
import { View, Text, Animated, StyleSheet } from "react-native";

type Props = {
  showLock?: boolean;
  lockRef?: Ref<React.ComponentRef<View>>;
  lockShake?: Animated.Value;
};

export default function ChestVisual({
  showLock = true,
  lockRef,
  lockShake,
}: Props) {
  const lockTranslateX = lockShake?.interpolate({
    inputRange: [-1, 1],
    outputRange: [-8, 8],
  });

  return (
    <View style={styles.container}>
      <View style={styles.lid}>
        <View style={styles.lidBand} />
      </View>

      <View style={styles.body}>
        <View style={styles.bodyBand} />
        <View style={styles.bodyDecoration} />
        <View style={styles.bodyBandRight} />
      </View>

      {showLock && (
        <View
          ref={lockRef}
          collapsable={false}
          pointerEvents="none"
          style={styles.lockPosition}
        >
          <Animated.View
            style={[
              styles.lock,
              lockTranslateX
                ? {
                    transform: [{ translateX: lockTranslateX }],
                  }
                : undefined,
            ]}
          >
            <Text style={styles.lockIcon}>🔒</Text>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 220,
    height: 155,
    alignItems: "center",
    justifyContent: "flex-end",
  },

  lid: {
    width: 220,
    height: 48,
    backgroundColor: "#B97832",
    borderWidth: 3,
    borderColor: "#E5AF58",
    borderRadius: 18,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    marginBottom: 3,
    overflow: "hidden",
    justifyContent: "center",
  },

  lidBand: {
    width: 22,
    height: "100%",
    backgroundColor: "#E5BC63",
    alignSelf: "center",
  },

  body: {
    width: 210,
    height: 95,
    backgroundColor: "#8B4F27",
    borderWidth: 3,
    borderColor: "#DDA14C",
    borderRadius: 9,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },

  bodyBand: {
    position: "absolute",
    left: 28,
    width: 16,
    height: "100%",
    backgroundColor: "#DDA14C",
  },

  bodyBandRight: {
    position: "absolute",
    right: 28,
    width: 16,
    height: "100%",
    backgroundColor: "#DDA14C",
  },

  bodyDecoration: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 4,
    borderColor: "#F4D27D",
    backgroundColor: "#A66B36",
  },

  lockPosition: {
    position: "absolute",
    top: 80,
    alignSelf: "center",
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },

  lock: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
    borderWidth: 0,
  },

  lockIcon: {
    fontSize: 30,
  },
});
