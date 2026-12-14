from small import *

# per-colour card counts (bonus), prestige of each colour's cards, tokens
ALICE2 = {'name': 'Alice', 'letter': 'A', 'color': '#8e2a20', 'prestige': 9, 'nobles': 1, 'reserved': [3, 2],
          'cards': {D: 1, S: 4, E: 2, R_: 0, O: 4}, 'cpts': {D: 0, S: 3, E: 1, R_: 0, O: 2},
          'tokens': {D: 1, S: 1, E: 0, R_: 2, O: 0, G: 1}, 'last': ('took', [D, S, R_])}
CARLO2 = {'name': 'Carlo', 'letter': 'C', 'color': '#2c4f5e', 'prestige': 11, 'nobles': 1, 'reserved': [3, 2],
          'cards': {D: 3, S: 4, E: 2, R_: 3, O: 2}, 'cpts': {D: 1, S: 4, E: 1, R_: 2, O: 0},
          'tokens': {D: 2, S: 1, E: 2, R_: 1, O: 2, G: 2}, 'last': ('bought a Tier II card', [])}
DANA2 = {'name': 'Dana', 'letter': 'D', 'color': '#4b5a23', 'prestige': 1, 'nobles': 0, 'reserved': [1],
         'cards': {D: 0, S: 1, E: 2, R_: 1, O: 0}, 'cpts': {D: 0, S: 0, E: 0, R_: 1, O: 0},
         'tokens': {D: 2, S: 0, E: 1, R_: 1, O: 3, G: 0}, 'last': ('took', [D, E, O])}
EARLY2 = {'name': 'Alice', 'letter': 'A', 'color': '#8e2a20', 'prestige': 0, 'nobles': 0, 'reserved': [1],
          'cards': {D: 0, S: 1, E: 0, R_: 0, O: 0}, 'cpts': {D: 0, S: 0, E: 0, R_: 0, O: 0},
          'tokens': {D: 1, S: 1, E: 1, R_: 1, O: 1, G: 0}, 'last': ('took', [D, E, O])}

TRAY = ('background:linear-gradient(180deg,#1f0f08,#341c10);box-shadow:inset 0 2px 5px rgba(0,0,0,.8),inset 0 0 0 1px rgba(0,0,0,.6),'
        '0 0 0 1px rgba(122,90,34,.7),0 1px 0 rgba(255,240,200,.4)')


def ncards(p):
    return sum(p['cards'].values())


def ngems(p):
    return sum(p['tokens'].values())


# ---- the two marks ----
def tile(kind, n, w, h):
    """card owned = paper"""
    if n == 0:
        return (f'<span style="width:{w}px;height:{h}px;border-radius:3px;border:1px dashed rgba(90,68,48,.45);box-sizing:border-box;display:grid;place-items:center">'
                f'{gem(kind, r(h*.3), extra="opacity:.25;filter:grayscale(1)")}</span>')
    edge = '#a99f90' if kind == 'diamond' else FILL[kind]
    return (f'<span style="width:{w}px;height:{h}px;border-radius:3px;box-sizing:border-box;background:linear-gradient(180deg,#fffaf0,#efe2c2);'
            f'border-bottom:{max(3, r(h*.12))}px solid {edge};box-shadow:0 0 0 1px rgba(42,27,16,.55),0 1px 2px rgba(0,0,0,.35);'
            f'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding-top:1px">'
            f'{gem(kind, r(h*.34))}<span style="font:900 {r(h*.52)}px/.95 {F_D};color:{INK};font-variant-numeric:lining-nums">{n}</span></span>')


