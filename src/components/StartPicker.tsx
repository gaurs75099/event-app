import { type ComponentRef, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { displayTime, localStart, to24Hour, twoDigits } from '../utils/date';
import { Action } from './Actions';

type Mode = 'date' | 'time';
type Props = { value: string; onChange: (value: string) => void; disabled: boolean };

function TimeColumn({ label, count, selected, choose, first = 0 }: {
  label: string; first?: number; count: number; selected: number; choose: (value: number) => void;
}) {
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  return <View style={styles.column}>
    <Text style={styles.caption}>{label}</Text>
    <ScrollView nestedScrollEnabled style={{ height: 220 }}
      ref={list} onContentSizeChange={() => list.current?.scrollTo({ y: Math.max(0, selected - first - 2) * 44, animated: false })}>
      {Array.from({ length: count }, (_, i) => i + first).map(n =>
        <Pressable key={n} accessibilityRole="button" accessibilityLabel={label + ' ' + twoDigits(n)}
          accessibilityState={{ selected: n === selected }} onPress={() => choose(n)}
          style={[styles.slot, n === selected && styles.selected]}>
          <Text style={[styles.number, n === selected && styles.light]}>{twoDigits(n)}</Text>
        </Pressable>)}
    </ScrollView>
  </View>;
}

export function StartPicker({ value, onChange, disabled }: Props) {
  const [mode, setMode] = useState<Mode>();
  const [draft, setDraft] = useState(value);
  const [month, setMonth] = useState(new Date());
  const [day, time] = value.split(' ');
  const [draftDay, draftTime] = draft.split(' ');
  const [hour, minute] = draftTime.split(':').map(Number);
  const hour12 = hour % 12 || 12;
  const period = hour >= 12 ? 'PM' : 'AM';
  function chooseHour(h: number, meridiem: 'AM' | 'PM') {
    setDraft(draftDay + ' ' + twoDigits(to24Hour(h, meridiem)) + ':' + twoDigits(minute));
  }
  const today = localStart(new Date()).slice(0, 10);
  const year = month.getFullYear();
  const index = month.getMonth();
  const days = new Date(year, index + 1, 0).getDate();
  const offset = month.getDay();
  const caption = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  function open(next: Mode) {
    setDraft(value);
    const [y, m] = (day < today ? today : day).split('-').map(Number);
    setMonth(new Date(y, m - 1, 1));
    setMode(next);
  }

  return <View style={styles.row}>
    <View style={{ flex: 1.15 }}>
      <Action disabled={disabled} label={'Date  ' + day.split('-').reverse().join('/')} onPress={() => open('date')} />
    </View>
    <View style={{ flex: 1 }}>
      <Action disabled={disabled} label={'Time  ' + displayTime(time)} onPress={() => open('time')} />
    </View>
    <Modal visible={!!mode} transparent animationType="fade" onRequestClose={() => setMode(undefined)}>
      <View style={styles.overlay}>
        <View accessibilityViewIsModal style={styles.sheet}>
          <ScrollView contentContainerStyle={{ gap: 14 }}>
            {mode === 'date' ? <>
              <View style={styles.row}>
                <Pressable accessibilityRole="button" accessibilityLabel="Previous month"
                  disabled={localStart(month).slice(0, 7) <= today.slice(0, 7)}
                  style={styles.arrow} onPress={() => setMonth(new Date(year, index - 1, 1))}>
                  <Text style={styles.number}>{'<'}</Text>
                </Pressable>
                <Text style={styles.heading}>{caption}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Next month"
                  style={styles.arrow} onPress={() => setMonth(new Date(year, index + 1, 1))}>
                  <Text style={styles.number}>{'>'}</Text>
                </Pressable>
              </View>
              <View style={styles.grid}>
                {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d =>
                  <Text key={d} style={[styles.cell, styles.caption]}>{d}</Text>)}
                {Array.from({ length: offset }, (_, i) => <View key={'blank' + i} style={styles.cell} />)}
                {Array.from({ length: days }, (_, i) => {
                  const date = localStart(new Date(year, index, i + 1)).slice(0, 10);
                  const selected = draftDay === date;
                  return <Pressable key={date} accessibilityRole="button" accessibilityLabel={date}
                    accessibilityState={{ disabled: date < today, selected }} disabled={date < today}
                    style={[styles.cell, styles.slot, selected && styles.selected]}
                    onPress={() => setDraft(date + ' ' + draftTime)}>
                    <Text style={[styles.number, selected && styles.light, date < today && styles.muted]}>{i + 1}</Text>
                  </Pressable>;
                })}
              </View>
            </> : <>
              <Text style={styles.heading}>Select time</Text>
              <View style={styles.row}>
                <TimeColumn label="Hour" first={1} count={12} selected={hour12} choose={n => chooseHour(n, period)} />
                <TimeColumn label="Minute" count={60} selected={minute}
                  choose={n => setDraft(draftDay + ' ' + twoDigits(hour) + ':' + twoDigits(n))} />
                <View style={[styles.column, { alignSelf: 'flex-start' }]}>
                  <Text style={styles.caption}>AM / PM</Text>
                  {(['AM', 'PM'] as const).map(option =>
                    <Pressable key={option} accessibilityRole="button" accessibilityLabel={option}
                      accessibilityState={{ selected: period === option }}
                      onPress={() => chooseHour(hour12, option)}
                      style={[styles.slot, period === option && styles.selected]}>
                      <Text style={[styles.number, period === option && styles.light]}>{option}</Text>
                    </Pressable>)}
                </View>
              </View>
            </>}
            <Text style={styles.caption}>{draftDay.split('-').reverse().join('/')} at {displayTime(draftTime)}</Text>
            <View style={styles.row}>
              <View style={styles.column}><Action label="Cancel" onPress={() => setMode(undefined)} /></View>
              <View style={styles.column}><Action primary label="Done" onPress={() => {
                onChange(draft);
                setMode(undefined);
              }} /></View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 12, backgroundColor: '#10112a99' },
  sheet: { width: '100%', maxWidth: 420, maxHeight: '90%', alignSelf: 'center', padding: 16, backgroundColor: 'white', borderRadius: 22 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  column: { flex: 1, gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.2857%' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#edeaff', borderRadius: 22 },
  slot: { height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  heading: { fontSize: 18, fontWeight: '800', textAlign: 'center', color: '#211c49' },
  caption: { color: '#565b71', textAlign: 'center', fontWeight: '600', paddingVertical: 5 },
  number: { color: '#211c49', fontWeight: '600', fontSize: 16 },
  selected: { backgroundColor: '#5741ce' },
  light: { color: 'white' },
  muted: { color: '#acaabd' },
});
