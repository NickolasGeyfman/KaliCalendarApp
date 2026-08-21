import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, View, Text, ScrollView, StyleSheet, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLW, GUTTER_W, VISIBLE_DAYS, HOUR, DAYH, TOTAL_H, FROZEN_NOW_HOUR, FROZEN_NOW_LABEL, colors } from '../theme';
import { buildDay, hourLabels, monthLabel, DayColumn } from '../eventData';
import { EventCard } from './EventCard';

const IS_WEB = Platform.OS === 'web';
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
  // Whether a finger is actively down on each axis (native only — web never
  // fires the drag-lifecycle callbacks for wheel/trackpad scrolling). Any
  // programmatic scrollTo() while a finger is down CANCELS the gesture on
  // iOS, so everything that repositions the scroll (loop jumps, extension
  // compensation) must wait until the finger lifts.
  const hDraggingRef = useRef(false);
  const vDraggingRef = useRef(false);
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

  // ---------------------------------------------------------------------
  // PLATFORM SPLIT. The web preview and a real phone need opposite
  // mechanics, and mixing them is what previously froze native scrolling:
  //
  //  * NATIVE: day-snapping is handled by the ScrollView's own built-in
  //    snapToInterval (declared on the element below) — fully native,
  //    zero JS involvement, can't fight the gesture. The JS snap glide
  //    below is therefore web-only. Likewise, any programmatic scrollTo()
  //    while a finger is down CANCELS the touch gesture on iOS — so the
  //    vertical loop-jump and the leftward-extension compensation are
  //    deferred until the finger lifts (the 24h blocks are identical, so
  //    a deferred jump is visually invisible).
  //
  //  * WEB: react-native-web ignores snapToInterval, and wheel/trackpad
  //    scrolling never fires the drag-lifecycle callbacks — so web uses a
  //    debounced settle-detector plus a rAF glide, and (since setting
  //    scroll position mid-scroll is seamless in a browser) performs loop
  //    jumps immediately in onScroll, as it always did.
  // ---------------------------------------------------------------------

  const cancelSnapAnim = () => {
    if (snapAnimRef.current) {
      cancelAnimationFrame(snapAnimRef.current);
      snapAnimRef.current = null;
    }
  };

  // Web-only JS snap glide. The rAF loop only ever calls the real
  // scrollTo() — it never touches the scrollX Animated.Value directly, so
  // Animated.event stays the single writer and the header follows the
  // glide through the same path as ordinary scrolling.
  const snapToNearestDay = (currentX: number) => {
    if (!IS_WEB) return; // native snaps via snapToInterval on the element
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
  const scheduleSnap = (x: number) => {
    if (!IS_WEB) return;
    if (hSnapTimerRef.current) clearTimeout(hSnapTimerRef.current);
    hSnapTimerRef.current = setTimeout(() => snapToNearestDay(x), 120);
  };

  // Grow the day range leftward and compensate the scroll position by the
  // width that was prepended. NEVER call while a finger is down on native.
  const extendLeft = () => {
    if (extendingRef.current) return;
    extendingRef.current = true;
    setRange((r) => ({ ...r, start: r.start - EXTEND_BY }));
  };

  const handleHScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const x = contentOffset.x;
    scrollXRef.current = x;
    scheduleSnap(x);

    // Rightward growth appends content without shifting what's on screen —
    // no scrollTo needed, safe at any time on every platform.
    if (contentSize.width - x - layoutMeasurement.width < H_TRIGGER) {
      setRange((r) => ({ ...r, end: r.end + EXTEND_BY }));
    }
    // Leftward growth requires a compensating scrollTo, which would kill an
    // active native gesture — defer it to the drag-end handler there.
    if (x < H_TRIGGER && !(hDraggingRef.current && !IS_WEB)) {
      extendLeft();
    }

    const idx = Math.round(x / colWidth);
    const m = monthLabel(todayRef.current, range.start + idx);
    setMonth((prev) => (prev === m ? prev : m));
  };

  const handleHScrollBeginDrag = () => {
    hDraggingRef.current = true;
    cancelSnapAnim(); // a fresh touch always wins over a leftover web glide
  };
  const handleHScrollEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    hDraggingRef.current = false;
    const x = e.nativeEvent.contentOffset.x;
    // Run any left-extension that was deferred while the finger was down.
    if (x < H_TRIGGER) extendLeft();
    // Web: a near-zero-velocity release produces no momentum phase (and no
    // onMomentumScrollEnd), so settle here. No-op on native.
    const vx = (e.nativeEvent as unknown as { velocity?: { x: number } }).velocity?.x ?? 0;
    if (Math.abs(vx) < 0.05) snapToNearestDay(x);
  };
  const handleHMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    if (x < H_TRIGGER) extendLeft(); // momentum can coast into the zone after release
    snapToNearestDay(x); // web-only inside
  };

  // The vertical seamless-24h-loop jump. On web it runs inline from
  // onScroll (seamless in a browser). On native it must wait for the
  // finger to lift — scrollTo mid-gesture cancels the touch on iOS, which
  // read as "the calendar won't move at all."
  const doVLoopJump = (y: number, contentH: number, layoutH: number) => {
    let ny: number | null = null;
    if (y < V_TRIGGER) ny = y + DAYH;
    else if (contentH - y - layoutH < V_TRIGGER) ny = y - DAYH;
    if (ny != null) {
      bodyVRef.current?.scrollTo({ y: ny, animated: false });
      scrollY.setValue(ny);
      scrollYRef.current = ny;
    }
  };
  const handleVScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    scrollYRef.current = contentOffset.y;
    if (IS_WEB || !vDraggingRef.current) {
      doVLoopJump(contentOffset.y, contentSize.height, layoutMeasurement.height);
    }
  };
  const handleVScrollBeginDrag = () => {
    vDraggingRef.current = true;
  };
  const handleVScrollEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    vDraggingRef.current = false;
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    doVLoopJump(contentOffset.y, contentSize.height, layoutMeasurement.height);
  };

  // scrollX/scrollY are driven exclusively through these — the single
  // writer that keeps the header/gutter transforms in step with the real
  // scroll position. On native the binding runs on the native UI thread
  // (useNativeDriver), so the header/gutter move in the same frame as the
  // grid with no JS round-trip — the only genuinely lag-free option on a
  // phone. Web has no native driver, so it stays JS-driven there.
  const onHScrollEvent = Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: !IS_WEB,
    listener: handleHScroll,
  });
  const onVScrollEvent = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
    useNativeDriver: !IS_WEB,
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
          scrollEventThrottle={16}
          onScrollBeginDrag={handleHScrollBeginDrag}
          onScrollEndDrag={handleHScrollEndDrag}
          onMomentumScrollEnd={handleHMomentumEnd}
          // Native snapping — the ScrollView itself settles on day
          // boundaries with zero JS involvement. Ignored by react-native-web
          // (verified), where the JS glide above covers it instead.
          snapToInterval={colWidth}
          disableIntervalMomentum
          decelerationRate="fast"
          style={{ height: bodyHeight }}
        >
          <View style={{ width: totalWidth }}>
            <Animated.ScrollView
              ref={bodyVRef}
              showsVerticalScrollIndicator={false}
              onScroll={onVScrollEvent}
              scrollEventThrottle={16}
              onScrollBeginDrag={handleVScrollBeginDrag}
              onScrollEndDrag={handleVScrollEndDrag}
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
