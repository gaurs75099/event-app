import { useFocusEffect } from 'expo-router';
import { type ComponentRef, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EventItem } from '../types';

type Message = { mine: boolean; body: string };
const rooms = new Map<string, Message[]>();

function append(id: string, message: Message) {
  const next = [...(rooms.get(id) ?? []), message].slice(-50);
  rooms.set(id, next);
  return next;
}

export function ChatComposer({ onSend, onFocus }: { onSend: (text: string) => void; onFocus: () => void }) {
  const [draft, setDraft] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const text = draft.trim();
  function send() {
    if (!text) return;
    onSend(text);
    setDraft('');
    requestAnimationFrame(() => input.current?.focus());
  }
  return <View style={styles.row}>
    <TextInput ref={input} accessibilityLabel="Message" placeholder="Message attendees"
      placeholderTextColor="#686b80" maxLength={500} value={draft} onChangeText={setDraft}
      onFocus={onFocus} returnKeyType="send" submitBehavior="submit" onSubmitEditing={send}
      style={styles.input} />
    <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!text}
      accessibilityState={{ disabled: !text }} onPress={send}
      style={({ pressed }) => [styles.send, !text && styles.disabled, pressed && styles.pressed]}>
      <Text style={styles.sendText}>Send</Text>
    </Pressable>
  </View>;
}

// Only compensate for the part of the window Android hasn't already resized.
export function keyboardOverlap(bottom: number, keyboardTop: number) {
  return Math.max(0, Math.ceil(bottom - keyboardTop));
}

export function composerPadding(safeBottom: number, overlap: number) {
  // Some Android windows include the full IME in the bottom safe area.
  return Math.max(safeBottom, overlap) + 8;
}

type Props = { children: ReactNode; event: EventItem; attending: boolean };

