// WP16-lite: one line per staged group with its Undo button (A-UX-20). No absolute overlay:
// render it in the normal layout (e.g. above the list).
import React from 'react';
import { Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Btn, F } from '@/components/ui';
import type { PendingQueue } from '@/game/squad/queue';

export function UndoBar({ queue, onUndo }: { queue: PendingQueue; onUndo: (id: number) => void }) {
  const c = useColors();
  if (!queue.groups.length) return null;
  return (
    <View style={{ gap: 6 }}>
      {queue.groups.map((g) => (
        <View key={g.id} accessible accessibilityLabel={`${g.label}. Pending. Undo available for a few seconds.`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderRadius: 12, paddingHorizontal: 12, backgroundColor: c.secondary }}>
          <Text style={{ flex: 1, fontFamily: F.s, fontSize: 14, color: c.secondaryForeground }}>{g.label}</Text>
          <Btn small kind="gold" testID={`undo-${g.id}`} label="Undo" onPress={() => onUndo(g.id)} />
        </View>
      ))}
    </View>
  );
}
