import { useEffect, useRef, useState, useCallback } from "react";
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, View } from "react-native";
import { useGame } from "../state/GameContext";
import { ITEM_ASSETS } from "../items/itemAssets";

const BODY = require("../../assets/sprite/animal/normal_body.png");
const HEAD = require("../../assets/sprite/animal/normal_head.png");
const HEAD_SLEEP = require("../../assets/sprite/animal/sleep_head.png");

const DEFAULT_SIZE = 200;
const TILT_DEG = 13;
const INTERACTION_MS = 1000;
const DAMAGE_MS = 1000;

const SLEEP_AFTER_MS = 8000;
const SLEEP_JITTER_MS = 7000;
const SLEEP_TILT_DEG = -5;

const PIVOT_X = 0.5;
const PIVOT_Y = 0.6;

// Zdarzenie trafienia. Każde nowe trafienie musi mieć nowe `id`,
// dzięki temu dwa takie same ciosy z rzędu też odpalą animację.
export type DamageHit = { id: number; amount: number };

type Props = {
  size?: number;
  /** false = zwierzak nigdy nie zasypia */
  sleepEnabled?: boolean;
  /** false = dotknięcie zwierzaka nic nie robi (bez serduszka) */
  interactive?: boolean;
  /** ustawienie nowego obiektu (z nowym id) pokazuje nad zwierzakiem "-X" */
  damageHit?: DamageHit | null;
};

