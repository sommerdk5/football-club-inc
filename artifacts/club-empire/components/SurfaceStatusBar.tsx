// Round 3 TF-A-03 (flag ui.statusBarLight): sets the status bar style for the surface under it
// (components/statusBarShell.ts). Renders nothing with the flag OFF (RC). expo-status-bar stacks
// like React Native's StatusBar: the most recently mounted one wins, and unmounting restores the
// previous style, so a modal sets its own style while it is open.
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { statusBarStyleFor, type StatusSurface } from '@/components/statusBarShell';

export function SurfaceStatusBar({ surface }: { surface: StatusSurface }) {
  const on = useFeatureFlag('ui.statusBarLight');
  if (!on) return null;
  return <StatusBar style={statusBarStyleFor(surface)} animated />;
}
