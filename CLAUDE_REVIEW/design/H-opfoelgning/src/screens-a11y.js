// Accessibility examples: Dynamic Type (Larger Text, xxxLarge ≈ 135 % of the default) on the Senior list.
// Rule: content text scales fully; the HUD is capped at 1.3x (maxFontSizeMultiplier) and lets the club name
// truncate; rows grow taller and wrap their meta line instead of truncating it. (Reduce Motion: see match-era-*.)
const SQ = require('./screens-squad');
const DT = `<style>
.scroll .rt{font-size:20px;line-height:25px;white-space:normal}
.scroll .rs,.scroll .cb,.scroll .meta{font-size:17.5px;line-height:23px}
.scroll .meta{flex-wrap:wrap;white-space:normal;row-gap:4px}
.scroll .ct{font-size:23px;line-height:29px}
.scroll .ck,.scroll .secl .t,.scroll .secl .r{font-size:16px;line-height:21px}
.scroll .tag{font-size:16px;height:28px}
.scroll .posc{font-size:16px;height:26px}
.scroll .stars{font-size:17px}
.scroll .act{font-size:18px;min-width:92px;height:auto;min-height:52px;padding:4px 10px}.scroll .act small{font-size:16px}
.scroll .lines span{font-size:16px}.scroll .lines b{font-size:28px;line-height:30px}
.dseg div{font-size:15.6px;height:60px}.dseg div b{font-size:24px;line-height:26px}
.hud .kick,.hud .netline{font-size:15.6px;line-height:19px}.hud .club{font-size:22px;line-height:27px}.hud .cash{font-size:33.8px;line-height:34px}
.hud .hud-top{height:58px}
</style>`;
function dynamicType() {
  return SQ['squad-senior-1000h']().replace('</head>', DT + '</head>').replace('PROTOTYPE · SQUAD · SENIOR · 1000 H', 'PROTOTYPE · LARGER TEXT · xxxLARGE (≈135 %)')
    .replace('Positions, ★ and prices illustrative', 'Dynamic Type · HUD capped at 1.3×');
}
module.exports = { 'a11y-dynamic-type-senior': dynamicType };
