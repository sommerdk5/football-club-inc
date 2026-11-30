import React from 'react';
import { Image, Text, View, type ImageSourcePropType } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COUNTRY_LABELS } from '@/game/playerNames';
import { useColors } from '@/hooks/useColors';
import { F } from '@/components/ui';

const FLAGS: Readonly<Record<string, ImageSourcePropType>> = {
  DK: require('../assets/flags/dk.png'), GB: require('../assets/flags/gb.png'),
  DE: require('../assets/flags/de.png'), FR: require('../assets/flags/fr.png'),
  ES: require('../assets/flags/es.png'), PT: require('../assets/flags/pt.png'),
  BR: require('../assets/flags/br.png'), JP: require('../assets/flags/jp.png'),
  KR: require('../assets/flags/kr.png'), CN: require('../assets/flags/cn.png'),
  NG: require('../assets/flags/ng.png'),
};

/** Fixed-size local flag; the country label remains available to VoiceOver. */
export function PlayerNationality({ nationality, showLabel = false }: { nationality?: string; showLabel?: boolean }) {
  const c = useColors();
  const label = COUNTRY_LABELS[nationality ?? 'ZZ'] ?? COUNTRY_LABELS.ZZ;
  const source = nationality ? FLAGS[nationality] : undefined;
  return (
    <View accessible accessibilityLabel={`Nationality: ${label}`}
      style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0, gap: 6, minHeight: 20 }}>
      {source ? <Image source={source} accessible={false} resizeMode="contain" style={{ width: 20, height: 14 }} />
        : <Ionicons name="globe-outline" size={16} color={c.mutedForeground} accessible={false} />}
      {showLabel && <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>{label}</Text>}
    </View>
  );
}
