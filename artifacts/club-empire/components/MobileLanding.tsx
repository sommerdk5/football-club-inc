import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';

/** No gameplay, save loading, shop session, payment or app download on web. */
export function MobileLanding() {
  const c = useColors();
  return (
    <View style={[s.page, { backgroundColor: c.secondary }]}>
      <View style={[s.mark, { borderColor: c.accent }]}>
        <Text style={[s.monogram, { color: c.accent }]}>FC</Text>
      </View>
      <Text accessibilityRole="header" style={[s.title, { color: c.secondaryForeground }]}>Football Club Inc</Text>
      <Text style={[s.subtitle, { color: c.accent }]}>Idle Football Tycoon</Text>
      <Text style={[s.slogan, { color: c.secondaryForeground }]}>Build a club. Build an empire.</Text>
      <View style={[s.notice, { backgroundColor: c.navySoft }]}>
        <Text style={[s.noticeText, { color: c.secondaryForeground }]}>A mobile game in development. iOS first, Android later.</Text>
        <Text style={[s.noticeText, { color: c.secondaryForeground }]}>Not released yet. There is no browser game or checkout on this page.</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, minHeight: '100%', alignItems: 'center', justifyContent: 'center', padding: 28, gap: 16 },
  mark: { width: 76, height: 88, borderWidth: 3, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  monogram: { fontFamily: 'system-ui', fontWeight: '700', fontSize: 28 },
  title: { fontFamily: 'system-ui', fontWeight: '700', fontSize: 30, textAlign: 'center' },
  subtitle: { fontFamily: 'system-ui', fontWeight: '600', fontSize: 18, textAlign: 'center' },
  slogan: { fontFamily: 'system-ui', fontSize: 16, textAlign: 'center' },
  notice: { maxWidth: 420, borderRadius: 18, padding: 20, marginTop: 16, gap: 12 },
  noticeText: { fontFamily: 'system-ui', fontSize: 14, lineHeight: 22, textAlign: 'center' },
});
