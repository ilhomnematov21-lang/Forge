import React, { useEffect, useRef } from "react";
import { Animated } from "react-native";
import { useSettings } from "../lib/settings-context";

export function SkeletonBox({
  width,
  height,
  borderRadius = 10,
  style,
}: {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: object;
}) {
  const { colors: S } = useSettings();
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.35, duration: 750, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        { width: width ?? "100%", height, borderRadius, backgroundColor: S.card2, opacity },
        style,
      ]}
    />
  );
}
