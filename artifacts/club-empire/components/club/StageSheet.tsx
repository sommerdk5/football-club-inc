// WP15: the stage-change sheet (A-UX-40). Shown once when the stage goes up while the screen is
// open; a stage never goes back (A-UX-43). Final art follows BP3: text and the stage strip only.
import React from 'react';
import { Modal, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { Btn, F, Muted } from '@/components/ui';
import { SurfaceStatusBar } from '@/components/SurfaceStatusBar';
import { StageBadge } from './StageBadge';
import type { StadiumStageView } from './stadiumStage';

export function StageSheet({ view, onClose }: { view: StadiumStageView | null; onClose: () => void }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={!!view} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SurfaceStatusBar surface="pageSheet" />
      {view && (
        <ScrollView style={{ backgroundColor: c.card }} contentContainerStyle={{ padding: 20, paddingTop: 28, paddingBottom: insets.bottom + 30, gap: 12 }}>
          <Text accessibilityRole="header" style={{ fontFamily: F.b, fontSize: 26, color: c.foreground }}>New stadium stage: {view.name}</Text>
          <StageBadge view={view} />
          <Muted>{view.next ? `Next: ${view.next.name}. ${view.next.hint}` : 'Your stadium has reached its highest stage for now.'}</Muted>
          <Btn testID="stage-sheet-close" label="Continue" onPress={onClose} />
        </ScrollView>
      )}
    </Modal>
  );
}
