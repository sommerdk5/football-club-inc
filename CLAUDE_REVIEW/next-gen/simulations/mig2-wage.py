#!/usr/bin/env python3
"""MIG2 (plan/14 §2): unpaid share = waived / (paid + waived) of wages + luxury tax due, by window.
Migrated: REC @100/@400 (mlong, 20 seeds, 300 h after the update). Fresh: 'wfresh FIN' (FIN prog40, 10 seeds, 700 h, hourly series)
at the same club age (window starts at the update hour of the save type) and at the same hours after start."""
import json, numpy as np
WIN = ((0, 10), (10, 40), (40, 60), (60, 100), (100, 300))
def share(rows, a, b, ip, iw):
    p = sum(x[ip] for x in rows if a < x[0] <= b); w = sum(x[iw] for x in rows if a < x[0] <= b); return w / (p + w) if p + w > 0 else 0.0
def fmt(v): v = np.array(v) * 100; return f"{v.mean():.1f} ({np.percentile(v, 10):.0f}–{np.percentile(v, 90):.0f})"
fresh = [json.loads(l) for l in open('out/mig2-wfresh.jsonl')]
mig = [json.loads(l) for l in open('out/mig2-mlong.jsonl')]
print('| Gruppe | n | ' + ' | '.join(f'+{a}–{b} t' for a, b in WIN) + ' |')
print('|---|---|' + '---|' * len(WIN))
for at in (100, 400):
    rs = [r for r in mig if r['tag'] == f'LONG @{at}']
    print(f"| REC @{at} migreret (timer efter opdatering) | {len(rs)} | " + ' | '.join(fmt([share(r['hourlyW'], at + a, at + b, 6, 7) for r in rs]) for a, b in WIN) + ' |')
    print(f"| Frisk FIN prog 40, samme klubalder ({at}+) | {len(fresh)} | " + ' | '.join(fmt([share(r['hourly'], at + a, at + b, 11, 12) for r in fresh]) for a, b in WIN) + ' |')
print(f"| Frisk FIN prog 40, fra start (0+) | {len(fresh)} | " + ' | '.join(fmt([share(r['hourly'], a, b, 11, 12) for r in fresh]) for a, b in WIN) + ' |')