export function AnimalSprite({
  size = DEFAULT_SIZE,
  sleepEnabled = true,
  interactive = true,
  damageHit = null,
}: Props) {
  const ART_PX = size / 128;
  const BOB_PX = ART_PX * 2;
  const SLEEP_DROP_PX = ART_PX * 2;

  const [interacting, setInteracting] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [damageAmount, setDamageAmount] = useState<number | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const heart = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const sleep = useRef(new Animated.Value(0)).current;
  const zzz = useRef(new Animated.Value(0)).current;
  const damage = useRef(new Animated.Value(0)).current;

  const { items } = useGame();
  const equipped = items.filter((i) => i.equipped);

  useEffect(() => {
    if (interacting || sleeping) {
      bob.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [interacting, sleeping, bob]);

  useEffect(() => {
    if (!sleepEnabled || interacting || sleeping) return;
    const delay = SLEEP_AFTER_MS + Math.random() * SLEEP_JITTER_MS;
    const id = setTimeout(() => setSleeping(true), delay);
    return () => clearTimeout(id);
  }, [sleepEnabled, interacting, sleeping]);

  // Jeśli spanie zostanie wyłączone, budzimy zwierzaka.
  useEffect(() => {
    if (!sleepEnabled) setSleeping(false);
  }, [sleepEnabled]);

  useEffect(() => {
    Animated.timing(sleep, {
      toValue: sleeping ? 1 : 0,
      duration: 600,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [sleeping, sleep]);

  useEffect(() => {
    if (!sleeping) {
      zzz.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(zzz, {
        toValue: 1,
        duration: 2000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [sleeping, zzz]);

  // Efekt obrażeń: odpala się przy każdym nowym trafieniu.
  useEffect(() => {
    if (!damageHit) return;
    setDamageAmount(damageHit.amount);
    damage.setValue(0);
    Animated.timing(damage, {
      toValue: 1,
      duration: DAMAGE_MS,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setDamageAmount(null);
    });
    return () => damage.stopAnimation();
  }, [damageHit, damage]);

  useEffect(() => {
    return () => {
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, []);

  const onPress = useCallback(() => {
    if (!interactive || interacting) return;
    setSleeping(false);
    setInteracting(true);

    heart.setValue(0);
    Animated.timing(heart, {
      toValue: 1,
      duration: INTERACTION_MS,
      useNativeDriver: true,
    }).start();

    timeout.current = setTimeout(() => setInteracting(false), INTERACTION_MS);
  }, [interactive, interacting, heart]);

  const heartStyle = {
    opacity: heart.interpolate({
      inputRange: [0, 0.2, 0.8, 1],
      outputRange: [0, 1, 1, 0],
    }),
    transform: [
      {
        translateY: heart.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -20],
        }),
      },
    ],
  };

  const zzzStyle = {
    opacity: zzz.interpolate({
      inputRange: [0, 0.2, 0.8, 1],
      outputRange: [0, 1, 1, 0],
    }),
    transform: [
      {
        translateY: zzz.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -30],
        }),
      },
      {
        translateX: zzz.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [0, 6, 0],
        }),
      },
      {
        scale: zzz.interpolate({
          inputRange: [0, 1],
          outputRange: [0.7, 1.2],
        }),
      },
    ],
  };

  // Tak samo jak serduszko: leci w górę i znika.
  const damageStyle = {
    opacity: damage.interpolate({
      inputRange: [0, 0.15, 0.7, 1],
      outputRange: [0, 1, 1, 0],
    }),
    transform: [
      {
        translateY: damage.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -30],
        }),
      },
    ],
  };

  const headStyle = {
    transformOrigin: `${PIVOT_X * size}px ${PIVOT_Y * size}px`, // RN 0.73+
    transform: [
      {
        translateY: bob.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -BOB_PX],
        }),
      },
      {
        translateY: sleep.interpolate({
          inputRange: [0, 1],
          outputRange: [0, SLEEP_DROP_PX],
        }),
      },
      {
        rotate: heart.interpolate({
          inputRange: [0, 0.2, 0.8, 1],
          outputRange: ["0deg", `${TILT_DEG}deg`, `${TILT_DEG}deg`, "0deg"],
        }),
      },
      {
        rotate: sleep.interpolate({
          inputRange: [0, 1],
          outputRange: ["0deg", `${SLEEP_TILT_DEG}deg`],
        }),
      },
    ],
  };

  const layer = { width: size, height: size };

  return (
    <Pressable onPress={onPress} disabled={!interactive}>
      <View style={[styles.container, { width: size, height: size, marginTop: size * 0.2 }]}>
        {interacting && (
          <Animated.Text
            style={[styles.heart, { top: -size * 0.175, fontSize: size * 0.2 }, heartStyle]}
          >
            ❤️
          </Animated.Text>
        )}
        {damageAmount !== null && (
          <Animated.Text
            style={[styles.damage, { top: -size * 0.175, fontSize: size * 0.2 }, damageStyle]}
          >
            -{damageAmount}
          </Animated.Text>
        )}
        {sleeping && (
          <Animated.Text style={[styles.zzz, zzzStyle]}>Z z z</Animated.Text>
        )}
        <Image source={BODY} style={[styles.layer, layer]} resizeMode="contain" />
        {equipped.map((item) => (
          <Image
            key={item.id}
            source={ITEM_ASSETS[item.asset]}
            style={[styles.layer, layer]}
            resizeMode="contain"
          />
        ))}
        <Animated.View style={[styles.layer, layer, headStyle]}>
          <Image
            source={sleeping ? HEAD_SLEEP : HEAD}
            style={[styles.layer, layer]}
            resizeMode="contain"
          />
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {},
  heart: { position: "absolute", alignSelf: "center", zIndex: 1 },
  damage: {
    position: "absolute",
    alignSelf: "center",
    zIndex: 2,
    color: "#ff3b3b",
    fontWeight: "900",
    // Czcionka monospace + twardy cień bez rozmycia daje "pikselowy" kontur.
    // Prawdziwy pixel font można podmienić w fontFamily.
    fontFamily: Platform.select({ ios: "Courier", android: "monospace", default: "monospace" }),
    textShadowColor: "#3a0000",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 0,
  },
  zzz: {
    position: "absolute",
    top: 10,
    right: 30,
    fontSize: 22,
    fontWeight: "bold",
    color: "#6b7bb8",
    zIndex: 1,
  },
  layer: { position: "absolute", top: 0, left: 0 },
});