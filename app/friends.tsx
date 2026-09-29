import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, Share, Text, View } from 'react-native';

import { ProgressRing } from '../src/components/kavanah/ProgressRing';
import { ShareProgressSwitch } from '../src/components/ShareProgressSwitch';
import { progressToNext } from '../src/lib/progress';

import { DisplayNameField } from '../src/components/DisplayNameField';
import { Button, Field, Section } from '../src/components/FormControls';
import type { Friend, FriendError, FriendResult } from '../src/services/friends';
import { getFriendsService, refreshFriends, removeFriend, useFriends } from '../src/state/friends';
import { useProfile } from '../src/state/profile';
import { useTheme } from '../src/theme/ThemeProvider';

/**
 * Friends: the list (cached on-device), "Add a friend" (show my code or enter a friend's code)
 * and remove with a confirm. Asks for this user's name first.
 */
export default function FriendsScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [service] = useState(getFriendsService);
  const friends = useFriends((s) => s.friends);
  const progress = useFriends((s) => s.progress);
  const myName = useProfile((s) => s.name);
  const [code, setCode] = useState<string | null>(null);
  const [entering, setEntering] = useState(false);
  const [entry, setEntry] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<FriendError | null>(null);
  const [added, setAdded] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    // Refresh the list when the screen opens (a no-op during a rest window).
    if (service) void refreshFriends();
    return () => {
      mounted.current = false;
    };
  }, [service]);

  const muted = { color: theme.colors.textMuted, fontSize: theme.font.sm };
  const body = { color: theme.colors.text, fontSize: theme.font.md };

  async function run<T>(call: () => Promise<FriendResult<T>>): Promise<FriendResult<T>> {
    setBusy(true);
    setError(null);
    const result = await call();
    if (mounted.current) {
      setBusy(false);
      if (!result.ok) setError(result.error);
    }
    return result;
  }

  const showCode = async () => {
    if (!service) return;
    const result = await run(() => service.createInvite());
    if (result.ok && mounted.current) setCode(result.value);
  };

  const share = () => {
    if (code) void Share.share({ message: t('friends.shareMessage', { code }) });
  };

  const join = async () => {
    if (!service) return;
    setAdded(false);
    const result = await run(() => service.redeemInvite(entry));
    if (result.ok) {
      await refreshFriends();
      if (mounted.current) {
        setAdded(true);
        setEntry('');
        setEntering(false);
      }
    }
  };

  const refresh = () => run(() => refreshFriends());

  const confirmRemove = (friend: Friend) => {
    const name = friend.name ?? t('friends.unnamed');
    Alert.alert(t('friends.removeTitle'), t('friends.removeBody', { name }), [
      { text: t('friends.cancel'), style: 'cancel' },
      {
        text: t('friends.removeConfirm'),
        style: 'destructive',
        onPress: () => {
          void run(() => removeFriend(friend.id));
        },
      },
    ]);
  };

  let content;
  if (!service) {
    content = (
      <Text testID="friends-not-configured" style={muted}>
        {t('friends.notConfigured')}
      </Text>
    );
  } else if (!myName) {
    content = (
      <View style={{ gap: theme.spacing.sm }} testID="friends-name-first">
        <Text style={muted}>{t('friends.nameFirst')}</Text>
        <DisplayNameField />
      </View>
    );
  } else {
    content = (
      <>
        <Section title={t('friends.listTitle')}>
          {friends.length === 0 ? (
            <Text testID="friends-empty" style={muted}>
              {t('friends.empty')}
            </Text>
          ) : (
            friends.map((f) => (
              <View
                key={f.id}
                testID={`friend-${f.id}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={body}>{f.name ?? t('friends.unnamed')}</Text>
                  {progress[f.id] ? (
                    <Text testID={`friend-progress-${f.id}`} style={muted}>
                      {t('friends.progress', { streak: progress[f.id].streak, level: progress[f.id].level })}
                    </Text>
                  ) : null}
                </View>
                {progress[f.id] ? (
                  <ProgressRing
                    fraction={progressToNext(progress[f.id].xp)}
                    size={40}
                    stroke={5}
                    testID={`friend-ring-${f.id}`}
                  >
                    <Text style={{ color: theme.colors.accent, fontSize: theme.font.sm, fontWeight: '800' }}>
                      {progress[f.id].level}
                    </Text>
                  </ProgressRing>
                ) : null}
                <Button
                  label={t('friends.remove')}
                  testID={`friend-remove-${f.id}`}
                  onPress={() => confirmRemove(f)}
                  disabled={busy}
                />
              </View>
            ))
          )}
          <Button label={t('friends.refresh')} testID="friends-refresh" onPress={refresh} disabled={busy} />
        </Section>
        <Section title={t('friends.sharing.title')}>
          {added && friends.length === 1 ? (
            <Text testID="friends-share-first" style={body}>
              {t('friends.sharing.first')}
            </Text>
          ) : null}
          <ShareProgressSwitch />
        </Section>
        <Section title={t('friends.addTitle')}>
          {code ? (
            <View style={{ gap: theme.spacing.sm }}>
              <Text style={muted}>{t('friends.codeHint')}</Text>
              <Text
                testID="friends-code"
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
              <Button label={t('friends.share')} testID="friends-share" onPress={share} primary />
            </View>
          ) : (
            <Button
              label={t('friends.showCode')}
              testID="friends-show-code"
              onPress={showCode}
              primary
              disabled={busy}
            />
          )}
          {entering ? (
            <View style={{ gap: theme.spacing.sm }}>
              <Field
                label={t('friends.codeLabel')}
                testID="friends-code-input"
                value={entry}
                onChangeText={setEntry}
              />
              <Button
                label={t('friends.join')}
                testID="friends-join"
                onPress={join}
                disabled={busy || entry.trim().length !== 6}
              />
            </View>
          ) : (
            <Button label={t('friends.haveCode')} testID="friends-have-code" onPress={() => setEntering(true)} />
          )}
          {added ? (
            <Text testID="friends-added" style={body}>
              {t('friends.added')}
            </Text>
          ) : null}
        </Section>
      </>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={body}>{t('friends.intro')}</Text>
      {content}
      {error ? (
        <Text testID="friends-error" style={{ color: theme.colors.danger, fontSize: theme.font.sm }}>
          {t(`friends.errors.${error}`)}
        </Text>
      ) : null}
    </ScrollView>
  );
}
