import React from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { officeBoost, ownsOffice } from '@/game/offices';
import { STANDS, campaignPrice, positiveFanGain, economy, matchdayForecast, moneyMult, sponsorReady, sponsorUnlocked, stadiumPrice, standLevels, type Game, type StadiumKey } from '@/game/engine';
import { StockCard } from '@/components/StockCard';
import { fmtDuration, money, useGameActions, useGameSelector } from '@/context/GameContext';
import { sameIgnoringTick } from '@/game/gameViews';
import { shallowEqual } from '@/game/gameStore';
import { useColors } from '@/hooks/useColors';
import { Bar, Btn, Card, CostBtn, F, Muted } from '@/components/ui';
import { confirmDestructive } from '@/components/confirm';
import { fs } from '@/components/typography';

type Cover = 'toilets' | 'food' | 'parking' | 'staff';
export const STAND_NAMES: Record<string, string> = { north: 'North End', south: 'South End', east: 'East Stand', west: 'Main Stand' };

function coverTone(v: number, c: ReturnType<typeof useColors>) {
  return v >= 1 ? c.turf : v >= 0.8 ? c.accent : c.alert;
}

function BuyBtn({ g, k }: { g: Game; k: StadiumKey }) {
  const { dispatch } = useGameActions();
  const p = stadiumPrice(g, k);
  const vipLocked = k === 'vip' && standLevels(g) < 4;
  const needsGround = !g.stadiumOwned && ((STANDS as readonly string[]).includes(k) || k === 'vip');
  return (
    <CostBtn small testID={`stadium-${k}`} label={vipLocked ? 'Locked' : 'Build'} sub={money(p)} cost={p}
      disabled={needsGround || vipLocked} reason={needsGround ? 'Build your Senior stadium first.' : 'VIP boxes need at least 4 stand levels.'}
      onPress={() => dispatch({ type: 'stadium', key: k })} />
  );
}

function ItemRow({ g, k, name, effect, cover, downsize, i }: { g: Game; k: StadiumKey; name: string; effect: string; cover?: number; downsize?: 'staff' | 'marketing'; i: number }) {
  const c = useColors();
  const { dispatch } = useGameActions();
  return (
    <Animated.View entering={FadeInDown.delay(i * 50).duration(260)} style={{ gap: 6, paddingTop: 10, borderTopWidth: i ? 1 : 0, borderColor: c.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: c.secondary, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.b, color: c.accent, fontSize: 14 }}>{g.stadium[k]}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.b, fontSize: 15, color: c.foreground }}>{name}</Text>
          <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground, lineHeight: 16 }}>{effect}</Text>
        </View>
        <BuyBtn g={g} k={k} />
      </View>
      {cover !== undefined && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}><Bar value={Math.min(1, cover)} color={coverTone(cover, c)} height={6} /></View>
          <Text style={{ width: 92, textAlign: 'right', fontFamily: F.s, fontSize: fs(11), color: cover >= 1 ? c.positive : cover >= 0.8 ? c.foreground : c.destructive }}>
            {cover >= 1 ? 'Covered' : `${Math.round(cover * 100)}% of need`}
          </Text>
        </View>
      )}
      {downsize && (
        <View style={{ alignSelf: 'flex-start' }}>
          <Btn small kind="ghost" testID={`downsize-${k}`} label="Reduce one" disabled={g.stadium[k] <= 0} reason="Nothing left to reduce."
            onPress={() => confirmDestructive(`Reduce ${name} by one?`, `${name} goes from ${g.stadium[k]} to ${g.stadium[k] - 1}.`, 'Reduce',
              () => dispatch({ type: 'downsize', key: downsize }))} />
        </View>
      )}
    </Animated.View>
  );
}

