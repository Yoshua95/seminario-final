import { BrandMark } from "./brand";
import Ionicons from "@expo/vector-icons/Ionicons";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Pressable,
} from "react-native";
import type { ReactNode } from "react";
import { useState, useRef, useEffect } from "react";
import { useReducedMotion } from "./motion";
import { createPressTask } from "../../lib/press-task.mjs";
export const colors = {
  bg: "#0C0C0E",
  card: "#17181B",
  secondary: "#202125",
  line: "#303237",
  text: "#F2F2EF",
  muted: "#A9ABB2",
  brand: "#F2F2EF",
  green: "#57CA98",
  yellow: "#F0A65A",
  red: "#EF7D87",
  blue: "#88B5F3",
};
export function Copy({
  children,
  muted = false,
  style,
}: {
  children: ReactNode;
  muted?: boolean;
  style?: object;
}) {
  return (
    <Text style={[s.copy, muted && { color: colors.muted }, style]}>
      {children}
    </Text>
  );
}
export function Heading({
  children,
  centered = false,
}: {
  children: ReactNode;
  centered?: boolean;
}) {
  return (
    <Text
      accessibilityRole="header"
      style={[s.title, centered && { textAlign: "center" }]}
    >
      {children}
    </Text>
  );
}
export function Card({ children }: { children: ReactNode }) {
  return <View style={s.card}>{children}</View>;
}
export function Tag({
  children,
  tone = "brand",
}: {
  children: ReactNode;
  tone?: "green" | "yellow" | "brand" | "red" | "blue" | "muted";
}) {
  return (
    <View
      style={[
        s.tag,
        {
          borderColor: colors[tone] + "55",
          backgroundColor: colors[tone] + "15",
        },
      ]}
    >
      <Ionicons
        name={
          tone === "green"
            ? "checkmark-circle"
            : tone === "yellow"
              ? "arrow-forward-circle"
              : tone === "red"
                ? "alert-circle"
                : "information-circle"
        }
        size={14}
        color={colors[tone]}
      />
      <Text style={[s.tagText, { color: colors[tone] }]}>{children}</Text>
    </View>
  );
}
export function Action({
  label,
  onPress,
  secondary = false,
  disabled = false,
  icon = "arrow-forward",
  loading = false,
  loadingLabel = "Cargando…",
  error,
  retrySafe = false,
  link = false,
  onTouchStart,
  surfaceOverlay,
}: {
  label: string;
  onPress: () => unknown;
  secondary?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  loadingLabel?: string;
  error?: string;
  retrySafe?: boolean;
  link?: boolean;
  onTouchStart?: () => void;
  surfaceOverlay?: ReactNode;
}) {
  const reduced = useReducedMotion(),
    scale = useRef(new Animated.Value(1)).current,
    gate = useRef(createPressTask()).current;
  const [pending, setPending] = useState(false),
    [localError, setLocalError] = useState("");
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (reduced) scale.setValue(1);
  }, [reduced, scale]);
  const waiting = loading || pending,
    blocked = disabled || waiting;
  function animate(value: number) {
    if (reduced) {
      scale.setValue(1);
      return;
    }
    Animated.timing(scale, {
      toValue: value,
      duration: value === 1 ? 130 : 85,
      useNativeDriver: true,
    }).start();
  }
  function press() {
    if (blocked) return;
    setLocalError("");
    void gate
      .run(onPress, (v) => {
        if (mounted.current) setPending(v);
      })
      .catch((e) => {
        if (mounted.current)
          setLocalError(
            e instanceof Error ? e.message : "No se pudo completar la acción.",
          );
      });
  }
  return (
    <View style={{ gap: 9 }}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={waiting ? loadingLabel : label}
          accessibilityState={{ disabled: blocked, busy: waiting }}
          disabled={blocked}
          onPress={press}
          onPressIn={() => {animate(0.975);onTouchStart?.();}}
          onPressOut={() => animate(1)}
          style={[
            surfaceOverlay ? {overflow:'hidden'} : undefined,
            link ? s.link : s.action,
            secondary && s.actionSecondary,
            disabled && !waiting && { opacity: 0.45 },
          ]}
        >
          {surfaceOverlay}
          <Text
            importantForAccessibility="no"
            style={[
              s.actionText,
              (secondary || link) && { color: colors.text },
              waiting && { opacity: 0 },
            ]}
          >
            {label}
          </Text>
          <Ionicons
            name={icon}
            size={19}
            color={secondary || link ? colors.text : colors.bg}
            style={waiting ? { opacity: 0 } : undefined}
          />
          {waiting && (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: 15,
                right: 15,
                top: 0,
                bottom: 0,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
              }}
            >
              <ActivityIndicator
                color={secondary || link ? colors.text : colors.bg}
              />
              <Text
                numberOfLines={1}
                style={[
                  s.actionText,
                  {
                    color: secondary || link ? colors.text : colors.bg,
                    flexShrink: 1,
                  },
                ]}
              >
                {loadingLabel}
              </Text>
            </View>
          )}
        </Pressable>
      </Animated.View>
      {!!(error || localError) && (
        <View
          accessibilityRole="alert"
          style={{
            gap: 7,
            padding: 12,
            borderRadius: 12,
            backgroundColor: "#EF7D8710",
            borderWidth: 1,
            borderColor: "#EF7D8740",
          }}
        >
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Ionicons name="alert-circle" color={colors.red} size={17} />
            <Copy style={{ color: colors.red, flex: 1 }}>
              {error || localError}
            </Copy>
          </View>
          {retrySafe && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reintentar"
              onPress={press}
              disabled={blocked}
            >
              <Copy style={{ fontWeight: "700" }}>Reintentar</Copy>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
export function LinkAction({
  label,
  onPress,
}: {
  label: string;
  onPress: () => unknown;
}) {
  return <Action label={label} onPress={onPress} icon="chevron-forward" link />;
}
export function Field({
  label,
  value,
  onChange,
  number = false,
  multiline = false,
  placeholder,
  suffix,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  number?: boolean;
  multiline?: boolean;
  placeholder?: string;
  suffix?: string;
  disabled?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Copy muted style={s.label}>
        {label}
      </Copy>
      <View
        style={[
          s.inputShell,
          focused && { borderColor: colors.text },
          disabled && { opacity: 0.45 },
        ]}
      >
        <TextInput
          accessibilityLabel={suffix ? `${label} (${suffix})` : label}
          editable={!disabled}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType={number ? "decimal-pad" : "default"}
          multiline={multiline}
          placeholder={placeholder}
          placeholderTextColor="#73737f"
          selectionColor={colors.brand}
          style={[
            s.input,
            focused && { borderColor: colors.brand },
            multiline && { minHeight: 88, textAlignVertical: "top" },
          ]}
        />
        {suffix && (
          <Copy muted style={{ paddingRight: 16, fontWeight: "700" }}>
            {suffix}
          </Copy>
        )}
      </View>
    </View>
  );
}
export function Page({
  children,
  title,
  kicker = "IMPORTADOR",
  subtitle,
  error,
  loading,
  back,
  onRefresh,
  centered = false,
  refreshing,
}: {
  children: ReactNode;
  title: string;
  kicker?: string;
  subtitle?: string;
  error?: string;
  loading?: boolean;
  back?: () => void;
  onRefresh?: () => void;
  centered?: boolean;
  refreshing?: boolean;
}) {
  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right", "bottom"]}>
      <StatusBar style="light" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.page}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={Boolean(refreshing ?? loading)}
              onRefresh={onRefresh}
              tintColor={colors.brand}
            />
          ) : undefined
        }
      >
        <View style={s.header}>
          <BrandMark />
          {back && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Volver"
              onPress={back}
              style={s.back}
            >
              <Ionicons name="arrow-back" color={colors.text} size={20} />
            </TouchableOpacity>
          )}
        </View>
        <Text style={[s.kicker, centered && { textAlign: "center" }]}>
          {kicker}
        </Text>
        <Heading centered={centered}>{title}</Heading>
        {subtitle && (
          <Copy muted style={centered ? { textAlign: "center" } : {}}>
            {subtitle}
          </Copy>
        )}
        {error && (
          <View accessibilityRole="alert" style={s.error}>
            <Copy style={{ color: colors.red }}>{error}</Copy>
          </View>
        )}
        {loading && <ActivityIndicator color={colors.brand} />}
        <View style={{ height: 4 }} />
        {children}
        <Copy muted style={s.footer}>
          4PACK · Tu logística, en un solo lugar
        </Copy>
      </ScrollView>
    </SafeAreaView>
  );
}
export const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  page: { padding: 22, paddingBottom: 118, gap: 18, flexGrow: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandIcon: {
    borderWidth: 1,
    borderColor: "#F2F2EF30",
    backgroundColor: "#F2F2EF08",
    padding: 9,
    borderRadius: 10,
  },
  wordmark: {
    fontFamily: "Geist",
    fontWeight: "900",
    fontSize: 24,
    letterSpacing: -1,
    color: colors.text,
  },
  kicker: {
    fontFamily: "Geist",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
    color: colors.brand,
  },
  title: {
    fontFamily: "Geist",
    fontSize: 29,
    lineHeight: 35,
    fontWeight: "700",
    letterSpacing: -1,
    color: colors.text,
  },
  copy: {
    fontFamily: "Geist",
    fontSize: 14,
    lineHeight: 21,
    color: colors.text,
  },
  card: {
    padding: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    gap: 13,
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderRadius: 20,
  },
  tagText: { fontFamily: "Geist", fontSize: 11, fontWeight: "600" },
  action: {
    backgroundColor: colors.brand,
    borderRadius: 10,
    minHeight: 52,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  actionSecondary: {
    backgroundColor: colors.secondary,
    borderWidth: 1,
    borderColor: colors.line,
  },
  actionText: {
    fontFamily: "Geist",
    fontSize: 14,
    fontWeight: "700",
    color: colors.bg,
    flexShrink: 1,
  },
  link: {
    minHeight: 44,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  input: {
    fontFamily: "Geist",
    color: colors.text,
    padding: 14,
    fontSize: 14,
    minHeight: 50,
    flex: 1,
    textAlign: "left",
  },
  inputShell: {
    flexDirection: "row",
    alignItems: "center",
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 12,
    backgroundColor: colors.bg,
  },
  label: { fontSize: 12, fontWeight: "600" },
  back: {
    padding: 12,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
  },
  error: {
    padding: 14,
    borderRadius: 10,
    backgroundColor: "#fb718515",
    borderWidth: 1,
    borderColor: "#fb718540",
  },
  footer: { fontSize: 11, textAlign: "center", marginTop: 16 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  price: {
    fontFamily: "Geist",
    fontSize: 27,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.8,
  },
  section: {
    fontFamily: "Geist",
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
  },
  divider: { height: 1, backgroundColor: colors.line },
});
