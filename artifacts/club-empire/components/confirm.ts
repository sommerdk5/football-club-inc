import { Alert, Platform } from 'react-native';

/**
 * Asks before an irreversible action (selling a player, letting staff go).
 * Same pattern as the "Reset club" confirmation: native Alert with a red
 * destructive button, window.confirm on web.
 */
export function confirmDestructive(title: string, body: string, actionLabel: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`)) onConfirm();
    return;
  }
  Alert.alert(title, body, [
    { text: 'Cancel', style: 'cancel' },
    { text: actionLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