/** Sponsor bonus: its cooldown follows active play time, so this card follows the tick on its own. */
function SponsorCard() {
  const c = useColors();
  const { dispatch } = useGameActions();
  const cfg = useGameSelector((g) => g.config);
  const { sUnl, sRdy, wait } = useGameSelector((g) => {
    const sUnl = sponsorUnlocked(g), sRdy = sponsorReady(g);
    return { sUnl, sRdy, wait: sUnl && !sRdy ? fmtDuration(g.sponsorReadyAt - g.activeSeconds) : '' };
  }, shallowEqual);
  return (
    <Card style={{ flex: 1, backgroundColor: c.goldSoft, borderColor: c.accent }} kicker="Sponsor" title={sRdy ? 'Bonus ready' : sUnl ? 'Cooling down' : 'Locked'}>
      <Muted>{money(cfg.rewardMin)} to {money(cfg.rewardMax)} from a local sponsor, capped at {cfg.rewardNetMinutes} minutes of your net income.</Muted>
      <Btn testID="sponsor" small kind="gold" label={sRdy ? 'Collect' : sUnl ? wait : 'After season 1'}
        disabled={!sRdy} reason={!sUnl ? 'Sponsor bonus opens after your first full season.' : 'Sponsor bonus is cooling down.'}
        onPress={() => dispatch({ type: 'sponsor' })} />
    </Card>
  );
}

