import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Platform, View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Header } from './src/components/Header';
import { StoriesRow } from './src/components/StoriesRow';
import { CalendarGrid } from './src/components/CalendarGrid';
import { TabBar } from './src/components/TabBar';
import { friends } from './src/eventData';

// Real phones cap out around here — iPhone 16 Pro Max / large Android are
// both under this. Only applied on web: a real device's screen already IS
// this shape, so native builds render full-bleed as normal.
const PHONE_MAX_WIDTH = 430;
const PHONE_MAX_HEIGHT = 932;

function KaliCalendar() {
  return (
    <SafeAreaProvider>
      <LinearGradient colors={['#14141f', '#0e0e17', '#0a0a10']} locations={[0, 0.4, 1]} style={styles.root}>
        <SafeAreaView style={styles.root} edges={['top']}>
          <Header appName="Kali" />
          <StoriesRow friends={friends} />
          <CalendarGrid />
          <TabBar active="Calendar" />
        </SafeAreaView>
        <StatusBar style="light" />
      </LinearGradient>
    </SafeAreaProvider>
  );
}

export default function App() {
  if (Platform.OS !== 'web') return <KaliCalendar />;

  // Web preview only: letterbox the app into a phone-shaped frame so a wide
  // browser window doesn't stretch the UI into a tablet-looking layout.
  return (
    <View style={styles.webLetterbox}>
      <View style={styles.webPhoneFrame}>
        <KaliCalendar />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  webLetterbox: {
    flex: 1,
    minHeight: '100vh' as unknown as number,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webPhoneFrame: {
    width: '100%',
    maxWidth: PHONE_MAX_WIDTH,
    height: '100%',
    maxHeight: PHONE_MAX_HEIGHT,
    overflow: 'hidden',
    borderRadius: 40,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
});
