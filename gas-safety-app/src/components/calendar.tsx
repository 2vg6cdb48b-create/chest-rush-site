import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, useTheme } from '@/constants/theme';
import { isIsoDate, todayIso } from '@/lib/records';
import { tap } from '@/lib/ui';

import { Icon } from './icon';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** The weeks of a month, Monday first, with blanks before the 1st and after the last day. */
function monthGrid(year: number, month: number): (number | null)[][] {
  const first = (new Date(year, month, 1).getDay() + 6) % 7; // 0 = Monday
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/**
 * A month calendar in a pop-up, for picking a date with a tap instead of typing it.
 * Mount it only while it's open, so it always starts on the chosen date's month.
 */
export function CalendarSheet({
  title,
  value,
  onPick,
  onClose,
  onClear,
}: {
  title: string;
  /** YYYY-MM-DD, or '' when no date is chosen yet. */
  value: string;
  onPick: (iso: string) => void;
  onClose: () => void;
  /** Shown as a Clear button, for optional dates. */
  onClear?: () => void;
}) {
  const c = useTheme();
  const today = todayIso();
  const start = isIsoDate(value) ? value : today;
  const [view, setView] = useState(() => ({ year: Number(start.slice(0, 4)), month: Number(start.slice(5, 7)) - 1 }));

  const shift = (months: number) => {
    tap();
    setView((v) => {
      const d = new Date(v.year, v.month + months, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };
  const pick = (d: string) => {
    tap();
    onPick(d);
    onClose();
  };

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close calendar">
        {/* Taps inside the card shouldn't close it. */}
        <Pressable style={[styles.card, { backgroundColor: c.card }]} onPress={() => {}}>
          <Text style={[styles.title, { color: c.textSecondary }]}>{title}</Text>
          <View style={styles.head}>
            <NavButton label="Previous month" dir="left" onPress={() => shift(-1)} />
            <Text style={[styles.month, { color: c.text }]} accessibilityRole="header">
              {MONTHS[view.month]} {view.year}
            </Text>
            <NavButton label="Next month" dir="right" onPress={() => shift(1)} />
          </View>

          <View style={styles.week}>
            {DAYS.map((d) => (
              <Text key={d} style={[styles.dayName, { color: c.textSecondary }]}>
                {d}
              </Text>
            ))}
          </View>
          {monthGrid(view.year, view.month).map((week, w) => (
            <View key={w} style={styles.week}>
              {week.map((day, i) => {
                if (!day) return <View key={i} style={styles.cell} />;
                const d = iso(view.year, view.month, day);
                const selected = d === value;
                const isToday = d === today;
                return (
                  <Pressable
                    key={i}
                    accessibilityRole="button"
                    accessibilityLabel={`${day} ${MONTHS[view.month]} ${view.year}`}
                    accessibilityState={{ selected }}
                    onPress={() => pick(d)}
                    style={({ pressed }) => [styles.cell, { opacity: pressed ? 0.6 : 1 }]}>
                    <View
                      style={[
                        styles.dayCircle,
                        selected && { backgroundColor: c.primary },
                        !selected && isToday && { borderWidth: 1.5, borderColor: c.primary },
                      ]}>
                      <Text
                        style={[
                          styles.dayText,
                          { color: selected ? c.primaryText : isToday ? c.primary : c.text },
                          (selected || isToday) && { fontWeight: '800' },
                        ]}>
                        {day}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}

          <View style={[styles.foot, { borderTopColor: c.border }]}>
            <FootButton label="Today" onPress={() => pick(today)} strong />
            <View style={{ flex: 1 }} />
            {onClear && (
              <FootButton
                label="Clear"
                onPress={() => {
                  onClear();
                  onClose();
                }}
              />
            )}
            <FootButton label="Cancel" onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function NavButton({ label, dir, onPress }: { label: string; dir: 'left' | 'right'; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.nav, { backgroundColor: c.primarySoft, opacity: pressed ? 0.6 : 1 }]}>
      <Icon
        ios={dir === 'left' ? 'chevron.left' : 'chevron.right'}
        md={dir === 'left' ? 'chevron_left' : 'chevron_right'}
        size={18}
        color={c.primary}
      />
    </Pressable>
  );
}

function FootButton({ label, onPress, strong }: { label: string; onPress: () => void; strong?: boolean }) {
  const c = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={6} style={({ pressed }) => [styles.footBtn, { opacity: pressed ? 0.6 : 1 }]}>
      <Text style={{ color: c.primary, fontSize: 16, fontWeight: strong ? '800' : '600' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(11,23,48,0.55)', alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 22,
    padding: Spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  title: { fontSize: 13, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: Spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md },
  month: { fontSize: 19, fontWeight: '800' },
  nav: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  dayName: { flex: 1, textAlign: 'center', fontSize: 12.5, fontWeight: '700', paddingBottom: 6 },
  cell: { flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', maxHeight: 48 },
  dayCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: 16, fontVariant: ['tabular-nums'] },
  foot: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, borderTopWidth: StyleSheet.hairlineWidth, marginTop: Spacing.sm, paddingTop: Spacing.md },
  footBtn: { paddingVertical: 6, borderRadius: Radius.sm },
});
