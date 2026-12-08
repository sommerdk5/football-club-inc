import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { capacities, facilityPrice, moneyMult, stadiumPrice, standLevels, STANDS, type Action } from '@/game/engine';
import { type GroundTarget, type FacilityKey } from '@/game/grounds';
import { money, useGameActions, useGameSelector } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { Btn, F, Muted } from '@/components/ui';
import { SurfaceStatusBar } from '@/components/SurfaceStatusBar';
import { OfficeDetail } from '@/components/OfficePanel';
import { OFFICES } from '@/game/offices';
import { fs } from '@/components/typography';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';

export type UpgradeTarget = GroundTarget | { kind: 'build-stadium' };
const FACILITY_NAMES: Record<FacilityKey, string> = {
  coaches: 'Coaches', balls: 'Training balls', equipment: 'Kit & equipment', lockers: 'Changing rooms',
  pitch: 'Training pitch', clubhouse: 'Clubhouse', recruitment: 'Recruitment office', social: 'SoMe center',
};
const STADIUM_NAMES = { north: 'North End', south: 'South End', east: 'East Stand', west: 'Main Stand', vip: 'VIP boxes',
  food: 'Food stalls', shop: 'Fan shop', parking: 'Parking', toilets: 'Toilets', staff: 'Stewards', marketing: 'Marketing center' };

