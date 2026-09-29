import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, TextInput, View } from 'react-native';

import { DISPLAY_NAME_MAX, cleanDisplayName } from '../services/profiles';
import { saveDisplayName, useProfile } from '../state/profile';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from './FormControls';

/**
 * "Your name": kept on this phone and shown to the partner. Saving sends it (after havdalah if
 * it is Shabbat or Yom Tov now). Used in Settings and before pairing.
 */
export function DisplayNameField({ onSaved }: { onSaved?: (name: string) => void }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const saved = useProfile((s) => s.name);
  const [draft, setDraft] = useState(saved);
  const [justSaved, setJustSaved] = useState(false);
  const clean = cleanDisplayName(draft);

  const save = () => {
    void saveDisplayName(clean);
    setDraft(clean);
    setJustSaved(true);
    onSaved?.(clean);
  };

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>{t('settings.name.label')}</Text>
      <TextInput
        testID="display-name-input"
        accessibilityLabel={t('settings.name.label')}
        value={draft}
        onChangeText={(v) => {
          setDraft(v);
          setJustSaved(false);
        }}
        placeholder={t('settings.name.placeholder')}
        placeholderTextColor={theme.colors.textMuted}
        maxLength={DISPLAY_NAME_MAX}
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
          writingDirection: he ? 'rtl' : 'ltr',
          textAlign: he ? 'right' : 'left',
        }}
      />
      <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>{t('settings.name.hint')}</Text>
      <Button
        testID="display-name-save"
        label={justSaved ? t('settings.name.saved') : t('settings.name.save')}
        onPress={save}
        disabled={!clean || clean === saved}
      />
    </View>
  );
}
