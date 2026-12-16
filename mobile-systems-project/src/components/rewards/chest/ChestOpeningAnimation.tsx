import React, { useEffect, useRef } from "react";
import { View, Animated, StyleSheet } from "react-native";

import ChestVisual from "./ChestVisual";

type Props = {
  onComplete: () => void;
};

const PARTICLES = 10;
const COLORS = ["#FFE9A0", "#FFD54A", "#B9A6FF", "#FFFFFF"];

export default function ChestOpeningAnimation({ onComplete }: Props) {
  const shake = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const burst = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const wiggle = (to: number) =>
      Animated.timing(shake, {
        toValue: to,
        duration: 70,
        useNativeDriver: true,
      });

    const animation = Animated.sequence([
      Animated.delay(100),
      Animated.sequence([
        wiggle(1),
        wiggle(-1),
        wiggle(1),
        wiggle(-1),
        wiggle(0),
      ]),
      Animated.parallel([
        Animated.delay(100),
        Animated.timing(burst, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pop, {
          toValue: 1.3,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(100),
          Animated.timing(fade, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]);

    animation.start(({ finished }) => {
      if (finished) onCompleteRef.current();
    });

    return () => animation.stop();
  }, [shake, pop, burst, fade]);

  const rotate = shake.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-4deg", "4deg"],
  });

  return (
    <View style={styles.container}>
      <Animated.View
        style={{
          opacity: fade,
          transform: [{ rotate }, { scale: pop }],
        }}
      >
        <ChestVisual showLock={false} />
      </Animated.View>

      {Array.from({ length: PARTICLES }).map((_, i) => {
        const angle = (i / PARTICLES) * Math.PI * 2;
        const distance = 90 + (i % 3) * 25;

        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={[
              styles.particle,
              {
                backgroundColor: COLORS[i % COLORS.length],
                opacity: burst.interpolate({
                  inputRange: [0, 0.2, 1],
                  outputRange: [0, 1, 0],
                }),
                transform: [
                  {
                    translateX: burst.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, Math.cos(angle) * distance],
                    }),
                  },
                  {
                    translateY: burst.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-20, Math.sin(angle) * distance - 20],
                    }),
                  },
                  {
                    scale: burst.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.4, 1.3],
                    }),
                  },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 240,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  particle: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});
