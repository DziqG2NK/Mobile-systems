import { useEffect, useRef, useState, useCallback } from "react";
import { Animated, Easing, Image, Pressable, StyleSheet, View } from "react-native";
import { useGame } from "../state/GameContext";
import { ITEM_ASSETS } from "../items/itemAssets";

const BODY = require("../../assets/sprite/animal/normal_body.png");
const HEAD = require("../../assets/sprite/animal/normal_head.png");
const HEAD_SLEEP = require("../../assets/sprite/animal/sleep_head.png");

const SIZE = 200;
const ART_PX = SIZE / 128; 
const BOB_PX = ART_PX * 2;
const TILT_DEG = 13;
const INTERACTION_MS = 1000;

const SLEEP_AFTER_MS = 8000;
const SLEEP_JITTER_MS = 7000;
const SLEEP_TILT_DEG = -5;
const SLEEP_DROP_PX = ART_PX * 2;

const PIVOT_X = 0.5;
const PIVOT_Y = 0.6;

export function AnimalSprite() {
  const [interacting, setInteracting] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const heart = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const sleep = useRef(new Animated.Value(0)).current;
  const zzz = useRef(new Animated.Value(0)).current;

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
    if (interacting || sleeping) return;
    const delay = SLEEP_AFTER_MS + Math.random() * SLEEP_JITTER_MS;
    const id = setTimeout(() => setSleeping(true), delay);
    return () => clearTimeout(id);
  }, [interacting, sleeping]);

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

  useEffect(() => {
    return () => {
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, []);

  const onPress = useCallback(() => {
    if (interacting) return;
    setSleeping(false);
    setInteracting(true);

    heart.setValue(0);
    Animated.timing(heart, {
      toValue: 1,
      duration: INTERACTION_MS,
      useNativeDriver: true,
    }).start();

    timeout.current = setTimeout(() => setInteracting(false), INTERACTION_MS);
  }, [interacting, heart]);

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

  const headStyle = {
    transformOrigin: `${PIVOT_X * SIZE}px ${PIVOT_Y * SIZE}px`, // RN 0.73+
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

  return (
    <Pressable onPress={onPress}>
      <View style={styles.container}>
        {interacting && (
          <Animated.Text style={[styles.heart, heartStyle]}>❤️</Animated.Text>
        )}
        {sleeping && (
          <Animated.Text style={[styles.zzz, zzzStyle]}>Z z z</Animated.Text>
        )}
        <Image source={BODY} style={styles.layer} resizeMode="contain" />
        {equipped.map((item) => (
          <Image
            key={item.id}
            source={ITEM_ASSETS[item.asset]}
            style={styles.layer}
            resizeMode="contain"
          />
        ))}
        <Animated.View style={[styles.layer, headStyle]}>
          <Image
            source={sleeping ? HEAD_SLEEP : HEAD}
            style={styles.layer}
            resizeMode="contain"
          /> 
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { width: SIZE, height: SIZE, marginTop: 40 },
  heart: { position: "absolute", top: -35, alignSelf: "center", fontSize: 40, zIndex: 1 },
  zzz: {
    position: "absolute",
    top: 10,
    right: 30,
    fontSize: 22,
    fontWeight: "bold",
    color: "#6b7bb8",
    zIndex: 1,
  },
  layer: { position: "absolute", top: 0, left: 0, width: SIZE, height: SIZE },
});