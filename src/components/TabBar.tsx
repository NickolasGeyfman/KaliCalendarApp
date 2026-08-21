import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme';
import { CalendarIcon, InboxIcon, GroupsIcon, SearchIcon } from '../icons';

// Every tab icon renders inside an identical fixed box, sized and centered
// the same way, regardless of what size any individual icon component
// defaults to internally. That's the actual fix for label misalignment —
// upstream of just remembering to pass a matching `size` prop to each icon
// (which is how this broke the first time: SearchIcon's own default is 22,
// used intentionally at that size elsewhere, and it's easy to forget to
// override it at a new call site).
const ICON_BOX = 26;

const TABS = [
  { key: 'Calendar', Icon: (active: boolean) => <CalendarIcon size={ICON_BOX} color={active ? '#fff' : colors.inactiveIcon} bg={colors.tabBar} /> },
  { key: 'Inbox', Icon: (active: boolean) => <InboxIcon size={ICON_BOX} color={active ? '#fff' : colors.inactiveIcon} /> },
  { key: 'Groups', Icon: (active: boolean) => <GroupsIcon size={ICON_BOX} color={active ? '#fff' : colors.inactiveIcon} /> },
  { key: 'Discover', Icon: (active: boolean) => <SearchIcon size={ICON_BOX} color={active ? '#fff' : colors.inactiveIcon} /> },
];

export function TabBar({ active = 'Calendar' }: { active?: string }) {
  return (
    <View style={styles.bar}>
      {TABS.map((t) => {
        const isActive = t.key === active;
        return (
          <View key={t.key} style={styles.tab}>
            <View style={styles.iconBox}>{t.Icon(isActive)}</View>
            <Text style={[styles.label, { color: isActive ? '#fff' : colors.inactiveIcon }]}>{t.key}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.tabBar, paddingTop: 10, paddingBottom: 22, paddingHorizontal: 8 },
  tab: { flex: 1, alignItems: 'center', gap: 5 },
  iconBox: { width: ICON_BOX, height: ICON_BOX, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '600' },
});
