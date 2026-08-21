import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme';
import { CalendarIcon, InboxIcon, GroupsIcon, SearchIcon } from '../icons';

const TABS = [
  { key: 'Calendar', Icon: (active: boolean) => <CalendarIcon color={active ? '#fff' : colors.inactiveIcon} bg={colors.tabBar} /> },
  { key: 'Inbox', Icon: (active: boolean) => <InboxIcon color={active ? '#fff' : colors.inactiveIcon} /> },
  { key: 'Groups', Icon: (active: boolean) => <GroupsIcon color={active ? '#fff' : colors.inactiveIcon} /> },
  // SearchIcon defaults to 22px (it's also used at that size in the header's
  // search icon) — the other three tab icons default to 26px, so this needs
  // size set explicitly or its shorter box pulls the label up ~4px.
  { key: 'Discover', Icon: (active: boolean) => <SearchIcon size={26} color={active ? '#fff' : colors.inactiveIcon} /> },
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
