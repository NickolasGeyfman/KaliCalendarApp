import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Header } from './src/components/Header';
import { StoriesRow } from './src/components/StoriesRow';
import { CalendarGrid } from './src/components/CalendarGrid';
import { TabBar } from './src/components/TabBar';
import { friends } from './src/eventData';

export default function App() {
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

const styles = StyleSheet.create({
  root: { flex: 1 },
});
