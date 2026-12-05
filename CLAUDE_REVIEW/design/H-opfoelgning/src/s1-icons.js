// FCI icon set – PROTOTYPE (S1). Own vector art, 24-pt grid, 2-pt stroke, round caps/joins
// (matches SF Symbols "regular/medium"). `sf` = closest SF Symbol for native tab bar/menus.
// Game icons also have a filled "badge" variant via badge(name).
(function () {
  const I = {
    // ---- navigation ----
    club:     { sf: 'house.fill', d: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-5.5h-5V21H5a1 1 0 0 1-1-1z"/><path d="M12 5V2.5h4l-1 1.2 1 1.3h-4"/>' },
    squad:    { sf: 'person.2.fill', d: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><path d="M15.5 4.9a3.2 3.2 0 0 1 0 6.2M17.5 14.3c2.1.7 3.5 2.8 3.5 5.7"/>' },
    league:   { sf: 'trophy.fill', d: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5"/><path d="M12 14v3.5M8.5 21h7M9.5 17.5h5l.5 3.5h-6z"/>' },
    business: { sf: 'building.2.fill', d: '<path d="M3 20h18"/><path d="M4.5 20v-7.5L12 9l7.5 3.5V20"/><path d="M4.5 12.5 3 9.5 12 5l9 4.5-1.5 3"/><path d="M8 20v-4h8v4M8 13h8"/>' },
    more:     { sf: 'ellipsis', d: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>' },
    // ---- game ----
    cash:     { sf: 'dollarsign.circle.fill', d: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="6" opacity=".45"/><path d="M14.3 9.6c-.4-.9-1.3-1.4-2.4-1.4-1.4 0-2.3.7-2.3 1.8 0 2.5 4.9 1.4 4.9 4 0 1.1-1 1.9-2.5 1.9-1.2 0-2.1-.5-2.6-1.4M12 6.8v1.4M12 15.9v1.3"/>' },
    clubcash: { sf: 'banknote.fill', d: '<rect x="2.5" y="6.5" width="19" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M5.5 9.5v5M18.5 9.5v5"/>' },
    income:   { sf: 'chart.line.uptrend.xyaxis', d: '<path d="M3 17.5 9 11.5l4 4 8-8"/><path d="M15.5 7.5H21V13"/>' },
    wage:     { sf: 'creditcard', d: '<path d="M3 7.5h18v10H3z"/><path d="M3 11h18M6.5 15h4"/>' },
    trophy:   { sf: 'trophy.fill', d: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5"/><path d="M12 14v3.5M8.5 21h7M9.5 17.5h5l.5 3.5h-6z"/>' },
    youth:    { sf: 'leaf.fill', d: '<path d="M12 21v-8"/><path d="M12 13c0-4 2.5-7 7.5-7.5C19.5 10 16.5 13 12 13z"/><path d="M12 15.5C12 12.5 10 10 5 9.5c0 3.5 2.5 6 7 6z"/>' },
    homegrown:{ sf: 'house.and.flag', d: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M12 20v-4.5"/><path d="M12 15.5c0-2.3 1.5-3.8 4-4 0 2.4-1.6 4-4 4zM12 17c0-1.8-1.2-3-3.2-3.2 0 1.9 1.3 3.2 3.2 3.2z"/>' },
    stadium:  { sf: 'sportscourt.fill', d: '<ellipse cx="12" cy="13.5" rx="9.5" ry="5.5"/><ellipse cx="12" cy="13.5" rx="5" ry="2.6"/><path d="M2.5 13.5V10c0-3 4.3-5.5 9.5-5.5s9.5 2.5 9.5 5.5v3.5"/><path d="M5 5.5V3M19 5.5V3"/>' },
    training: { sf: 'figure.run', d: '<path d="M9 20 12 5l3 15"/><path d="M5.5 20h13M10.2 14h3.6M11.1 9.5h1.8"/>' },
    matchday: { sf: 'whistle', d: '<circle cx="9" cy="14.5" r="5.5"/><path d="M12.8 10.5 21 8.5V13l-6.4 1.2"/><circle cx="9" cy="14.5" r="1.6" fill="currentColor"/><path d="M6 5.5 7.5 8M10.5 4v2.8"/>' },
    coach:    { sf: 'list.clipboard.fill', d: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5"/><path d="m8.5 10 1.2 1.2 2-2.2M13.5 10.2h2M8.5 15l1.2 1.2 2-2.2M13.5 15.2h2"/>' },
    kit:      { sf: 'tshirt.fill', d: '<path d="M8.5 3.5 3 6.5l2 4.5 2-1V21h10V10l2 1 2-4.5-5.5-3c-.5 1.6-1.8 2.5-3.5 2.5S9 5.1 8.5 3.5z"/>' },
    scout:    { sf: 'binoculars.fill', d: '<circle cx="7" cy="15.5" r="3.5"/><circle cx="17" cy="15.5" r="3.5"/><path d="M10.5 15.5h3M5 12.5 7 5h3l.5 7.5M19 12.5 17 5h-3l-.5 7.5"/>' },
    ball:     { sf: 'soccerball', d: '<circle cx="12" cy="12" r="9"/><path d="m12 8.2 3.3 2.4-1.3 3.9h-4l-1.3-3.9z"/><path d="M12 3v5.2M15.3 10.6l5-1.6M14 14.5l3 4.3M10 14.5l-3 4.3M8.7 10.6l-5-1.6"/>' },
    star:     { sf: 'star.fill', d: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>' },
    levelup:  { sf: 'chevron.up.2', d: '<path d="m6 13 6-6 6 6M6 19l6-6 6 6"/>' },
    promote:  { sf: 'arrow.up.circle', d: '<circle cx="12" cy="12" r="9"/><path d="M12 16.5v-9M8 11.5l4-4 4 4"/>' },
    release:  { sf: 'rectangle.portrait.and.arrow.right', d: '<path d="M13 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h7"/><path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5"/>' },
    fans:     { sf: 'person.3.fill', d: '<circle cx="12" cy="7.5" r="2.7"/><circle cx="5.5" cy="10" r="2.1"/><circle cx="18.5" cy="10" r="2.1"/><path d="M7 20c0-3 2.2-5.3 5-5.3s5 2.3 5 5.3M2 19.5c0-2.3 1.4-4 3.5-4M22 19.5c0-2.3-1.4-4-3.5-4"/>' },
    ticket:   { sf: 'ticket.fill', d: '<path d="M3 8a2 2 0 0 0 0 4 2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 0 0-4V6H3z" transform="translate(0 -1)"/><path d="M14 6v2M14 11v2M14 16v1"/>' },
    calendar: { sf: 'calendar', d: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h2M12 14h2M16 14h.5M8 17h2M12 17h2"/>' },
    clock:    { sf: 'clock', d: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>' },
    legend:   { sf: 'laurel.leading', d: '<path d="M8 20C4.5 17.5 3 13.5 4 8.5M16 20c3.5-2.5 5-6.5 4-11.5"/><path d="M4.6 16c1.5-.2 2.7.3 3.4 1.4M3.6 12.2c1.5.1 2.5.8 3 2M4 8.5c1.2.5 1.8 1.4 2 2.6M19.4 16c-1.5-.2-2.7.3-3.4 1.4M20.4 12.2c-1.5.1-2.5.8-3 2M20 8.5c-1.2.5-1.8 1.4-2 2.6"/><path d="m12 6 1.3 2.6 2.8.4-2 2 .5 2.8L12 12.5l-2.6 1.3.5-2.8-2-2 2.8-.4z"/>' },
    records:  { sf: 'chart.bar.fill', d: '<path d="M4 20h16"/><path d="M6.5 20v-6h3v6M10.5 20V8h3v12M14.5 20v-9h3v9"/><path d="m12 3 .7 1.3 1.4.2-1 1 .2 1.4L12 6.2l-1.3.7.2-1.4-1-1 1.4-.2z"/>' },
    history:  { sf: 'book.closed.fill', d: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/><path d="M9 7.5h6"/>' },
    shop:     { sf: 'bag.fill', d: '<path d="M5 8h14l-1 12.5H6z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>' },
    sponsor:  { sf: 'play.rectangle.fill', d: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>' },
    lock:     { sf: 'lock.fill', d: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.5v2.5"/>' },
    check:    { sf: 'checkmark.circle.fill', d: '<circle cx="12" cy="12" r="9"/><path d="m7.5 12.3 3 3 6-6.3"/>' },
    info:     { sf: 'info.circle', d: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/>' },
    settings: { sf: 'gearshape', d: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.8"/>' },
    chevron:  { sf: 'chevron.right', d: '<path d="m9.5 6 6 6-6 6"/>' },
    plus:     { sf: 'plus', d: '<path d="M12 5v14M5 12h14"/>' },
    warning:  { sf: 'exclamationmark.triangle.fill', d: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>' },
    cup:      { sf: 'medal.fill', d: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.7 6 3h4l2 5 2-5h4l-2.5 7.7"/><path d="m12 12.6.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z"/>' },
  };
  const stroke = (name, size = 24, color = 'currentColor', sw = 2) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name].d}</svg>`;
  // Badge = filled rounded square ("game icon"), used for currencies/rewards/facilities.
  const BADGE = {
    cash: ['#F4C430', '#7A5A00'], clubcash: ['#1B7A43', '#FFF8EC'], trophy: ['#F4C430', '#14213D'], cup: ['#F4C430', '#14213D'],
    youth: ['#DDF2E3', '#12592F'], homegrown: ['#DDF2E3', '#12592F'], stadium: ['#14213D', '#F4C430'], training: ['#FF8A3D', '#14213D'],
    coach: ['#24345E', '#FFF8EC'], kit: ['#4F7CFF', '#FFF8EC'], scout: ['#24345E', '#FFF8EC'], fans: ['#FCE0D7', '#A3254F'],
    legend: ['#14213D', '#F4C430'], records: ['#FFF0BF', '#7A5A00'], income: ['#DDF2E3', '#12592F'], matchday: ['#14213D', '#FFF8EC'],
    ticket: ['#FFF0BF', '#7A5A00'], history: ['#24345E', '#F4C430'], sponsor: ['#E3E3CF', '#14213D'], star: ['#F4C430', '#14213D'],
  };
  const badge = (name, size = 40, radius) => {
    const [bg, fg] = BADGE[name] || ['#E3E3CF', '#14213D'];
    const r = radius ?? Math.round(size * 0.28);
    return `<span class="ibadge" style="display:inline-grid;place-items:center;width:${size}px;height:${size}px;border-radius:${r}px;background:${bg};color:${fg};box-shadow:inset 0 -2px 0 rgba(0,0,0,.12)">${stroke(name, Math.round(size * 0.6), fg, 2.2)}</span>`;
  };
  // Coin = the money glyph used inline next to every cash amount.
  const coin = (size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12.8" r="10" fill="#C99A0E"/><circle cx="12" cy="11.6" r="10" fill="#F4C430"/><circle cx="12" cy="11.6" r="7" fill="none" stroke="#C99A0E" stroke-width="1.4"/><path d="M14.3 9.2c-.4-.9-1.3-1.4-2.4-1.4-1.4 0-2.3.7-2.3 1.8 0 2.5 4.9 1.4 4.9 4 0 1.1-1 1.9-2.5 1.9-1.2 0-2.1-.5-2.6-1.4M12 6.4v1.4M12 15.5v1.3" fill="none" stroke="#7A5A00" stroke-width="1.9" stroke-linecap="round"/></svg>`;
  window.FCI_ICONS = I; window.icon = stroke; window.badge = badge; window.coin = coin;
})();