/** A map tap selects an upgrade. It never spends game cash until Build/Upgrade is pressed. */
export function GroundUpgrade({ target, onClose }: { target: UpgradeTarget | null; onClose: () => void }) {
  const c = useColors(), insets = useSafeAreaInsets();
  const { dispatch } = useGameActions();
  // Closed: select a constant so the always-mounted sheet never re-renders on the tick.
  // Open: follow the live game (it shows available cash).
  const game = useGameSelector((g) => (target ? g : null));
  // N-2 (onboarding.roadFirst): title-case "Open Stadium" on the flag-ON path; OFF keeps the RC text.
  const roadFirst = useFeatureFlag('onboarding.roadFirst');
  if (!game || !target) return null;
  // The Recruitment Office is a one-time office now; its old facility tap routes here.
  const officeKey = target.kind === 'office' ? target.key : target.kind === 'facility' && target.key === 'recruitment' ? 'recruitment' : null;
  if (officeKey) {
    const o = OFFICES.find(x => x.key === officeKey)!;
    return <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <SurfaceStatusBar surface="dimmedModal" />
      <View style={{ flex: 1, backgroundColor: `${c.foreground}88`, justifyContent: 'flex-end' }}>
        <Pressable testID="ground-upgrade-backdrop" accessibilityRole="button" accessibilityLabel="Close office" onPress={onClose} style={{ flex: 1 }} />
        <View accessibilityViewIsModal style={{ backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: insets.bottom + 20, maxHeight: '85%' }}>
          <ScrollView contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
            <Text style={{ color: c.primary, fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.5 }}>CLUB OFFICE · GAME CASH</Text>
            <Text accessibilityRole="header" style={{ color: c.foreground, fontFamily: F.b, fontSize: 24 }}>{o.name}</Text>
            <OfficeDetail office={officeKey} />
            <Btn kind="ghost" testID="ground-upgrade-close" label="Back to club grounds" onPress={onClose} />
          </ScrollView>
        </View>
      </View>
    </Modal>;
  }
  if (target.kind === 'office') return null;
  const building = target.kind === 'build-stadium';
  const facility = target.kind === 'facility';
  const title = building ? 'Build your Senior stadium' : facility ? FACILITY_NAMES[target.key] : STADIUM_NAMES[target.key];
  const level = building ? Number(game.stadiumOwned) : facility ? game.facilities[target.key] : game.stadium[target.key];
  const price = building ? game.config.prices.stadium : facility ? facilityPrice(game, target.key) : stadiumPrice(game, target.key);
  const vipLocked = target.kind === 'stadium' && target.key === 'vip' && standLevels(game) < 4;
  const stadiumNeeded = target.kind === 'stadium' && !game.stadiumOwned && ((STANDS as readonly string[]).includes(target.key) || target.key === 'vip');
  const reason = building && game.stadiumOwned ? 'Your stadium is already built.'
    : stadiumNeeded ? 'Build your Senior stadium first.'
    : vipLocked ? 'VIP boxes need at least 4 stand levels.'
    : game.cash < price ? `Need ${money(price - game.cash)} more game cash.` : '';
  const action: Action = building ? { type: 'build-stadium' } : facility ? { type: 'buy', key: target.key } : { type: 'stadium', key: target.key };
  const capacity = facility && target.key in capacities(game) ? capacities(game)[target.key as keyof ReturnType<typeof capacities>] : undefined;
  const detail = building
    ? `A one-time ${money(price)} purchase using game cash. Required alongside 11 Senior players and enough shared resources to unlock league football. Starts with ${game.config.baseCapacity} places; buy each stand separately.`
    : facility && target.key === 'pitch'
      ? 'Adds one real training pitch to the club world and capacity for 10 players. Pan across the grounds to see every purchased pitch.'
      : facility && target.key === 'lockers'
        ? 'Adds changing-room space to your clubhouse and capacity for 10 players.'
        : facility && target.key === 'social'
          ? `Your club's social media team. Earns ${money(game.config.socialIncome * moneyMult(game))}/min per level in game cash, no running cost.`
        : facility && target.key === 'coaches'
          ? 'Adds one coach for five players. Coaches have a regular wage; the world shows representative staff at larger clubs.'
          : target.kind === 'stadium' && (STANDS as readonly string[]).includes(target.key)
            ? `Adds ${game.config.standCapacity} seats on this side of your stadium. The other three sides are unchanged.`
            : 'Uses the same upgrades, prices and running costs as Business. The club world reflects what you actually own.';

  return <Modal transparent visible animationType="fade" onRequestClose={onClose}>
    <SurfaceStatusBar surface="dimmedModal" />
    <View style={{ flex: 1, backgroundColor: `${c.foreground}88`, justifyContent: 'flex-end' }}>
      <Pressable testID="ground-upgrade-backdrop" accessibilityRole="button" accessibilityLabel="Close upgrade" onPress={onClose} style={{ flex: 1 }} />
      <View accessibilityViewIsModal style={{ backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: insets.bottom + 20, maxHeight: '80%', gap: 14 }}>
        <ScrollView contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
          <Text style={{ color: c.primary, fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.5 }}>CLUB INVESTMENT · GAME CASH</Text>
          <Text accessibilityRole="header" style={{ color: c.foreground, fontFamily: F.b, fontSize: 24 }}>{title}</Text>
          <Muted>{detail}</Muted>
          <Text style={{ color: c.foreground, fontFamily: F.s, fontSize: 15 }}>{building ? game.stadiumOwned ? 'Already built' : 'Not built yet' : `Owned: ${level}`}{capacity !== undefined ? ` · supports ${capacity} players` : ''}</Text>
          <View style={{ backgroundColor: reason ? c.muted : c.primarySoft, borderColor: reason ? c.unavailableEdge : c.primary, borderWidth: 1.5, borderRadius: 16, padding: 12, gap: 2 }}>
            <Text style={{ color: reason ? c.unavailableForeground : c.primaryEdge, fontFamily: F.b, fontSize: 20, fontVariant: ['tabular-nums'] }}>{money(price)} game cash</Text>
            <Muted>Available: {money(game.cash)}. No real-money purchase.</Muted>
          </View>
          <Btn testID={building ? 'ground-build-stadium' : `ground-upgrade-${target.key}`} label={building ? 'Build stadium' : facility ? 'Buy upgrade' : 'Build / upgrade'} sub={money(price)}
            disabled={Boolean(reason)} reason={reason}
            onPress={() => { dispatch(action); onClose(); }} />
          {stadiumNeeded && <Btn testID="ground-go-build-stadium" kind="dark" label={roadFirst ? 'Open Stadium' : 'Open stadium'} onPress={() => { onClose(); router.push({ pathname: '/business', params: { tab: 'stadium' } }); }} />}
          <Btn kind="ghost" testID="ground-upgrade-close" label="Back to club grounds" onPress={onClose} />
        </ScrollView>
      </View>
    </View>
  </Modal>;
}
