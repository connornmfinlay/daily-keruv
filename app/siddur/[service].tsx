import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { ReaderHeaderRight } from '../../src/components/ReaderHeaderRight';
import { SiddurReader } from '../../src/components/siddur/SiddurReader';
import { SERVICE_IDS, type ServiceId } from '../../src/lib/siddur';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function SiddurServiceScreen() {
  const { service } = useLocalSearchParams<{ service: string }>();
  const { t } = useTranslation();
  const { theme } = useTheme();
  const [now] = useState(() => new Date());
  const id = SERVICE_IDS.find((s) => s === service) as ServiceId | undefined;
  return (
    <>
      <Stack.Screen
        options={{
          title: id ? t(`siddur.services.${id}`) : t('siddur.title'),
          headerRight: () => <ReaderHeaderRight context="siddur" />,
        }}
      />
      {id ? (
        <SiddurReader service={id} now={now} />
      ) : (
        <View style={{ flex: 1, padding: theme.spacing.md, backgroundColor: theme.colors.background }}>
          <Text style={{ color: theme.colors.text }}>{t('siddur.unknownService')}</Text>
        </View>
      )}
    </>
  );
}
