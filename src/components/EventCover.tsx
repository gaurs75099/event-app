import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';
import { EventItem } from '../types';

import { covers } from '../data/covers';

export function EventCover({ event, height }: { event: EventItem; height: number }) {
  const [failed, setFailed] = useState('');
  return (
    <View style={{ height, backgroundColor: '#312764', alignItems: 'center', justifyContent: 'center' }}>
      <Image source={covers[event.category]} contentFit="cover" style={{ width: "100%", height: "100%" }} />
      {failed !== event.imageUrl && (
        <Image source={event.imageUrl} contentFit="cover" cachePolicy="memory-disk"
          accessibilityLabel={event.title} onError={() => setFailed(event.imageUrl)}
          style={{ position: 'absolute', width: '100%', height: '100%' }} />
      )}
    </View>
  );
}
