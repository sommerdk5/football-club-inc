#!/usr/bin/env python3
"""FINAL (plan/13): builds out/final-cal2.jsonl (re-tagged copies, no new runs) so final-gates.ts can evaluate the
calibration variants as '<prefix> free|paid1|dolphin|whale'. Usage: python3 final-retag.py; then
tsx ... final-gates.ts cal2 <P40|K94P30|K96P35|K94P35|NOSTAR>   and   final-gates.ts gates FIN"""
import json
M = {'cal k94 p30': 'K94P30 free', 'cal k96 p35': 'K96P35 free', 'cal k94 p35': 'K94P35 free', 'cal NOSTAR p30': 'NOSTAR free'}
with open('out/final-cal2.jsonl', 'w') as out:
    for l in open('out/final-cal.jsonl'):
        r = json.loads(l); r['tag'] = M.get(r['tag'], r['tag']); out.write(json.dumps(r) + '\n')   # 'P40 paid1|dolphin|whale' keep their tag
    for l in open('out/final-gates.jsonl'):
        r = json.loads(l)
        if r['tag'] == 'FIN prog40': r['tag'] = 'P40 free'; out.write(json.dumps(r) + '\n')
        elif r['tag'] == 'ALT D1only k96': r['tag'] = 'ALT free'; out.write(json.dumps(r) + '\n')