export function EventConversation({ children, event, attending }: Props) {
  const { id, location, hostName } = event;
  const [messages, setMessages] = useState(() => rooms.get(id) ?? []);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const container = useRef<ComponentRef<typeof View>>(null);
  const follow = useRef(false);
  const lastY = useRef(0);
  const [offset, setOffset] = useState(0);
  const [webInset, setWebInset] = useState(0);
  const [androidInset, setAndroidInset] = useState(0);
  const keyboardTop = useRef<number | undefined>(undefined);
  const measurement = useRef(0);
  const insets = useSafeAreaInsets();

  const measureKeyboard = useCallback(() => {
    const top = keyboardTop.current;
    const id = ++measurement.current;
    if (top === undefined) {
      setAndroidInset(0);
      return;
    }
    // Measure the outer view so the inset applied to its child cannot feed back.
    container.current?.measureInWindow((_, y, _width, height) => {
      if (id === measurement.current && keyboardTop.current === top && height > 0) {
        // Android measures relative to the visible window, while screenY includes the status bar.
        const screenHeight = Dimensions.get('screen').height;
        const bottom = Math.min(screenHeight, y + height + insets.top);
        setAndroidInset(keyboardOverlap(bottom, top));
      }
    });
  }, [insets.top]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !attending) return;
    function update(top?: number) {
      keyboardTop.current = top;
      measureKeyboard();
    }
    const show = Keyboard.addListener('keyboardDidShow', event => update(event.endCoordinates.screenY));
    const hide = Keyboard.addListener('keyboardDidHide', () => update());
    update(Keyboard.metrics()?.screenY);
    return () => {
      show.remove();
      hide.remove();
      keyboardTop.current = undefined;
    };
  }, [attending, measureKeyboard]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !attending) return;
    const viewport = window.visualViewport;
    if (!viewport) return;
    function update() {
      if (viewport) setWebInset(Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop));
    }
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, [attending]);

  useFocusEffect(useCallback(() => {
    if (!attending) return;
    function poll() {
      const room = rooms.get(id);
      if (!room) return;
      setMessages(room[room.length - 1]?.mine
        ? append(id, { mine: false, body: 'Thanks for checking in! We meet at ' + location + '.' })
        : room);
    }
    poll();
    const timer = setInterval(poll, 3000);
    return () => clearInterval(timer);
  }, [attending, id, location]));

  function showLatest() {
    if (follow.current && attending) scroll.current?.scrollToEnd({ animated: false });
  }

  return <View ref={container} style={styles.page} collapsable={false}
    onLayout={() => {
      if (Platform.OS === 'ios') container.current?.measureInWindow((_, y) => setOffset(y));
      if (Platform.OS === 'android' && attending) measureKeyboard();
    }}>
    <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === 'ios' && attending}
      keyboardVerticalOffset={offset} style={{ flex: 1, marginBottom: attending ? webInset : 0 }}>
      <ScrollView ref={scroll} style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'} onLayout={showLatest} onContentSizeChange={() => requestAnimationFrame(showLatest)}
        onScroll={({ nativeEvent: e }) => {
          const y = e.contentOffset.y;
          const nearBottom = e.contentSize.height - e.layoutMeasurement.height - y < 64;
          // Content growth can fire scroll events without the reader scrolling up.
          if (nearBottom || y < lastY.current) follow.current = nearBottom;
          lastY.current = y;
        }} scrollEventThrottle={64} contentContainerStyle={{ paddingBottom: attending ? 12 : insets.bottom + 24 }}>
        {children}
        {attending && <View style={styles.thread}>
          <Text style={styles.title}>Attendee chat</Text>
          <Text style={styles.note}>Demo room with simulated replies</Text>
          {!messages.length && <Text style={styles.note}>Start the conversation.</Text>}
          {messages.map((message, index) => <View key={index} style={[styles.bubble, message.mine && styles.mine]}>
            <Text style={styles.author}>{message.mine ? 'You' : hostName}</Text>
            <Text style={styles.body}>{message.body}</Text>
          </View>)}
        </View>}
      </ScrollView>
      {attending && <View style={[styles.footer, { paddingBottom: Platform.OS === 'android' ? composerPadding(insets.bottom, androidInset) : Math.max(8, insets.bottom) }]}>
        <ChatComposer onFocus={() => { follow.current = true; showLatest(); }} onSend={body => {
          follow.current = true;
          setMessages(append(id, { mine: true, body }));
          requestAnimationFrame(showLatest);
        }} />
      </View>}
    </KeyboardAvoidingView>
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f6f7fb' },
  thread: { width: '100%', maxWidth: 760, alignSelf: 'center', gap: 10, padding: 20 },
  title: { fontSize: 20, fontWeight: '800', color: '#211c49' },
  note: { color: '#565b71' },
  bubble: { alignSelf: 'flex-start', maxWidth: '85%', padding: 12, borderRadius: 16, borderBottomLeftRadius: 4, backgroundColor: 'white' },
  mine: { alignSelf: 'flex-end', backgroundColor: '#e8e4ff', borderBottomLeftRadius: 16, borderBottomRightRadius: 4 },
  author: { color: '#4836ac', fontWeight: '700', marginBottom: 3 },
  body: { color: '#211c49', fontSize: 16, lineHeight: 22 },
  footer: { backgroundColor: 'white', borderTopWidth: 1, borderColor: '#e4e4ee', paddingTop: 8 },
  row: { width: '100%', maxWidth: 760, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  input: { flex: 1, minWidth: 0, minHeight: 48, backgroundColor: '#f3f3f9', borderRadius: 24, fontSize: 16, color: '#211c49', paddingHorizontal: 16, paddingVertical: 10 },
  send: { backgroundColor: '#5741ce', borderRadius: 24, minHeight: 48, paddingHorizontal: 18, justifyContent: 'center' },
  disabled: { backgroundColor: '#75708b' },
  pressed: { opacity: 0.8 },
  sendText: { color: 'white', fontWeight: '700', fontSize: 16 },
});