def coin(kind, n, d):
    """gem in hand = coloured coin"""
    if n == 0:
        return f'<span style="width:{d}px;height:{d}px;border-radius:50%;box-sizing:border-box;border:1px dashed rgba(243,231,201,.28);display:block"></span>'
    txt = TXT.get(kind, '#fff')
    return (f'<span style="width:{d}px;height:{d}px;border-radius:50%;background:radial-gradient(circle at 35% 30%,{LIGHT[kind]},{FILL[kind]} 70%);'
            f'box-shadow:0 0 0 1.5px rgba(245,236,214,.85),0 0 0 2.5px {DARK[kind]},0 1px 2px rgba(0,0,0,.6);display:grid;place-items:center;'
            f'font:800 {r(d*.62)}px/1 {F_U};color:{txt};font-variant-numeric:tabular-nums">{n}</span>')


def card_glyph(h):
    return (f'<span aria-hidden="true" title="cards" style="width:{r(h*.62)}px;height:{h}px;border-radius:2px;background:linear-gradient(180deg,#fffaf0,#e7d8b3);'
            f'border-bottom:2px solid {GILT_DK};box-shadow:0 0 0 1px rgba(42,27,16,.55),2px -2px 0 -.5px #e4d6b2;box-sizing:border-box;display:block"></span>')


def coin_glyph(d):
    return (f'<span aria-hidden="true" title="gems" style="width:{d}px;height:{d}px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#f6dc92,{GILT_DK});'
            f'box-shadow:0 0 0 1px rgba(245,236,214,.7);display:block"></span>')


def ledger(p, k, gap_h=3):
    tw, th = r(27 * k), r(32 * k)
    cd = r(24 * k)
    pitch = r(33 * k)
    lab = r(13 * k)
    cols = 'grid-template-columns:' + f'{lab}px ' + ' '.join([f'{pitch}px'] * 6)
    top = f'<span style="display:grid;place-items:center">{card_glyph(r(13*k))}</span>'
    for g in ORDER:
        top += f'<span style="display:grid;place-items:center">{tile(g, p["cards"][g], tw, th)}</span>'
    top += '<span></span>'
    bot = f'<span style="display:grid;place-items:center">{coin_glyph(r(10*k))}</span>'
    for g in ALL6:
        bot += f'<span style="display:grid;place-items:center">{coin(g, p["tokens"][g], cd)}</span>'
    nc, ng = ncards(p), ngems(p)
    lbl = (f'{p["name"]} owns {nc} cards: ' + ', '.join(f'{p["cards"][g]} {g}' for g in ORDER)
           + f'. Holds {ng} gems: ' + ', '.join(f'{p["tokens"][g]} {g}' for g in ALL6))
    return (f'<span role="img" aria-label="{lbl}" style="position:relative;display:flex;flex-direction:column;gap:{gap_h}px;flex:none">'
            f'<span style="display:grid;{cols};padding:0 {r(3*k)}px">{top}</span>'
            f'<span style="display:grid;{cols};padding:{r(3*k)}px {r(3*k)}px;border-radius:{r(14*k)}px;{TRAY}">{bot}</span></span>')


