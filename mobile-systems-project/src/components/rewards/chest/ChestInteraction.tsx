import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  Pressable,
  Animated,
  PanResponder,
  StyleSheet,
  Vibration,
} from "react-native";

import type { ChestInteractionType } from "../../../types/reward";
import ChestVisual from "./ChestVisual";

type Props = {
  type: ChestInteractionType;
  onUnlock: () => void;
};

type ViewRef = React.ComponentRef<typeof View>;

const HIT_TOLERANCE = 30;
const TAPS_REQUIRED = 3;
const FAILS_BEFORE_SKIP = 3;

export default function ChestInteraction({ type, onUnlock }: Props) {
  const [tapCount, setTapCount] = useState(0);
  const [showSkip, setShowSkip] = useState(false);

  const completed = useRef(false);

  const tapCountRef = useRef(0);
  const failsRef = useRef(0);

  const lockRef = useRef<ViewRef>(null);
  const keySlotRef = useRef<ViewRef>(null);

  const keyPosition = useRef(new Animated.ValueXY()).current;

  const bounce = useRef(new Animated.Value(1)).current;
  const lockShake = useRef(new Animated.Value(0)).current;

  const onUnlockRef = useRef(onUnlock);

  useEffect(() => {
    onUnlockRef.current = onUnlock;
  }, [onUnlock]);

  const unlock = useCallback(() => {
    if (completed.current) return;

    completed.current = true;

    Vibration.vibrate(40);
    onUnlockRef.current();
  }, []);

  const registerFail = useCallback(() => {
    Vibration.vibrate(20);

    const wiggle = (to: number) =>
      Animated.timing(lockShake, {
        toValue: to,
        duration: 60,
        useNativeDriver: true,
      });

    Animated.sequence([
      wiggle(1),
      wiggle(-1),
      wiggle(1),
      wiggle(-1),
      wiggle(0),
    ]).start();

    failsRef.current += 1;

    if (failsRef.current >= FAILS_BEFORE_SKIP) {
      setShowSkip(true);
    }
  }, [lockShake]);

  useEffect(() => {
    completed.current = false;

    tapCountRef.current = 0;
    failsRef.current = 0;

    setTapCount(0);
    setShowSkip(false);

    keyPosition.setValue({ x: 0, y: 0 });
    bounce.setValue(1);
    lockShake.setValue(0);
  }, [type, keyPosition, bounce, lockShake]);

  const handleTap = () => {
    if (completed.current) return;

    Vibration.vibrate(10);

    Animated.sequence([
      Animated.timing(bounce, {
        toValue: 0.92,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.spring(bounce, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();

    tapCountRef.current += 1;
    setTapCount(tapCountRef.current);

    if (tapCountRef.current >= TAPS_REQUIRED) {
      unlock();
    }
  };

  const keyResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,

        onPanResponderMove: (_, gesture) => {
          if (completed.current) return;

          keyPosition.setValue({
            x: gesture.dx,
            y: gesture.dy,
          });
        },

        onPanResponderRelease: (_, gesture) => {
          if (completed.current) return;

          const resetKey = () => {
            Animated.spring(keyPosition, {
              toValue: { x: 0, y: 0 },
              useNativeDriver: true,
            }).start();
          };

          if (!lockRef.current || !keySlotRef.current) {
            resetKey();
            return;
          }

          lockRef.current.measureInWindow((lx, ly, lw, lh) => {
            keySlotRef.current?.measureInWindow((sx, sy, sw, sh) => {
              if (completed.current) return;

              const hit =
                gesture.moveX >= lx - HIT_TOLERANCE &&
                gesture.moveX <= lx + lw + HIT_TOLERANCE &&
                gesture.moveY >= ly - HIT_TOLERANCE &&
                gesture.moveY <= ly + lh + HIT_TOLERANCE;

              if (!hit) {
                registerFail();
                resetKey();
                return;
              }

              Animated.spring(keyPosition, {
                toValue: {
                  x: lx + lw / 2 - (sx + sw / 2),
                  y: ly + lh / 2 - (sy + sh / 2),
                },
                overshootClamping: true,
                useNativeDriver: true,
              }).start(() => unlock());
            });
          });
        },
      }),
    [keyPosition, unlock, registerFail],
  );

  return (
    <View style={styles.container}>
      <View collapsable={false} style={styles.chestArea}>
        {type === "tap" ? (
          <Pressable
            onPress={handleTap}
            accessibilityRole="button"
            accessibilityLabel="Tap the chest to unlock it"
          >
            <Animated.View
              style={{
                transform: [{ scale: bounce }],
              }}
            >
              <ChestVisual
                showLock={true}
                lockRef={lockRef}
                lockShake={lockShake}
              />
            </Animated.View>
          </Pressable>
        ) : (
          <ChestVisual
            showLock={true}
            lockRef={lockRef}
            lockShake={lockShake}
          />
        )}

        {type === "key" && (
          <View
            ref={keySlotRef}
            collapsable={false}
            pointerEvents="box-none"
            style={styles.keySlot}
          >
            <Animated.View
              accessibilityLabel="Key. Drag it into the lock"
              {...keyResponder.panHandlers}
              style={[
                styles.key,
                {
                  transform: keyPosition.getTranslateTransform(),
                },
              ]}
            >
              <Text style={styles.keyText}>🗝️</Text>
            </Animated.View>
          </View>
        )}
      </View>

      {type === "tap" && (
        <>
          <Text style={styles.instruction}>
            Tap the chest {TAPS_REQUIRED} times to unlock it
          </Text>

          <Text style={styles.counter}>
            {tapCount} / {TAPS_REQUIRED}
          </Text>
        </>
      )}

      {type === "key" && (
        <Text style={styles.instruction}>Drag the key into the lock</Text>
      )}

      {showSkip && type === "key" && (
        <Pressable
          onPress={unlock}
          accessibilityRole="button"
          accessibilityLabel="Unlock the chest"
          style={styles.skipButton}
        >
          <Text style={styles.skipText}>Can't do this? Tap to unlock</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    width: "100%",
    marginTop: 25,
  },

  chestArea: {
    width: 260,
    height: 220,
    alignItems: "center",
    justifyContent: "center",
  },

  keySlot: {
    position: "absolute",
    left: 0,
    bottom: 0,
    width: 50,
    height: 50,
    zIndex: 20,
    elevation: 10,
  },

  key: {
    width: 50,
    height: 50,
    backgroundColor: "#30285D",
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#B9A6FF",
  },

  keyText: {
    fontSize: 30,
  },

  instruction: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 20,
  },

  counter: {
    color: "#B9A6FF",
    fontSize: 18,
    fontWeight: "800",
    marginTop: 12,
  },

  skipButton: {
    marginTop: 18,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#B9A6FF",
  },

  skipText: {
    color: "#B9A6FF",
    fontSize: 14,
    fontWeight: "600",
  },
});
