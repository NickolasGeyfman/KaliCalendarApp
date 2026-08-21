import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, View, Text, ScrollView, StyleSheet, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLW, GUTTER_W, VISIBLE_DAYS, HOUR, DAYH, TOTAL_H, colors } from '../theme';
import { buildDay, hourLabels, monthLabel, DayColumn } from '../eventData';
import { EventCard } from './EventCard';

const EXTEND_BY = 7; // days added when scrolling near an edge
const H_TRIGGER = 500; // px from edge that triggers horizontal extension
const V_TRIGGER = 400; // px from edge that triggers the vertical loop jump

// Pinned to match the original design's reference date (Wed, Sept 10 2025)
// rather than the device's real date — so the weekday/date pattern (and the
// recurring class schedule that depends on it) always matches the mockup.
// The "now" line still ticks with the real live clock below; only the day
// itself is fixed.
function startOfToday() {
  return new Date(2025, 8, 10);
}

export function CalendarGrid() {
  const todayRef = useRef(startOfToday());
  const [range, setRange] = useState({ start: -14, end: 14 });
  const [month, setMonth] = useState(() => monthLabel(todayRef.current, 0));
  const [now, setNow] = useState(new Date());
  const [bodyHeight, setBodyHeight] = useState(0);
  // Exactly VISIBLE_DAYS columns must fill the available width, on any
  // screen size — so column width is measured, not a fixed constant.
  // Header cells and grid columns both read this same value, so they can
  // never drift out of sync with each other.
  const [colWidth, setColWidth] = useState(COLW);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const days = useMemo(() => {
    const arr: DayColumn[] = [];
    for (let o = range.start; o <= range.end; o++) arr.push(buildDay(todayRef.current, o));
    return arr;
  }, [range.start, range.end]);
  const totalWidth = days.length * colWidth;

  const nowH = now.getHours() + now.getMinutes() / 60;
  const nowAbsTop = DAYH + nowH * HOUR; // "now" sits in the middle of the 3 stacked 24h blocks
  const labels = useMemo(() => hourLabels(nowAbsTop, true), [nowAbsTop]);

  const gutterVRef = useRef<ScrollView>(null);
  const headerHRef = useRef<ScrollView>(null);
  const bodyHRef = useRef<ScrollView>(null);
  const bodyVRef = useRef<ScrollView>(null);
  const scrollXRef = useRef(0);
  const scrollYRef = useRef(0);
  const extendingRef = useRef(false);
  const initedRef = useRef(false);
  const prevStartRef = useRef(range.start);
  // Positioning to "today" takes a couple of frames (needs a measured layout
  // height first). Keep the grid hidden until then so the viewer never sees
  // it flash at the wrong scroll position (start of the date range) before
  // it jumps.
  const reveal = useRef(new Animated.Value(0)).current;

  // Initial position: land on today, current time in the upper third of the view.
  useEffect(() => {
    if (initedRef.current || bodyHeight === 0) return;
    initedRef.current = true;
    const indexToday = 0 - range.start;
    const x = indexToday * colWidth;
    const n = new Date();
    const yAbs = DAYH + (n.getHours() + n.getMinutes() / 60) * HOUR;
    const y = Math.max(0, yAbs - bodyHeight * 0.3);
    requestAnimationFrame(() => {
      bodyHRef.current?.scrollTo({ x, animated: false });
      headerHRef.current?.scrollTo({ x, animated: false });
      bodyVRef.current?.scrollTo({ y, animated: false });
      gutterVRef.current?.scrollTo({ y, animated: false });
      scrollXRef.current = x;
      scrollYRef.current = y;
      Animated.timing(reveal, { toValue: 1, duration: 150, useNativeDriver: Platform.OS !== 'web' }).start();
    });
  }, [bodyHeight, colWidth, range.start]);

  // When the range grows leftward, the content shifts right under the finger —
  // compensate by nudging scrollX forward by exactly the width added.
  useEffect(() => {
    const prevStart = prevStartRef.current;
    if (range.start < prevStart) {
      const addPx = (prevStart - range.start) * colWidth;
      requestAnimationFrame(() => {
        const nx = scrollXRef.current + addPx;
        bodyHRef.current?.scrollTo({ x: nx, animated: false });
        headerHRef.current?.scrollTo({ x: nx, animated: false });
        scrollXRef.current = nx;
        extendingRef.current = false;
      });
    }
    prevStartRef.current = range.start;
  }, [range.start]);

  const handleHScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const x = contentOffset.x;
    scrollXRef.current = x;
    headerHRef.current?.scrollTo({ x, animated: false });

    if (contentSize.width - x - layoutMeasurement.width < H_TRIGGER) {
      setRange((r) => ({ ...r, end: r.end + EXTEND_BY }));
    }
    if (x < H_TRIGGER && !extendingRef.current) {
      extendingRef.current = true;
      setRange((r) => ({ ...r, start: r.start - EXTEND_BY }));
    }

    const idx = Math.round(x / colWidth);
    const m = monthLabel(todayRef.current, range.start + idx);
    setMonth((prev) => (prev === m ? prev : m));
  };

  const handleVScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const y = contentOffset.y;
    scrollYRef.current = y;
    gutterVRef.current?.scrollTo({ y, animated: false });

    if (y < V_TRIGGER) {
      const ny = y + DAYH;
      bodyVRef.current?.scrollTo({ y: ny, animated: false });
      gutterVRef.current?.scrollTo({ y: ny, animated: false });
      scrollYRef.current = ny;
    } else if (contentSize.height - y - layoutMeasurement.height < V_TRIGGER) {
      const ny = y - DAYH;
      bodyVRef.current?.scrollTo({ y: ny, animated: false });
      gutterVRef.current?.scrollTo({ y: ny, animated: false });
      scrollYRef.current = ny;
    }
  };

  return (
    <View style={styles.sheet}>
      <Animated.View style={[styles.animatedFill, { opacity: reveal }]}>
      {/* Day header row — fixed vertically, follows horizontal scroll of the body */}
      <View style={styles.headerRow}>
        <View style={styles.monthCell}>
          <Text style={styles.monthText}>{month}</Text>
        </View>
        {/* scrollEnabled={false} would look right but silently breaks
            scrollTo() on web (it drops the DOM scroll container entirely) —
            stay genuinely scrollable and just block user touch instead, so
            this only ever moves when the body's scroll drives it. */}
        <ScrollView ref={headerHRef} horizontal showsHorizontalScrollIndicator={false} style={styles.followerScroller}>
          <View style={{ flexDirection: 'row' }}>
            {days.map((d) => (
              <View key={d.offset} style={[styles.dayHeaderCell, { width: colWidth }]}>
                <View style={styles.dayHeaderTop}>
                  <Text style={[styles.dayName, { color: d.isToday ? '#fff' : colors.textDim }]}>{d.weekdayName}</Text>
                  <View style={[styles.dayNumBadge, d.isToday && { backgroundColor: colors.todayPill }]}>
                    <Text style={[styles.dayNum, { color: d.isToday ? '#fff' : colors.textDim }]}>{d.num}</Text>
                  </View>
                </View>
                {d.hasPill && (
                  <View style={styles.deadlinePill}>
                    <Text style={styles.deadlineText}>⏳ {d.pill}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Body: sticky time gutter + 2D-scrollable grid */}
      <View
        style={styles.bodyRow}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setBodyHeight(height);
          setColWidth((width - GUTTER_W) / VISIBLE_DAYS);
        }}
      >
        {/* ScrollView applies its own flexGrow/flexShrink to its own
            container on web, so placed directly beside another ScrollView
            (the body) the two silently compete for width and this one
            loses. Wrapping it in a plain, non-flexible View at the fixed
            width sidesteps that entirely. */}
        <View style={{ width: GUTTER_W, height: bodyHeight }}>
        <ScrollView ref={gutterVRef} showsVerticalScrollIndicator={false} style={styles.followerScroller}>
          {/* Explicit width is required here too: absolutely-positioned
              children (the hour labels below) can't resolve left:0/right:0
              against a parent whose own width is only implied by absolute
              content — without this, every label collapses to zero width
              and wraps one character per line. */}
          <View style={{ height: TOTAL_H, width: GUTTER_W }}>
            {labels.map((l, i) => (
              <Text key={i} numberOfLines={1} style={[styles.hourLabel, { top: l.top }]}>
                {l.label}
              </Text>
            ))}
            <View style={[styles.nowPill, { top: nowAbsTop - 11 }]}>
              <Text style={styles.nowPillText}>
                {now.getHours() % 12 === 0 ? 12 : now.getHours() % 12}:{String(now.getMinutes()).padStart(2, '0')}
              </Text>
            </View>
          </View>
        </ScrollView>
        </View>

        <ScrollView ref={bodyHRef} horizontal showsHorizontalScrollIndicator={false} onScroll={handleHScroll} scrollEventThrottle={16} style={{ height: bodyHeight }}>
          <View style={{ width: totalWidth }}>
            <ScrollView ref={bodyVRef} showsVerticalScrollIndicator={false} onScroll={handleVScroll} scrollEventThrottle={16} style={{ height: bodyHeight, width: totalWidth }}>
              <View style={{ flexDirection: 'row', height: TOTAL_H, width: totalWidth }}>
                {days.map((d) => (
                  <View key={d.offset} style={[styles.dayColumn, { width: colWidth }]}>
                    {Array.from({ length: 72 }).map((_, i) => (
                      <View key={i} style={[styles.gridLine, { top: i * HOUR }]} />
                    ))}
                    {d.events.map((ev) => (
                      <EventCard key={ev.key} ev={ev} />
                    ))}
                    {d.isToday && <View style={[styles.nowLine, { top: nowAbsTop - 1 }]} />}
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        </ScrollView>
      </View>
      </Animated.View>

      <LinearGradient colors={['transparent', colors.tabBar]} style={styles.bottomFade} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    backgroundColor: colors.sheet,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: 6,
    overflow: 'hidden',
  },
  animatedFill: { flex: 1 },
  followerScroller: { flex: 1, pointerEvents: 'none' },
  headerRow: { flexDirection: 'row', backgroundColor: colors.sheet, zIndex: 2 },
  monthCell: { width: GUTTER_W, alignItems: 'center', paddingTop: 16 },
  monthText: { fontSize: 18, fontWeight: '600', color: '#e8e8f0' },
  dayHeaderCell: { alignItems: 'center', paddingTop: 16, gap: 7 }, // width set inline from colWidth
  dayHeaderTop: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dayName: { fontSize: 18, fontWeight: '700' },
  dayNumBadge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  dayNum: { fontSize: 17 },
  deadlinePill: { backgroundColor: colors.deadlinePill, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  deadlineText: { color: colors.deadlineText, fontSize: 12, fontWeight: '700' },
  bodyRow: { flexDirection: 'row', flex: 1 },
  hourLabel: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: 13, fontWeight: '600', color: colors.hourLabel },
  nowPill: { position: 'absolute', left: 2, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  nowPillText: { color: '#000', fontSize: 13, fontWeight: '700' },
  dayColumn: { height: TOTAL_H, borderLeftWidth: 1, borderLeftColor: colors.gridLine }, // width set inline from colWidth
  gridLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.gridLine },
  nowLine: { position: 'absolute', left: 0, right: 0, height: 2.5, backgroundColor: '#fff', borderRadius: 2, shadowColor: '#fff', shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  bottomFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 44 },
});