def opp2(p, w, k=1.0, state='idle'):
    """compact opponent row. states: idle, active, offline, open"""
    st = parch_style(10)
    sub = ''
    crowns = ''.join(f'<span aria-hidden="true" style="width:{r(11*k)}px;height:{r(11*k)}px;border-radius:2px;background:linear-gradient(135deg,{GILT_HI},{GILT_DK});box-shadow:0 1px 2px rgba(0,0,0,.4)"></span>' for _ in range(p['nobles']))
    res = ''.join(tiny_back(t, r(11 * k)) for t in p['reserved'])
    sub = f'<span style="display:flex;align-items:center;gap:{r(4*k)}px">{res}{SPACER if (res and crowns) else ""}{crowns}</span>'
    chev = icon('left', r(14 * k), INK2, 2.2)
    if state == 'active':
        st += ';animation:candle 2.4s ease-in-out infinite;box-shadow:0 0 0 2px #f0cf75,0 0 22px 4px rgba(242,184,75,.55),0 10px 22px rgba(0,0,0,.5)'
        sub = (f'<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:10px;background:{INK};color:{GILT_HI};font:700 {max(10, r(11*k))}px/1.3 {F_SC}">'
               f'{icon("hourglass", r(11*k), GILT_HI, 2)}choosing · 0:24</span>')
    elif state == 'offline':
        st += ';filter:saturate(.35);opacity:.82'
        sub = (f'<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:10px;background:#4a3a2c;color:{CREAM};font:700 {max(10, r(11*k))}px/1.3 {F_SC}">'
               f'{icon("wifi-off", r(11*k), CREAM, 2)}away · 1:40</span>')
    elif state == 'open':
        st += f';box-shadow:0 0 0 2px {GILT_HI},0 0 0 4px rgba(26,18,12,.9),0 8px 18px rgba(0,0,0,.45)'
        chev = icon('left', r(14 * k), INK, 2.6)
    exp = 'true' if state == 'open' else 'false'
    return (f'<button type="button" aria-expanded="{exp}" aria-label="{p["name"]}, {p["prestige"]} prestige, {ncards(p)} cards, {ngems(p)} gems. Show details" '
            f'style="{st};width:{w}px;box-sizing:border-box;border:0;padding:{r(8*k)}px {r(10*k)}px {r(8*k)}px {r(8*k)}px;display:flex;align-items:center;gap:{r(9*k)}px;cursor:pointer;text-align:left;font:inherit;color:{INK}">'
            f'{grain("paper", .18, "multiply", 10)}'
            f'<span style="position:relative;display:flex;flex-direction:column;align-items:center;min-width:{r(34*k)}px">'
            f'<span style="font:900 {r(30*k)}px/.95 {F_D};color:{INK};font-variant-numeric:lining-nums">{p["prestige"]}</span>'
            f'<span style="font:700 {max(10, r(10*k))}px/1 {F_SC};color:{INK2};letter-spacing:.04em">prestige</span></span>'
            f'<span style="position:relative;display:flex;flex-direction:column;gap:{r(6*k)}px;flex:1;min-width:0">'
            f'<span style="display:flex;align-items:center;gap:{r(6*k)}px;min-width:0">{wax(p["letter"], r(22*k), p["color"])}'
            f'<span style="font:700 {r(17*k)}px/1.1 {F_D};color:{INK};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0">{p["name"]}</span>'
            f'<span style="margin-left:auto;opacity:.8">{chev}</span></span>{sub}</span>'
            f'{ledger(p, k)}</button>')


