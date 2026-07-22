import React, { useEffect, useRef } from "react";
import { Animated, Dimensions, View } from "react-native";

const { width: W, height: H } = Dimensions.get("window");
const COLORS = ["#C7A86C", "#F97316", "#22C55E", "#3B82F6", "#EC4899", "#A855F7", "#EAB308"];
const N = 22;

interface Particle {
  x: Animated.Value;
  y: Animated.Value;
  opacity: Animated.Value;
  rotate: Animated.Value;
  color: string;
  size: number;
  initX: number;
}

function makeParticles(): Particle[] {
  return Array.from({ length: N }, (_, i) => ({
    x:       new Animated.Value(0),
    y:       new Animated.Value(0),
    opacity: new Animated.Value(0),
    rotate:  new Animated.Value(0),
    color:   COLORS[i % COLORS.length],
    size:    6 + Math.random() * 7,
    initX:   W / 2 + (Math.random() - 0.5) * W * 0.7,
  }));
}

export function Confetti({ active }: { active: boolean }) {
  const particles = useRef<Particle[]>(makeParticles()).current;

  useEffect(() => {
    if (!active) return;

    const anims = particles.map((p, i) => {
      const delay = i * 30;
      const dx = (Math.random() - 0.5) * 180;
      const dy = H * 0.45 + Math.random() * H * 0.25;

      p.x.setValue(0);
      p.y.setValue(0);
      p.opacity.setValue(0);
      p.rotate.setValue(0);

      return Animated.parallel([
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(p.opacity, { toValue: 1, duration: 100, useNativeDriver: true }),
          Animated.timing(p.opacity, { toValue: 0, duration: 900, delay: 400, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(p.y, { toValue: dy, duration: 1400, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(p.x, { toValue: dx, duration: 1400, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(p.rotate, { toValue: 3 + Math.random() * 6, duration: 1400, useNativeDriver: true }),
        ]),
      ]);
    });

    Animated.parallel(anims).start();
  }, [active, particles]);

  if (!active) return null;

  return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="none">
      {particles.map((p, i) => {
        const rotate = p.rotate.interpolate({ inputRange: [0, 10], outputRange: ["0deg", "720deg"] });
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              top: H * 0.38,
              left: p.initX,
              width: p.size,
              height: p.size,
              borderRadius: p.size / 3,
              backgroundColor: p.color,
              opacity: p.opacity,
              transform: [{ translateX: p.x }, { translateY: p.y }, { rotate }],
            }}
          />
        );
      })}
    </View>
  );
}
