import { cleaningCost, economy, facilityPrice, GOODS, goodBuyPrice, goodSellPrice, matchdayForecast, positiveFanGain, recruitInterval, seasonSponsorship, ticketRevenue, type Game } from './engine';
import { ownsOffice, type OfficeKey } from './offices';

/** Read-only counterfactuals: the UI uses the same computations as actual debits. */
export function officePreview(g: Game, key: OfficeKey): string[] {
  const before: Game = { ...g, offices: { ...g.offices, [key]: false } };
  const after: Game = { ...g, offices: { ...g.offices, [key]: true } };
  const from = ownsOffice(g, key) ? before : g;
  const to = ownsOffice(g, key) ? g : after;
  const e0 = economy(from), e1 = economy(to);
  const money = (n: number, decimals = 2) => `$${n.toFixed(decimals)}`;
  const pair = (label: string, a: number, b: number, unit = '', decimals = 2) =>
    `${label}: ${money(a, decimals)} → ${money(b, decimals)}${unit}`;
  const common = () => pair('Current net', e0.net, e1.net, '/min', 4);
  switch (key) {
    case 'recruitment': {
      const interval = recruitInterval(g);
      return [
        `Automatic recruitment: one Child every ${interval.toFixed(2)}s while running, affordable and within capacity.`,
        `Recruit fee stays ${money(g.config.recruitCost)}. Manual recruitment is unchanged.`,
        `Added running upkeep: ${money(g.config.facilityUpkeep * Math.max(1, g.facilities.recruitment) * (ownsOffice(g, 'finance') ? 1 - g.config.officeEffects.facilityUpkeep : 1) * (ownsOffice(g, 'headquarters') ? 1 - g.config.officeEffects.headquarters : 1), 4)}/min while running. Pause it at no charge.`,
        ...(g.facilities.recruitment > 1 ? [`Your previously purchased speed (${g.facilities.recruitment} legacy levels) is retained, including after pausing.`] : []),
      ];
    }
    case 'hr':
      return [pair('Next coach', facilityPrice(from, 'coaches'), facilityPrice(to, 'coaches')),
        pair('Total wages (coaches only discounted)', e0.wages, e1.wages, '/min', 4), common()];
    case 'finance': return [pair('Building upkeep', e0.upkeep, e1.upkeep, '/min', 4), common()];
    case 'scouting': return [
      `Automatic interval: ${recruitInterval(from).toFixed(2)}s → ${recruitInterval(to).toFixed(2)}s.`,
      `${(g.config.officeEffects.recruitSpeed * 100).toFixed(0)}% more recruits per time, not ${ (g.config.officeEffects.recruitSpeed * 100).toFixed(0)}% less time. Needs Recruitment Office running, cash and capacity.`,
      'Manual recruitment and the SoMe center stay unchanged.',
    ];
    case 'maintenance': return [pair('Player maintenance', e0.maintenance, e1.maintenance, '/min', 4), common()];
    case 'marketing': return [
      `Example positive gain: +${positiveFanGain(from, 10).toFixed(2)} → +${positiveFanGain(to, 10).toFixed(2)} fans, before final rounding and ceiling.`,
      'Existing fans, fan losses and the division ceiling are unchanged.',
    ];
    case 'sponsorship': return [pair('Passive sponsors', e0.sponsors, e1.sponsors, '/min', 4),
      pair('Top-three season sponsorship', seasonSponsorship(from), seasonSponsorship(to)), 'No extra multiplier on IAP, ads or the capped free sponsor bonus.', common()];
    case 'ticket': {
      const att = matchdayForecast(g).attendance;
      return [pair(`Tickets at ${att} spectators (including VIP)`, ticketRevenue(from, att), ticketRevenue(to, att)), 'Forecast only; actual attendance and VIP demand determine matchday income.'];
    }
    case 'commercial': return GOODS.filter(x => x.kind === 'shop').map(x => pair(`${x.name} / unit`, goodSellPrice(from, x.key), goodSellPrice(to, x.key)));
    case 'logistics': return [...GOODS.map(x => pair(`${x.name} / unit`, goodBuyPrice(from, x.key), goodBuyPrice(to, x.key))), 'Also applies to restocking. HQ does not add another stock discount.'];
    case 'headquarters':
      return [pair('Wages', e0.wages, e1.wages, '/min', 4), pair('Player maintenance', e0.maintenance, e1.maintenance, '/min', 4),
        pair('Building upkeep', e0.upkeep, e1.upkeep, '/min', 4),
        pair('Forecast match cleaning', cleaningCost(from, matchdayForecast(g).attendance), cleaningCost(to, matchdayForecast(g).attendance)),
        'Applied once after the individual discounts. No discount on investments, training, recruitment or stock.', common()];
  }
}
