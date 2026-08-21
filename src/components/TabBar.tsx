import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme';
import { CalendarIcon, InboxIcon, GroupsIcon, SearchIcon } from '../icons';

const TABS = [
  { key: 'Calendar', Icon: (active: boolean) => <CalendarIcon color={active ? '#fff' : colors.inactiveIcon} bg={colors.tabBar} /> },
  { key: 'Inbox', Icon: (active: boolean) => <InboxIcon color={active ? '#fff' : colors.inactiveIcon} /> },
  { key: 'Groups', Icon: (active: boolean) => <GroupsIcon color={active ? '#fff' : colors.inactiveIcon} /> },
  { key: 'Discover', Icon: (active: boolean) => <SearchIcon color={active ? '#fff' : colors.inactiveIcon} /> },
];

export function TabBar({ active = 'Calendar' }: { active?: string }) {
  return (
    <View style={styles.bar}>
      {TABS.map((t) => {
        const isActive = t.key === active;
        return (
          <View key={t.key} style={styles.tab}>
            {t.Icon(isActive)}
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
  label: { fontSize: 14, fontWeight: '600' },
});
