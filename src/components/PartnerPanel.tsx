import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Share, Switch, Text, View } from 'react-native';

import type { PairError, PairResult } from '../services/partnerSync';
import { getPartnerSync, usePartner } from '../state/partner';
import { useProfile } from '../state/profile';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';
import { DisplayNameField } from './DisplayNameField';
import { Button, Field } from './FormControls';
import { usePartnerName, withPartnerName } from './partnerName';

/**
 * Pairing with the partner: invite (code + share sheet) or join with a code; when linked,
 * the last sync time and unlink. Used by the Partner screen and the onboarding step.
 */
export function PartnerPanel() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [sync] = useState(getPartnerSync);
  const paired = usePartner((s) => s.paired);
  const syncedAt = usePartner((s) => s.syncedAt);
  const language = useSettings((s) => s.language);
  const nudgesEnabled = usePartner((s) => s.nudgesEnabled);
  const setNudgesEnabled = usePartner((s) => s.setNudgesEnabled);
  const partnerName = usePartnerName();
  const myName = useProfile((s) => s.name);
  const [code, setCode] = useState<string | null>(null);
  const [entering, setEntering] = useState(false);
  const [entry, setEntry] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PairError | null>(null);
  const [joined, setJoined] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    // Refresh the linked state when the panel opens (a no-op during a rest window).
    if (sync) void sync.syncNow();
    return () => {
      mounted.current = false;
    };
  }, [sync]);

  const muted = { color: theme.colors.textMuted, fontSize: theme.font.sm };
  const body = { color: theme.colors.text, fontSize: theme.font.md };

  if (!sync) {
    return (
      <View style={{ gap: theme.spacing.sm }}>
        <Text style={body}>{t('partner.intro')}</Text>
        <Text testID="partner-not-configured" style={muted}>
          {t('partner.notConfigured')}
        </Text>
      </View>
    );
  }

  async function run<T>(call: () => Promise<PairResult<T>>): Promise<PairResult<T>> {
    setBusy(true);
    setError(null);
    const result = await call();
    if (mounted.current) {
      setBusy(false);
      if (!result.ok) setError(result.error);
    }
    return result;
  }

  const invite = async () => {
    const result = await run(() => sync.createInvite());
    if (result.ok && mounted.current) setCode(result.value);
  };

  const share = () => {
    if (code) void Share.share({ message: t('partner.shareMessage', { code }) });
  };

  const join = async () => {
    const result = await run(() => sync.redeemInvite(entry));
    if (result.ok && mounted.current) setJoined(true);
  };

  const confirmUnlink = () => {
    Alert.alert(t('partner.unlinkTitle'), t('partner.unlinkBody'), [
      { text: t('partner.cancel'), style: 'cancel' },
      {
        text: t('partner.unlinkConfirm'),
        style: 'destructive',
        onPress: () => {
          void run(() => sync.unlink()).then((r) => {
            if (r.ok && mounted.current) {
              setCode(null);
              setJoined(false);
            }
          });
        },
      },
    ]);
  };

  const refresh = async () => {
    setBusy(true);
    await sync.syncNow();
    if (mounted.current) setBusy(false);
  };

  const errorText = error ? (
    <Text testID="partner-error" style={{ color: theme.colors.danger, fontSize: theme.font.sm }}>
      {t(`partner.errors.${error}`)}
    </Text>
  ) : null;

  if (paired) {
    const time = syncedAt
      ? new Intl.DateTimeFormat(language === 'he' ? 'he-IL' : 'en-US', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(syncedAt))
      : null;
    return (
      <View style={{ gap: theme.spacing.sm }} testID="partner-linked">
        <Text style={body}>{joined ? t('partner.joined') : withPartnerName(t, 'partner.linked', partnerName)}</Text>
        <Text testID="partner-last-synced" style={muted}>
          {time ? t('partner.lastSynced', { time }) : t('partner.neverSynced')}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Text style={body}>{t('partner.nudge.toggle')}</Text>
            <Text style={muted}>{t('partner.nudge.toggleHint')}</Text>
          </View>
          <Switch
            testID="partner-nudges-toggle"
            accessibilityLabel={t('partner.nudge.toggle')}
            value={nudgesEnabled}
            onValueChange={setNudgesEnabled}
          />
        </View>
        <Button label={t('partner.syncNow')} testID="partner-sync" onPress={refresh} disabled={busy} />
        <Button label={t('partner.unlink')} testID="partner-unlink" onPress={confirmUnlink} disabled={busy} />
        {errorText}
      </View>
    );
  }

  // Before linking, ask for this user's name so the partner sees who they are linked with.
  if (!myName) {
    return (
      <View style={{ gap: theme.spacing.sm }} testID="partner-name-first">
        <Text style={body}>{t('partner.intro')}</Text>
        <Text style={muted}>{t('partner.nameFirst')}</Text>
        <DisplayNameField />
      </View>
    );
  }

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text style={body}>{t('partner.intro')}</Text>
      {code ? (
        <View style={{ gap: theme.spacing.sm, alignItems: 'stretch' }}>
          <Text style={muted}>{t('partner.inviteHint')}</Text>
          <Text
            testID="partner-code"
            selectable
            style={{
              color: theme.colors.primary,
              fontSize: theme.font.xxl,
              fontWeight: '700',
              letterSpacing: 6,
              textAlign: 'center',
              writingDirection: 'ltr',
            }}
          >
            {code}
          </Text>
          <Button label={t('partner.share')} testID="partner-share" onPress={share} primary />
          <Text style={muted}>{t('partner.waiting')}</Text>
          <Button label={t('partner.syncNow')} testID="partner-sync" onPress={refresh} disabled={busy} />
        </View>
      ) : (
        <Button label={t('partner.invite')} testID="partner-invite" onPress={invite} primary disabled={busy} />
      )}
      {entering ? (
        <View style={{ gap: theme.spacing.sm }}>
          <Field label={t('partner.codeLabel')} testID="partner-code-input" value={entry} onChangeText={setEntry} />
          <Button
            label={t('partner.join')}
            testID="partner-join"
            onPress={join}
            disabled={busy || entry.trim().length !== 6}
          />
        </View>
      ) : (
        <Button label={t('partner.haveCode')} testID="partner-have-code" onPress={() => setEntering(true)} />
      )}
      {errorText}
    </View>
  );
}
