import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, Text, View } from "react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { colors } from "./ui";
import { BrandSymbol } from "./brand";
import { useReducedMotion } from "./motion";
const labels = ["Inicio", "Cargas", "Operaciones", "Perfil"];
export function FloatingTabs({
  index,
  onSelect,
  onLongPress,
}: {
  index: number;
  onSelect: (index: number) => void;
  onLongPress?: (index: number) => void;
}) {
  const insets = useSafeAreaInsets(),
    reduced = useReducedMotion(),
    [width, setWidth] = useState(0),
    x = useRef(new Animated.Value(0)).current;
  const cell = Math.max(0, (width - 14) / 4);
  useEffect(() => {
    const target = Math.max(0, Math.min(3, index)) * cell;
    if (reduced) x.setValue(target);
    else
      Animated.timing(x, {
        toValue: target,
        duration: 240,
        useNativeDriver: true,
      }).start();
    return () => x.stopAnimation();
  }, [index, cell, reduced, x]);
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        position: "absolute",
        left: 16,
        right: 16,
        bottom: Math.max(12, insets.bottom + 4),
        height: 74,
        borderRadius: 38,
        padding: 6,
        backgroundColor: "rgba(23,24,27,0.95)",
        borderWidth: 1,
        borderColor: "#F2F2EF25",
        elevation: 12,
        shadowColor: "#000",
        shadowOpacity: 0.3,
        shadowRadius: 15,
        shadowOffset: { width: 0, height: 6 },
        flexDirection: "row",
      }}
    >
      {width > 0 && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 7,
            top: 7,
            bottom: 7,
            width: cell,
            borderRadius: 30,
            backgroundColor: "#F2F2EF14",
            borderWidth: 1,
            borderColor: "#F2F2EF20",
            transform: [{ translateX: x }],
          }}
        />
      )}
      {labels.map((label, i) => (
        <Pressable
          key={label}
          accessibilityRole="tab"
          accessibilityLabel={label}
          accessibilityState={{ selected: index === i }}
          onPress={() => onSelect(i)}
          onLongPress={() => onLongPress?.(i)}
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            gap: 5,
            borderRadius: 30,
          }}
        >
          {i === 0 ? (
            <BrandSymbol size={24} active={i === index} />
          ) : (
            <Ionicons
              name={
                i === 1
                  ? "cube-outline"
                  : i === 2
                    ? "navigate-circle-outline"
                    : "person-circle-outline"
              }
              size={24}
              color={i === index ? colors.text : colors.muted}
            />
          )}
          <Text
            numberOfLines={1}
            style={{
              fontFamily: "Geist",
              fontSize: 10,
              fontWeight: i === index ? "700" : "500",
              color: i === index ? colors.text : colors.muted,
            }}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function ImporterTabBar({ state, navigation }: BottomTabBarProps) {
  return (
    <FloatingTabs
      index={state.index}
      onSelect={(i) => {
        const r = state.routes[i];
        if (!r) return;
        const e = navigation.emit({
          type: "tabPress",
          target: r.key,
          canPreventDefault: true,
        });
        if (!e.defaultPrevented && state.index !== i)
          navigation.navigate(r.name, r.params);
      }}
      onLongPress={(i) => {
        const r = state.routes[i];
        if (r) navigation.emit({ type: "tabLongPress", target: r.key });
      }}
    />
  );
}
