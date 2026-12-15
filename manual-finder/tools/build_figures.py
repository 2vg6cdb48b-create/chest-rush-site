#!/usr/bin/env python3
"""Build manual-finder/figures.json from the per-model source files in data/sources/.

Each source file holds the figures for one boiler range, taken from its official
installation and servicing manual, with page references and verbatim quotes so they
can be checked. The app only gets what it shows (no quotes).

`fire` is how to force the boiler to maximum rate (high fire) and minimum rate (low fire)
for combustion analysis, and how to leave that mode: steps for max, min and exit, notes,
the PDF page to open the manual at, and verbatim quotes.

`fan` is the fan pressure test (Worcester): for each size, the reading range where the
heat exchanger needs cleaning and where it doesn't, how to take it, notes and quotes.

Also applies `new` (a range not yet in the index) and `addGc` (natural gas GC numbers
from the manual that the index is missing) to the data block in index.html.

Usage: python3 tools/build_figures.py
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'data' / 'sources'
OUT = ROOT / 'figures.json'
INDEX = ROOT / 'index.html'
NA = 'not stated in manual'
KINDS = {'', 'service', 'commissioning'}


def txt(v):
    v = '' if v is None else str(v).strip()
    return v or NA


def https(u):
    return isinstance(u, str) and u.startswith('https://')


def build_one(d, errors):
    i = d['id']
    out = {}
    m = d.get('manual') or {}
    if https(m.get('url')):
        out['m'] = {'url': m['url'], 'title': m.get('title', ''), 'edition': m.get('edition', '')}
    L = d.get('limits')
    if L and L.get('rows'):
        rows = []
        for r in L['rows']:
            k = r.get('kind', '') or ''
            if k not in KINDS:
                errors.append(f'{i}: bad limit kind {k!r}')
            rows.append([r['check'], txt(r.get('max')), txt(r.get('min')), k])
        out['L'] = {'rows': rows, 'notes': L.get('notes') or [], 'ref': L.get('ref', '')}
    G = d.get('gas')
    if G and (G.get('inlet') or G.get('rates')):
        out['G'] = {'inlet': txt(G.get('inlet')), 'rates': [[r.get('size', ''), txt(r.get('max')), txt(r.get('min'))] for r in G.get('rates') or []], 'ref': G.get('ref', '')}
    S = d.get('service')
    if S:
        p = S.get('pdfPage')
        if p is not None and not (isinstance(p, int) and p > 0):
            errors.append(f'{i}: service.pdfPage must be a positive whole number, got {p!r}')
            p = None
        out['S'] = {'page': p, 'ref': S.get('ref', ''), 'replace': S.get('replace') or [], 'check': S.get('checklist') or []}
    parts = [[p['name'], p['number'], p.get('ref', '')] for p in d.get('parts') or [] if p.get('number')]
    if parts:
        out['P'] = parts
    if d.get('partsNote'):
        out['PN'] = d['partsNote']
    faults = [[f['code'], f.get('meaning', ''), f.get('check', '')] for f in d.get('faults') or [] if f.get('code')]
    if faults:
        out['F'] = faults
        out['FR'] = d.get('faultsRef', '')
    H = d.get('fire')
    if H:
        p = H.get('pdfPage')
        if p is not None and not (isinstance(p, int) and p > 0):
            errors.append(f'{i}: fire.pdfPage must be a positive whole number, got {p!r}')
            p = None
        if H.get('found'):
            if not H.get('max') and not H.get('min'):
                errors.append(f'{i}: fire found but no max or min steps')
            if not H.get('quotes'):
                errors.append(f'{i}: fire found but no quotes from the manual')
            out['H'] = {'page': p, 'ref': H.get('ref', ''), 'max': H.get('max') or [], 'min': H.get('min') or [],
                        'exit': H.get('exit') or [], 'notes': H.get('notes') or []}
        else:
            out['H'] = {'page': p, 'ref': H.get('ref', ''), 'none': (H.get('notes') or [NA])[0]}
    FP = d.get('fan')
    if FP and FP.get('found'):
        p = FP.get('pdfPage')
        if p is not None and not (isinstance(p, int) and p > 0):
            errors.append(f'{i}: fan.pdfPage must be a positive whole number, got {p!r}')
            p = None
        if not FP.get('sizes'):
            errors.append(f'{i}: fan found but no sizes')
        if not FP.get('quotes'):
            errors.append(f'{i}: fan found but no quotes from the manual')
        out['FP'] = {'page': p, 'ref': FP.get('ref', ''), 'sizes': [[s.get('size', ''), txt(s.get('clean')), txt(s.get('ok'))] for s in FP.get('sizes') or []],
                     'how': FP.get('how') or [], 'notes': FP.get('notes') or []}
    if out and 'm' not in out:
        errors.append(f'{i}: figures given but no https manual url')
    return out


def main():
    errors = []
    sources = sorted(SRC.glob('*.json'))
    if not sources:
        sys.exit('No source files in ' + str(SRC))
    html = INDEX.read_text()
    mt = re.search(r'(<script id="data" type="application/json">\n)(.*?)(\n</script>)', html, re.S)
    data = json.loads(mt.group(2))
    by_id = {b['id']: b for b in data['boilers']}
    figs = {}
    for f in sources:
        d = json.loads(f.read_text())
        i = d['id']
        new = d.get('new')
        if new and i not in by_id:
            b = {'id': i, 'b': new['b'], 'r': new['r'], 't': new.get('t', ''), 'v': new.get('v') or [], 'd': [x for x in new.get('d') or [] if https(x[1])], 's': new.get('s', '') if https(new.get('s', '')) else ''}
            # keep brands together in the list
            last = max((n for n, x in enumerate(data['boilers']) if x['b'] == b['b']), default=len(data['boilers']) - 1)
            data['boilers'].insert(last + 1, b)
            by_id[i] = b
        if i not in by_id:
            errors.append(f'{i}: not in the index and no `new` entry')
            continue
        have = {re.sub(r'\D', '', g[1]) for g in by_id[i]['v']}
        for g in d.get('addGc') or []:
            if re.sub(r'\D', '', g[1]) not in have:
                by_id[i]['v'].append([g[0], g[1]])
                have.add(re.sub(r'\D', '', g[1]))
        # give ranges without a manual link (or GC source) the manual the figures came from
        mu = (d.get('manual') or {}).get('url')
        if https(mu) and not by_id[i]['d']:
            by_id[i]['d'] = [['Installation & servicing', mu]]
        if https(mu) and d.get('addGc') and not by_id[i]['s']:
            by_id[i]['s'] = mu
        out = build_one(d, errors)
        if out:
            figs[i] = out
    if errors:
        print('\n'.join(errors))
        sys.exit(1)
    OUT.write_text(json.dumps({'v': 1, 'b': figs}, ensure_ascii=False, separators=(',', ':')) + '\n')
    block = '{"brands":[\n' + ',\n'.join(json.dumps(b, ensure_ascii=False, separators=(',', ':')) for b in data['brands']) + '\n],\n"boilers":[\n' + ',\n'.join(json.dumps(b, ensure_ascii=False, separators=(',', ':')) for b in data['boilers']) + '\n]}'
    INDEX.write_text(html[:mt.start(2)] + block + html[mt.end(2):])
    print(f'{len(figs)} ranges with figures; index has {len(data["boilers"])} ranges')


if __name__ == '__main__':
    main()
