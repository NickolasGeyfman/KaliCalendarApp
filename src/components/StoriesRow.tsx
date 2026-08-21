import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Friend } from '../eventData';

// Note: true CSS conic-gradient rings don't exist in React Native. This
// approximates the web version's angular gradient ring with a diagonal
// LinearGradient circle punched out by a solid "hole" underneath the avatar.
function StatusRing({ hasRing, avatarBg, name }: { hasRing: boolean; avatarBg: [string, string]; name: string }) {
  return (
    <View style={styles.ringSlot}>
      {hasRing && (
        <LinearGradient colors={['#ff9d5c', '#ff5c8a', '#ff9d5c']} style={styles.ring} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={styles.ringHole} />
        </LinearGradient>
      )}
      <LinearGradient colors={avatarBg} style={styles.avatar}>
        <Text style={styles.avatarLabel}>photo</Text>
      </LinearGradient>
    </View>
  );
}

export function StoriesRow({ friends }: { friends: Friend[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroller} contentContainerStyle={styles.row}>
      {friends.map((f) => (
        <View key={f.name} style={styles.item}>
          <View style={styles.badgeSlot}>
            {f.hasBadge && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{f.badge}</Text>
              </View>
            )}
          </View>
          <StatusRing hasRing={f.hasRing} avatarBg={f.avatarBg} name={f.name} />
          <Text style={styles.name} numberOfLines={1}>
            {f.name}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const RING = 88;
const HOLE = 80;
const AVATAR = 76;

const styles = StyleSheet.create({
  scroller: { flexGrow: 0, height: 178 },
  row: { gap: 8, paddingHorizontal: 12, paddingTop: 14, paddingBottom: 10 },
  item: { alignItems: 'center', gap: 8, width: 89 },
  badgeSlot: { height: 28, alignItems: 'center', justifyContent: 'center' },
  badge: { backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  badgeText: { fontSize: 12.5, fontWeight: '600', color: '#fff' },
  ringSlot: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringHole: { width: HOLE, height: HOLE, borderRadius: HOLE / 2, backgroundColor: '#111118' },
  avatar: { position: 'absolute', width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, alignItems: 'center', justifyContent: 'center' },
  avatarLabel: { fontSize: 10, color: 'rgba(255,255,255,0.55)', fontFamily: 'monospace' },
  name: { fontSize: 17, fontWeight: '600', color: '#fff' },
});
