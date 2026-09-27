import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="learn" options={{ title: 'Learn' }} />
      <Tabs.Screen name="kavanah" options={{ title: 'Kavanah' }} />
      <Tabs.Screen name="shabbat" options={{ title: 'Shabbat' }} />
      <Tabs.Screen name="kashrut" options={{ title: 'Kashrut' }} />
    </Tabs>
  );
}
