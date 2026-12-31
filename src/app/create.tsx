import { StartPicker } from '../components/StartPicker';
import { nextHour } from '../utils/date';
import { type ComponentRef, useRef, useState } from 'react';
import { router } from 'expo-router';
import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import * as Picker from 'expo-image-picker';
import { Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { Action, LocationButton } from '../components/Actions';
import { CategoryTabs } from '../components/CategoryTabs';
import { useEvents } from '../store/EventsContext';
import { Category, Point } from '../types';
import { Errors, Field, fieldKeys, fields, validateEvent } from '../utils/eventForm';

export default function CreateScreen() {
  const { create } = useEvents();
  const [values, setValues] = useState(() => ({ title: '', hostName: '', location: '', start: nextHour(), description: '' }));
  const inputs = useRef<Partial<Record<Field, ComponentRef<typeof TextInput> | null>>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [category, setCategory] = useState<Category>('Other');
  const [coordinates, setCoordinates] = useState<Point>();
  const [photo, setPhoto] = useState<Picker.ImagePickerAsset>();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function pick() {
    setError('');
    try {
      const result = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });
      if (!result.canceled) setPhoto(result.assets[0]);
    } catch {
      setError('Could not open your photos. Check permissions and try again.');
    }
  }

  async function save() {
    const { errors: issues, date } = validateEvent(values);
    setErrors(issues);
    setError('');
    const first = fieldKeys.find(key => issues[key]);
    if (first) inputs.current[first]?.focus();
    if (first || !date) return;
    setBusy('Saving...');
    const id = 'local-' + Date.now();
    let copy: File | undefined;
    try {
      let imageUrl = '';
      if (photo && Platform.OS === 'web') {
        const file = photo.file ?? await (await fetch(photo.uri)).blob();
        if (file.size > 1500000) return setError('Choose an image under 1.5 MB for browser storage.');
        imageUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      } else if (photo) {
        const source = new File(photo.uri);
        copy = new File(Paths.document, id + source.extension);
        await source.copy(copy);
        imageUrl = copy.uri;
      }
      await create({ title: values.title.trim(), hostName: values.hostName.trim(), location: values.location.trim(), description: values.description.trim(), category, coordinates, id, date: date.toISOString(), attendeeCount: 0, imageUrl });
    } catch {
      setError('Unable to save. Check available storage and try again.');
      try { if (copy?.exists) copy.delete(); } catch { /* Keep the original save error visible. */ }
      return;
    } finally {
      setBusy('');
    }
    router.replace({ pathname: '/event/[id]', params: { id } });
  }

  return <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ padding: 20, gap: 14, maxWidth: 680, width: '100%', alignSelf: 'center', paddingBottom: 60 }}>
    <Text style={{ fontSize: 22, fontWeight: '800', color: '#211c49' }}>Event cover</Text>
    <Text style={{ color: '#565b71', lineHeight: 21 }}>Choose one photo for your event. It stays on this device. Skip this step to use the category artwork.</Text>
    {photo && <Image source={photo.uri} style={{ height: 180, borderRadius: 16 }} />}
    <Action label={photo ? 'Change cover' : 'Choose cover photo (optional)'} onPress={pick} />
    {photo && <Action label="Remove photo" onPress={() => setPhoto(undefined)} />}
    <Text style={{ fontSize: 18, fontWeight: '700', color: '#211c49' }}>Category</Text>
    <CategoryTabs selected={category} hideAll onChange={value => value !== 'All' && setCategory(value)} />
    {fieldKeys.map(key => {
      const field = fields[key];
      const message = errors[key];
      return <View key={key}>
        <Text style={{ fontWeight: '600', marginBottom: 6, color: '#211c49' }}>{field.label}</Text>
        {key === 'start' ? <StartPicker value={values.start} disabled={!!busy} onChange={start => {
          const next = { ...values, start };
          setValues(next);
          setErrors(prev => ({ ...prev, start: validateEvent(next).errors.start }));
        }} /> : <TextInput ref={input => { inputs.current[key] = input; }}
          accessibilityLabel={field.label} accessibilityHint={message ?? field.placeholder}
          placeholder={field.placeholder} placeholderTextColor="#64677c"
          value={values[key]} multiline={key === 'description'} editable={!busy}
          maxLength={field.max}
          textAlignVertical={key === 'description' ? 'top' : 'center'}
          onBlur={() => {
            const issue = validateEvent(values).errors[key];
            setErrors(prev => ({ ...prev, [key]: issue }));
          }}
          onChangeText={text => {
            const next = { ...values, [key]: text };
            setValues(next);
            if (message) {
              const issue = validateEvent(next).errors[key];
              setErrors(prev => ({ ...prev, [key]: issue }));
            }
          }}
          style={{ backgroundColor: 'white', color: '#211c49', padding: 14, fontSize: 16,
            borderWidth: 1, borderColor: message ? '#b42338' : '#d8d9e6',
            borderRadius: 12, minHeight: key === 'description' ? 108 : 48 }} />}
        {!!message && <Text accessibilityRole="alert" style={{ marginTop: 5, color: '#a32038' }}>{message}</Text>}
        {key === 'description' && <Text style={{ textAlign: 'right', color: '#565b71' }}>{values[key].length}/{field.max}</Text>}
      </View>;
    })}
    <Text style={{ fontWeight: '600', color: '#211c49' }}>Venue pin (optional)</Text>
    <LocationButton venue label="Pin my current location" point={coordinates} setPoint={setCoordinates} />
    {!coordinates && <Text style={{ color: '#565b71', lineHeight: 20 }}>No pin selected. Add one at the venue so people can find this event in Nearby.</Text>}
    {!!error && <Text accessibilityRole="alert" style={{ color: '#a32038' }}>{error}</Text>}
    <Action primary label={busy || 'Create event'} disabled={!!busy} onPress={save} />
  </ScrollView>;
}
