import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, View, Text, ScrollView, StyleSheet, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLW, GUTTER_W, VISIBLE_DAYS, HOUR, DAYH, TOTAL_H, FROZEN_NOW_HOUR, FROZEN_NOW_LABEL, colors } from '../theme';
import { buildDay, hourLabels, monthLabel, DayColumn } from '../eventData';
import { EventCard } from './EventCard';

const EXTEND_BY = 7; // days added when scrolling near an edge
const H_TRIGGER = 500; // px from edge that triggers horizontal extension
const V_TRIGGER = 400; // px from edge that triggers the vertical loop jump
const NOW_PILL_H = 20; // fixed height so it can be centered on the exact same row as the line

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
  const [bodyHeight, setBodyHeight] = useState(0);
  // Exactly VISIBLE_DAYS columns must fill the available width, on any
  // screen size — so column width is measured, not a fixed constant.
  // Header cells and grid columns both read this same value, so they can
  // never drift out of sync with each other.
  const [colWidth, setColWidth] = useState(COLW);

  const days = useMemo(() => {
    const arr: DayColumn[] = [];
    for (let o = range.start; o <= range.end; o++) arr.push(buildDay(todayRef.current, o));
    return arr;
  }, [range.start, range.end]);
  const totalWidth = days.length * colWidth;

  // Time is frozen at 3:07 to match the design reference, not the live clock.
  const nowAbsTop = DAYH + FROZEN_NOW_HOUR * HOUR; // "now" sits in the middle of the 3 stacked 24h blocks
  const labels = useMemo(() => hourLabels(nowAbsTop, true), [nowAbsTop]);

  const bodyHRef = useRef<ScrollView>(null);
  const bodyVRef = useRef<ScrollView>(null);
  // The time gutter and day-header row are not separately-scrolled followers
  // any more — they're plain views whose content is translated by these same
  // two Animated.Values that drive the real scroll. Same value, same frame,
  // same paint: nothing to fall out of sync or wobble, because there's only
  // ever one source of truth per axis instead of two ScrollViews keeping
  // each other in sync after the fact.
  const scrollX = useRef(new Animated.Value(0)).current;
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollXRef = useRef(0);
  const scrollYRef = useRef(0);
  const snapAnimRef = useRef<number | null>(null); // requestAnimationFrame id
  const extendingRef = useRef(false);
  const initedRef = useRef(false);
  const prevStartRef = useRef(range.start);
  const hSnapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    const y = Math.max(0, nowAbsTop - bodyHeight * 0.3);
    requestAnimationFrame(() => {
      bodyHRef.current?.scrollTo({ x, animated: false });
      bodyVRef.current?.scrollTo({ y, animated: false });
      scrollX.setValue(x);
      scrollY.setValue(y);
      scrollXRef.current = x;
      scrollYRef.current = y;
      Animated.timing(reveal, { toValue: 1, duration: 150, useNativeDriver: Platform.OS !== 'web' }).start();
    });
  }, [bodyHeight, colWidth, nowAbsTop, range.start]);

  // When the range grows leftward, the content shifts right under the finger —
  // compensate by nudging scrollX forward by exactly the width added.
  useEffect(() => {
    const prevStart = prevStartRef.current;
    if (range.start < prevStart) {
      const addPx = (prevStart - range.start) * colWidth;
      requestAnimationFrame(() => {
        const nx = scrollXRef.current + addPx;
        bodyHRef.current?.scrollTo({ x: nx, animated: false });
        scrollX.setValue(nx);
        scrollXRef.current = nx;
        extendingRef.current = false;
      });
    }
    prevStartRef.current = range.start;
  }, [range.start]);

  useEffect(() => {
    return () => {
      if (hSnapTimerRef.current) clearTimeout(hSnapTimerRef.current);
      if (snapAnimRef.current) cancelAnimationFrame(snapAnimRef.current);
    };
  }, []);

  // Snapping is done by hand rather than via snapToInterval / CSS
  // scroll-snap: on web, scroll-snap-type only recognizes *direct* children
  // of the scrolling element as snap points, and the day columns are nested
  // two levels deeper (inside the vertical scroller) — so that CSS was
  // inert. Worse, once it *was* wired up correctly in an earlier pass, the
  // browser's native snap-settle animation ran on its own compositor
  // thread, faster than the JS onScroll listener could report position
  // back to update the header's transform — which is exactly what showed
  // up as the header lagging.
  //
  // The correction glides via a plain requestAnimationFrame loop that only
  // ever calls the real scrollTo() — it never touches the scrollX
  // Animated.Value directly. scrollX stays owned exclusively by
  // Animated.event (below), exactly as it is for ordinary user scrolling,
  // so the header/gutter follow the correction through the same already-
  // working path instead of a second, competing one. (An earlier version
  // drove scrollX itself via Animated.timing in parallel with
  // Animated.event's continuous writes — two things fighting for control
  // of the same value on every frame, which is what stretched a 220ms
  // animation out to ~10 seconds. Single-writer fixes it for good.)
  const cancelSnapAnim = () => {
    if (snapAnimRef.current) {
      cancelAnimationFrame(snapAnimRef.current);
      snapAnimRef.current = null;
    }
  };
  const snapToNearestDay = (currentX: number) => {
    const snapped = Math.max(0, Math.min(Math.round(currentX / colWidth) * colWidth, totalWidth - colWidth));
    const distance = snapped - currentX;
    if (Math.abs(distance) > 0.5) {
      cancelSnapAnim();
      const duration = 220;
      const start = Date.now();
      const step = () => {
        const t = Math.min(1, (Date.now() - start) / duration);
        const eased = Easing.out(Easing.cubic)(t);
        const x = currentX + distance * eased;
        bodyHRef.current?.scrollTo({ x, animated: false });
        if (t < 1) {
          snapAnimRef.current = requestAnimationFrame(step);
        } else {
          snapAnimRef.current = null;
        }
      };
      snapAnimRef.current = requestAnimationFrame(step);
    }
  };
  // onMomentumScrollEnd / onScrollEndDrag are gesture-lifecycle callbacks —
  // reliable for a real touch drag on native. A trackpad/mouse wheel
  // scroll on web doesn't fire a "drag" at all, so those callbacks never
  // run there — that's why the snap looked like it did nothing when first
  // tested via wheel-scroll on the web preview. The debounced "no new
  // scroll events for a bit" timer below covers web instead.
  //
  // Critically, these two mechanisms must be mutually exclusive, not
  // layered as "primary + bonus": on native, a single real swipe fires
  // BOTH onMomentumScrollEnd *and*, shortly after (since every onScroll
  // during the swipe keeps resetting it), the debounce timer — each
  // independently calls snapToNearestDay, and each correction's own
  // scrollTo() calls generate more onScroll events that reset the *other*
  // mechanism again. That created a self-perpetuating correction loop that
  // kept calling scrollTo() and fighting the next real touch — which is
  // what showed up as "can't scroll back at all." Gating the timer to web
  // only removes the second, redundant trigger on native.
  const scheduleSnap = (x: number) => {
    if (Platform.OS !== 'web') return; // native already gets a reliable signal below
    if (hSnapTimerRef.current) clearTimeout(hSnapTimerRef.current);
    hSnapTimerRef.current = setTimeout(() => snapToNearestDay(x), 120);
  };
  const handleMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    snapToNearestDay(e.nativeEvent.contentOffset.x);
  };
  const handleScrollEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    // If the release had almost no velocity, no momentum phase — and thus
    // no onMomentumScrollEnd — will follow, so snap right here instead.
    const vx = (e.nativeEvent as unknown as { velocity?: { x: number } }).velocity?.x ?? 0;
    if (Math.abs(vx) < 0.05) snapToNearestDay(e.nativeEvent.contentOffset.x);
  };
  // A fresh touch always wins over a leftover correction — otherwise a
  // still-running glide keeps calling scrollTo() every frame right through
  // the start of the user's next drag, which is what actually fighting
  // the user's finger feels like.
  const handleScrollBeginDrag = () => cancelSnapAnim();

  const handleHScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const x = contentOffset.x;
    scrollXRef.current = x;
    scheduleSnap(x);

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

    if (y < V_TRIGGER) {
      const ny = y + DAYH;
      bodyVRef.current?.scrollTo({ y: ny, animated: false });
      scrollY.setValue(ny);
      scrollYRef.current = ny;
    } else if (contentSize.height - y - layoutMeasurement.height < V_TRIGGER) {
      const ny = y - DAYH;
      bodyVRef.current?.scrollTo({ y: ny, animated: false });
      scrollY.setValue(ny);
      scrollYRef.current = ny;
    }
  };

  // scrollX/scrollY are driven exclusively through these — the single
  // writer that keeps the header/gutter transforms perfectly in step with
  // real scroll position, whether that position is moved by the user, by
  // the loop-jump correction, or by the snap-correction's rAF loop above
  // (all of which go through the *same* real ScrollView, so they all
  // arrive here the same way).
  const onHScrollEvent = Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: false,
    listener: handleHScroll,
  });
  const onVScrollEvent = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
    useNativeDriver: false,
    listener: handleVScroll,
  });

  return (
    <View style={styles.sheet}>
      <Animated.View style={[styles.animatedFill, { opacity: reveal }]}>
      {/* Day header row — clipped to a fixed box; its content is translated
          by the exact same scrollX driving the grid below, so it can never
          lag or wobble relative to it. */}
      <View style={styles.headerRow}>
        <View style={styles.monthCell}>
          <Text style={styles.monthText}>{month}</Text>
        </View>
        <View style={styles.headerClip}>
          <Animated.View style={{ flexDirection: 'row', transform: [{ translateX: Animated.multiply(scrollX, -1) }] }}>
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
          </Animated.View>
        </View>
      </View>

      {/* Body: time gutter + 2D-scrollable grid */}
      <View
        style={styles.bodyRow}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setBodyHeight(height);
          setColWidth((width - GUTTER_W) / VISIBLE_DAYS);
        }}
      >
        {/* Gutter: same deal as the header — clipped box, content translated
            by the same scrollY the grid itself scrolls with. */}
        <View style={{ width: GUTTER_W, height: bodyHeight, overflow: 'hidden' }}>
          <Animated.View style={{ height: TOTAL_H, width: GUTTER_W, transform: [{ translateY: Animated.multiply(scrollY, -1) }] }}>
            {labels.map((l, i) => (
              <Text key={i} numberOfLines={1} style={[styles.hourLabel, { top: l.top }]}>
                {l.label}
              </Text>
            ))}
            {/* Flush against the gutter's right edge, at the same vertical
                center as the now-line in the grid, so the two visually
                connect into one shape instead of floating apart. */}
            <View style={[styles.nowPill, { top: nowAbsTop - NOW_PILL_H / 2 }]}>
              <Text style={styles.nowPillText}>{FROZEN_NOW_LABEL}</Text>
            </View>
          </Animated.View>
        </View>

        <Animated.ScrollView
          ref={bodyHRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onScroll={onHScrollEvent}
          scrollEventThrottle={1}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          onScrollEndDrag={handleScrollEndDrag}
          onScrollBeginDrag={handleScrollBeginDrag}
          decelerationRate="fast"
          style={{ height: bodyHeight }}
        >
          <View style={{ width: totalWidth }}>
            <Animated.ScrollView
              ref={bodyVRef}
              showsVerticalScrollIndicator={false}
              onScroll={onVScrollEvent}
              scrollEventThrottle={1}
              style={{ height: bodyHeight, width: totalWidth }}
            >
              <View style={{ flexDirection: 'row', height: TOTAL_H, width: totalWidth }}>
                {days.map((d) => (
                  <View key={d.offset} style={[styles.dayColumn, { width: colWidth }, d.isToday && styles.todayColumn]}>
                    {Array.from({ length: 72 }).map((_, i) => (
                      <View key={i} style={[styles.gridLine, { top: i * HOUR }]} />
                    ))}
                    {d.events.map((ev) => (
                      <EventCard key={ev.key} ev={ev} />
                    ))}
                    {d.isToday && <View style={[styles.nowLine, { top: nowAbsTop - 1.25 }]} />}
                  </View>
                ))}
              </View>
            </Animated.ScrollView>
          </View>
        </Animated.ScrollView>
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
  headerRow: { flexDirection: 'row', backgroundColor: colors.sheet, zIndex: 2 },
  headerClip: { flex: 1, overflow: 'hidden' },
  monthCell: { width: GUTTER_W, alignItems: 'center', paddingTop: 16 },
  monthText: { fontSize: 18, fontWeight: '600', color: '#e8e8f0' },
  dayHeaderCell: { alignItems: 'center', paddingTop: 16, gap: 7 }, // width set inline from colWidth
  dayHeaderTop: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dayName: { fontSize: 18, fontWeight: '700' },
  dayNumBadge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  dayNum: { fontSize: 17 },
  deadlinePill: { backgroundColor: colors.deadlinePill, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  deadlineText: { color: colors.deadlineText, fontSize: 11, fontWeight: '700' },
  bodyRow: { flexDirection: 'row', flex: 1 },
  hourLabel: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: 13, fontWeight: '600', color: colors.hourLabel },
  nowPill: {
    position: 'absolute',
    right: 0,
    height: NOW_PILL_H,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    backgroundColor: '#fff',
    borderRadius: 999,
  },
  nowPillText: { color: '#000', fontSize: 13, fontWeight: '700' },
  dayColumn: { height: TOTAL_H, borderLeftWidth: 1, borderLeftColor: colors.gridLine }, // width set inline from colWidth
  todayColumn: { backgroundColor: 'rgba(255,255,255,0.035)' },
  gridLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.gridLine },
  nowLine: { position: 'absolute', left: 0, right: 0, height: 2.5, backgroundColor: '#fff', borderRadius: 2, shadowColor: '#fff', shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  bottomFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 44 },
});