def sheet(p, w, k=1.0):
    """expanded details, opens to the left of the rail"""
    tw, th = r(26 * k), r(32 * k)
    cd = r(24 * k)
    hd = lambda t: f'<span style="font:700 {max(10, r(11*k))}px/1.2 {F_SC};letter-spacing:.08em;color:{INK2}">{t}</span>'
    rows = (f'<span></span><span style="display:flex;align-items:center;gap:5px">{card_glyph(r(12*k))}{hd("cards · keep")}</span>'
            f'<span style="display:flex;align-items:center;gap:5px">{coin_glyph(r(10*k))}{hd("gems · spend")}</span>{hd("can pay")}')
    for g in ALL6:
        n = p['cards'].get(g, 0)
        t = p['tokens'][g]
        if g == 'gold':
            ccell = f'<span style="font:italic 500 {r(13*k)}px/1 {F_U};color:{INK2}">no gold cards</span>'
            pay = f'<span style="font:700 {r(14*k)}px/1 {F_U};color:{INK2}">+{t} wild</span>'
        else:
            pts = p['cpts'][g]
            ptxt = f'<span style="font:500 {r(13*k)}px/1 {F_U};color:{INK2}">{pts} prestige</span>' if pts else ''
            ccell = f'<span style="display:flex;align-items:center;gap:{r(8*k)}px">{tile(g, n, tw, th)}{ptxt}</span>'
            pay = f'<span style="font:900 {r(22*k)}px/1 {F_D};color:{INK};font-variant-numeric:lining-nums">{n + t}</span>'
        rows += (f'<span style="display:grid;place-items:center">{gem(g, r(20*k))}</span>{ccell}'
                 f'<span style="display:flex;align-items:center"><span style="padding:{r(3*k)}px;border-radius:{r(16*k)}px;{TRAY}">{coin(g, t, cd)}</span></span>{pay}')
    table = (f'<div style="position:relative;display:grid;grid-template-columns:{r(24*k)}px 1fr auto {r(62*k)}px;column-gap:{r(14*k)}px;row-gap:{r(6*k)}px;align-items:center">{rows}</div>')
    cp = sum(p['cpts'].values())
    res = ''.join(f'<span style="display:flex;flex-direction:column;align-items:center;gap:3px">{tiny_back(t, r(22*k))}<span style="font:700 {max(10, r(11*k))}px/1 {F_SC};color:{INK2}">tier {"I"*t}</span></span>' for t in p['reserved'])
    verb, gs = p['last']
    last = f'Last turn: {verb}' + (' ' + ', '.join(gs) if gs else '') + ''.join(f'<span style="display:inline-block;vertical-align:-2px;margin-left:3px">{gem(x, r(14*k))}</span>' for x in gs)
    ntxt = f'{p["nobles"]} noble · {3*p["nobles"]}' if p['nobles'] else 'no nobles'
    head = (f'<div style="position:relative;display:flex;align-items:center;gap:{r(10*k)}px">{wax(p["letter"], r(30*k), p["color"])}'
            f'<span style="display:flex;flex-direction:column;gap:3px;flex:1"><span style="font:800 {r(20*k)}px/1 {F_D}">{p["name"]}</span>'
            f'<span style="font:500 {r(13*k)}px/1.2 {F_U};color:{INK2}">{p["prestige"]} prestige = {cp} from cards + {3*p["nobles"]} from nobles</span></span>'
            f'<span role="button" aria-label="Close" style="width:{max(36, r(36*k))}px;height:{max(36, r(36*k))}px;border-radius:8px;display:grid;place-items:center;box-shadow:inset 0 0 0 1px rgba(122,90,34,.45)">{icon("x", r(16*k), INK, 2.2)}</span></div>')
    foot = (f'<div style="position:relative;display:flex;align-items:flex-end;gap:{r(16*k)}px;padding-top:{r(10*k)}px;border-top:1px solid rgba(122,90,34,.3)">'
            f'<div style="display:flex;flex-direction:column;gap:6px">{hd("reserved · hidden")}<div style="display:flex;gap:8px">{res or "none"}</div></div>'
            f'<div style="display:flex;flex-direction:column;gap:6px">{hd("nobles")}<span style="font:500 {r(13*k)}px/1.2 {F_U};color:{INK}">{ntxt}</span></div></div>'
            f'<div style="position:relative;font:italic 500 {r(13*k)}px/1.3 {F_U};color:{INK2}">{last}</div>')
    notch = (f'<span aria-hidden="true" style="position:absolute;right:-9px;top:{r(28*k)}px;width:16px;height:16px;transform:rotate(45deg);background:#f1e5c9;'
             f'box-shadow:1px -1px 0 0 rgba(122,90,34,.6)"></span>')
    return (f'<section role="dialog" aria-label="{p["name"]} details" style="{parch_style(12)};width:{w}px;box-sizing:border-box;padding:{r(14*k)}px {r(16*k)}px;display:flex;flex-direction:column;gap:{r(12*k)}px;'
            f'box-shadow:0 0 0 1px rgba(122,90,34,.6),inset 0 0 0 3px rgba(255,250,236,.45),0 18px 40px rgba(0,0,0,.65),0 0 0 2px {GILT_HI}">'
            f'{notch}{grain("paper", .16, "multiply", 12)}{head}{table}{foot}</section>')
