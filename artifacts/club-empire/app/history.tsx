// WP14a: History hub route. Only reachable while `history.hub` is on; with the flag off it goes
// straight back to Club (RC unchanged). The tab entry is Dev-2's (kontrakter/wp14a-entry.md).
import React from 'react';
import { Redirect } from 'expo-router';
import { PauseWhenBlurred } from '@/context/GameContext';
import { HistoryScreen } from '@/components/history/HistoryScreen';
import { useHistoryFlag } from '@/components/history/useHistoryFlag';
import { SurfaceStatusBar } from '@/components/SurfaceStatusBar';

export default function HistoryRoute() {
  const on = useHistoryFlag();
  if (!on) return <Redirect href="/" />;
  // Round 3 TF-A-03: this stack route keeps the default light system header, so dark status bar text.
  return <PauseWhenBlurred><SurfaceStatusBar surface="lightHeader" /><HistoryScreen /></PauseWhenBlurred>;
}
