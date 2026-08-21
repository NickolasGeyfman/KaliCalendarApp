import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SearchIcon, AddPersonIcon } from '../icons';

export function Header({ appName }: { appName: string }) {
  return (
    <View style={styles.row}>
      <LinearGradient colors={['#3a3a4a', '#1c1c28']} style={styles.avatar}>
        <Text style={styles.avatarText}>me</Text>
      </LinearGradient>
      <SearchIcon />
      <View style={styles.titleWrap}>
        <LinearGradient colors={['#f7a6c1', '#a89df0', '#8fc7f5']} style={styles.logo}>
          <Text style={{ fontSize: 16 }}>🎂</Text>
        </LinearGradient>
        <Text style={styles.title}>{appName}</Text>
      </View>
      <AddPersonIcon />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 18, paddingBottom: 8, gap: 16 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 11, color: '#8a8a9a', fontFamily: 'monospace' },
  titleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logo: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },
});