export function StadiumPanel() {
  const c = useColors();
  const { dispatch } = useGameActions();
  // Cash and the sponsor cooldown are followed by CostBtn / SponsorCard, not by the whole panel.
  const g = useGameSelector((x) => x, sameIgnoringTick);
  const cfg = g.config, f = matchdayForecast(g), mm = moneyMult(g);
  const fill = f.capacity ? f.attendance / f.capacity : 0;
  const camp = campaignPrice(g);
  const eco = economy(g);
  const svc: { k: StadiumKey; name: string; effect: string; cover?: Cover; down?: 'staff' | 'marketing' }[] = [
    { k: 'toilets', name: 'Toilets', effect: `Each block serves ${cfg.serviceCapacity} fans.`, cover: 'toilets' },
    { k: 'food', name: 'Food stalls', effect: `Serves ${cfg.serviceCapacity} fans each. Stores ${cfg.stockPerLevel} of each food and drink.`, cover: 'food' },
    { k: 'parking', name: 'Parking', effect: `+${cfg.parkingPerLevel} spaces. ${Math.round(cfg.parkingRatio * 100)}% of fans drive.`, cover: 'parking' },
    { k: 'staff', name: 'Stewards', effect: `Each looks after ${cfg.staffCapacity} fans. Wage ${money(cfg.staffWage)}/min.`, cover: 'staff', down: 'staff' },
  ];
  const biz: { k: StadiumKey; name: string; effect: string; down?: 'marketing' }[] = [
    { k: 'vip', name: 'VIP boxes', effect: `+${cfg.vipSeats} seats at ${cfg.vipMultiplier}x ticket price. Needs 4 stand levels.` },
    { k: 'shop', name: 'Fan shop', effect: `Serves ${cfg.serviceCapacity} fans. Stores ${cfg.stockPerLevel} of each merch item.` },
    { k: 'marketing', name: 'Marketing center', effect: `+${positiveFanGain(g, cfg.marketingFans).toFixed(1)} fans per match before rounding and ceiling, and ${money(cfg.sponsorPerMarketing * mm * officeBoost(g, 'sponsorship', 'sponsors'))}/min sponsorship per level${ownsOffice(g, 'sponsorship') ? ' incl. Sponsorship Office' : ''}. Now ${money(eco.sponsors)}/min total.`, down: 'marketing' },
  ];
  return (
    <>
      {!g.stadiumOwned && <Card kicker="Senior ground" title="Build your stadium">
        <Muted>A separate one-time purchase using game cash. League football requires this stadium, at least 11 Senior players and sufficient shared resources. Stands and VIP boxes are separate upgrades.</Muted>
        <CostBtn testID="build-stadium" label="Build Senior stadium" sub={`${money(cfg.prices.stadium)} game cash`}
          cost={cfg.prices.stadium} short={(n) => `Need ${money(n)} more game cash`}
          onPress={() => dispatch({ type: 'build-stadium' })} />
      </Card>}
      <Card style={{ backgroundColor: c.secondary, borderColor: c.navySoft }}>
        <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.6, color: c.accent }}>NEXT MATCHDAY FORECAST</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
          <Text style={{ fontFamily: F.b, fontSize: 40, color: c.secondaryForeground, fontVariant: ['tabular-nums'] }}>{f.attendance}</Text>
          <Text style={{ fontFamily: F.s, fontSize: 16, color: c.secondaryForeground, opacity: 0.6, marginBottom: 8 }}>/ {f.capacity} seats</Text>
        </View>
        <Bar value={fill} color={fill >= 1 ? c.accent : c.primary} track="#ffffff1c" height={10} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {[['Fans', String(g.fans)], ['Want in', String(f.demand)], ['Happy', `${Math.round(f.satisfaction * 100)}%`]].map(([l, v]) => (
            <View key={l} style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.m, fontSize: fs(10), letterSpacing: 1, color: c.accent }}>{l.toUpperCase()}</Text>
              <Text style={{ fontFamily: F.b, fontSize: 17, color: c.secondaryForeground }}>{v}</Text>
            </View>
          ))}
        </View>
        {f.warnings.length > 0 ? f.warnings.map((w) => (
          <View key={w} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: c.navySoft, borderRadius: 10, padding: 8 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.accent }} />
            <Text style={{ flex: 1, fontFamily: F.m, fontSize: 12, color: c.secondaryForeground }}>{w}</Text>
          </View>
        )) : <Text style={{ fontFamily: F.m, fontSize: 12, color: '#9BE5AE' }}>Everything runs smoothly. Happy fans bring friends.</Text>}
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Card style={{ flex: 1, backgroundColor: c.primarySoft, borderColor: c.primary }} kicker="Campaign" title={g.campaign ? 'Booked' : 'Fill the ground'}>
          <Muted>+{Math.round(cfg.campaignBoost * 100)}% crowd and extra new fans next match.</Muted>
          <CostBtn testID="campaign" small label={g.campaign ? 'Running' : 'Book'} sub={g.campaign ? 'next match' : money(camp)}
            cost={camp} disabled={g.campaign} reason="Already booked for the next match."
            onPress={() => dispatch({ type: 'campaign' })} />
        </Card>
        <SponsorCard />
      </View>

      <Card kicker="Seats" title="The four stands" right={<Text style={{ fontFamily: F.b, color: c.primary }}>{f.capacity} seats</Text>}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {STANDS.map((k, i) => (
            <Animated.View key={k} entering={FadeInDown.delay(i * 60).duration(260)} style={{ flexBasis: '47%', flexGrow: 1, backgroundColor: c.background, borderRadius: 14, padding: 10, gap: 6 }}>
              <Text style={{ fontFamily: F.b, fontSize: 14, color: c.foreground }}>{STAND_NAMES[k]}</Text>
              <View style={{ flexDirection: 'row', gap: 2, height: 22, alignItems: 'flex-end' }}>
                {Array.from({ length: 8 }).map((_, j) => (
                  <View key={j} style={{ flex: 1, height: 6 + j * 2, borderRadius: 2, backgroundColor: j < g.stadium[k] ? g.club.primary : c.muted }} />
                ))}
              </View>
              <Muted>Level {g.stadium[k]} · +{cfg.standCapacity} seats</Muted>
              <BuyBtn g={g} k={k} />
            </Animated.View>
          ))}
        </View>
      </Card>

      <Card kicker="Fan comfort" title="Services">
        {svc.map((s, i) => <ItemRow key={s.k} g={g} k={s.k} name={s.name} effect={s.effect} cover={s.cover ? f.cover[s.cover] : undefined} downsize={s.down as 'staff' | undefined} i={i} />)}
      </Card>

      <Card kicker="Commercial" title="Money makers">
        {biz.map((s, i) => <ItemRow key={s.k} g={g} k={s.k} name={s.name} effect={s.effect} downsize={s.down} i={i} />)}
      </Card>

      <StockCard />
    </>
  );
}
