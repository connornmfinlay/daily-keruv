import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';

// Small form controls shared by the settings screens.

export type Option<T extends string> = { value: T; label: string };

export function Segmented<T extends string>({
  testID,
  options,
  value,
  onChange,
}: {
  testID: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { theme } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            testID={`${testID}-${o.value}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            style={{
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.pill,
              borderWidth: 1,
              borderColor: selected ? theme.colors.primary : theme.colors.border,
              backgroundColor: selected ? theme.colors.primary : theme.colors.surface,
            }}
          >
            <Text
              style={{
                color: selected ? theme.colors.primaryText : theme.colors.text,
                fontSize: theme.font.md,
              }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: theme.spacing.sm, marginBottom: theme.spacing.lg }}>
      <Text style={{ color: theme.colors.text, fontSize: theme.font.lg, fontWeight: '600' }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export function Field({
  label,
  testID,
  value,
  onChangeText,
  keyboardType,
}: {
  label: string;
  testID: string;
  value: string;
  onChangeText: (text: string) => void;
  keyboardType?: 'default' | 'numbers-and-punctuation';
}) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>{label}</Text>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        autoCapitalize="none"
        autoCorrect={false}
        style={{
          color: theme.colors.text,
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderWidth: 1,
          borderRadius: theme.radius.sm,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
          fontSize: theme.font.md,
        }}
      />
    </View>
  );
}

export function Button({
  label,
  testID,
  onPress,
  primary,
  disabled,
}: {
  label: string;
  testID: string;
  /** Optional so the button can be wrapped in `<Link asChild>`. */
  onPress?: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={disabled ? { disabled } : undefined}
      disabled={disabled}
      onPress={onPress}
      style={{
        opacity: disabled ? 0.5 : 1,
        alignItems: 'center',
        paddingVertical: theme.spacing.sm,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: primary ? theme.colors.primary : theme.colors.border,
        backgroundColor: primary ? theme.colors.primary : theme.colors.surface,
      }}
    >
      <Text style={{ color: primary ? theme.colors.primaryText : theme.colors.text }}>{label}</Text>
    </Pressable>
  );
}

/** A tappable row that navigates to another settings screen. */
export function SettingsLink({ href, label, testID }: { href: Href; label: string; testID: string }) {
  const { theme } = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable
        testID={testID}
        accessibilityRole="link"
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingVertical: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.radius.md,
          borderWidth: 1,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface,
        }}
      >
        <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>{label}</Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.md }}>›</Text>
      </Pressable>
    </Link>
  );
}

export function ToggleRow({
  label,
  testID,
  value,
  onValueChange,
}: {
  label: string;
  testID: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const { theme } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: theme.spacing.md,
      }}
    >
      <Text style={{ color: theme.colors.text, fontSize: theme.font.md, flex: 1 }}>{label}</Text>
      <Switch testID={testID} accessibilityLabel={label} value={value} onValueChange={onValueChange} />
    </View>
  );
}

export function StepButton({
  label,
  symbol,
  testID,
  disabled,
  onPress,
}: {
  label: string;
  symbol: string;
  testID: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Text style={{ color: theme.colors.text, fontSize: theme.font.lg }}>{symbol}</Text>
    </Pressable>
  );
}
