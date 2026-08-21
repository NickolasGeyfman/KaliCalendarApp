import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PositionedEvent } from '../eventData';
import { ClockIcon, PinIcon } from '../icons';

export function EventCard({ ev }: { ev: PositionedEvent }) {
  return (
    <LinearGradient
      colors={ev.bg}
      style={[styles.card, { top: ev.top, height: Math.max(ev.height, 0) }, !ev.active && styles.inactiveCard]}
    >
      {/* The event happening right now reads as brighter, not outlined —
          a low-opacity white wash sits behind the content, over the
          gradient, rather than a border/shadow around the whole card. */}
      {ev.active && <View style={styles.activeWash} />}
      <View style={styles.titleRow}>
        {!!ev.emoji && <Text style={styles.titleText}>{ev.emoji} </Text>}
        <Text style={styles.titleText} numberOfLines={2}>
          {ev.title}
        </Text>
      </View>
      {!!ev.time && (
        <View style={styles.metaRow}>
          <ClockIcon />
          <Text style={styles.metaText} numberOfLines={1}>
            {ev.time}
          </Text>
        </View>
      )}
      <View style={styles.bottomRow}>
        <View style={[styles.metaRow, { flex: 1 }]}>
          {!!ev.loc && <PinIcon />}
          <Text style={styles.metaText} numberOfLines={1}>
            {ev.loc}
          </Text>
        </View>
        <View style={styles.avatars}>
          <LinearGradient colors={['#c98a6a', '#7a4a3a']} style={styles.avatarDot} />
          {ev.twoAvatars && <LinearGradient colors={['#8aa0c9', '#3a4a7a']} style={[styles.avatarDot, styles.avatarDot2]} />}
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 2,
    right: 2,
    borderRadius: 12,
    padding: 7,
    overflow: 'hidden',
  },
  activeWash: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.16)' },
  // Only the one event happening right now is at full strength — every
  // other card is dimmed (opacity does both "dimmer" and "more
  // transparent" here, since they're the same lever).
  inactiveCard: { opacity: 0.72 },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap' },
  titleText: { fontSize: 11, fontWeight: '700', color: '#fff', lineHeight: 14 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  metaText: { fontSize: 10.5, fontWeight: '600', color: 'rgba(255,255,255,0.85)' },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2, gap: 4 },
  avatars: { flexDirection: 'row', flexShrink: 0 },
  avatarDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },
  avatarDot2: { marginLeft: -6 },
});
