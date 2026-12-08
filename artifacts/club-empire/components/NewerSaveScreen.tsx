// A-SAV-05: the stored save was made by a newer app version. Nothing was read into the game,
// backed up, migrated or overwritten, and there is deliberately no "Start new club" here: the only
// ways forward are updating the app or trying again. Rendered by GameProvider (WP02 integration).
import React from 'react';
import { Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Btn, F } from '@/components/ui';

export function NewerSaveScreen({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  const c = useColors();
  return (
    <View testID="newer-save" style={{ flex: 1, backgroundColor: c.secondary, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
      <Text accessibilityRole="header" style={{ color: c.secondaryForeground, fontFamily: F.b, fontSize: 20, textAlign: 'center' }}>Update Football Club Inc</Text>
      <Text style={{ color: c.secondaryForeground, opacity: 0.85, fontFamily: F.r, fontSize: 15, textAlign: 'center' }}>
        {message ?? 'This save was made by a newer version of Football Club Inc. Update the app to continue playing it.'}
      </Text>
      <Text style={{ color: c.secondaryForeground, opacity: 0.75, fontFamily: F.r, fontSize: 13, textAlign: 'center' }}>
        Your club is safe on this device. Nothing has been changed or deleted.
      </Text>
      <Btn label="Try again" onPress={onRetry} kind="gold" testID="newer-save-retry" />
    </View>
  );
}
