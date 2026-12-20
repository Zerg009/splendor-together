from opp2 import *

ME = {'name': 'Alice', 'prestige': 10, 'nobles': 1,
      'cards': {D: 3, S: 2, E: 3, R_: 3, O: 3}, 'cpts': {D: 3, S: 0, E: 1, R_: 3, O: 0},
      'tokens': {D: 1, S: 1, E: 3, R_: 1, O: 1, G: 0}, 'reserved': []}
ME_LATE = {'name': 'Bob', 'prestige': 13, 'nobles': 1,
           'cards': {D: 4, S: 9, E: 3, R_: 3, O: 4}, 'cpts': {D: 3, S: 2, E: 1, R_: 3, O: 1},
           'tokens': {D: 2, S: 1, E: 3, R_: 2, O: 1, G: 1}, 'reserved': [RESERVED, T2[0], T1[1]]}
BOB2 = {'name': 'Bob', 'prestige': 8, 'nobles': 0,
        'cards': {D: 2, S: 3, E: 2, R_: 1, O: 2}, 'cpts': {D: 2, S: 3, E: 1, R_: 0, O: 2},
        'tokens': {D: 1, S: 0, E: 2, R_: 2, O: 1, G: 1}, 'reserved': [RESERVED]}
# payment preview for Bob's selected Tier III onyx card (matches the action panel)
BOB_PAY = {'spend': {D: 1, E: 2, R_: 2, G: 1}, 'gain': O}


def seat_tile(kind, n, w, h, gain=False):
    t = tile(kind, n, w, h) if n or gain else tile(kind, 0, w, h)
    if gain:
        t = (f'<span style="position:relative;display:block">{tile(kind, n, w, h)}'
             f'<span style="position:absolute;top:-8px;right:-8px;height:18px;padding:0 5px;border-radius:9px;background:{GILT_HI};color:{INK};'
             f'font:900 12px/18px {F_U};box-shadow:0 0 0 1px {INK},0 2px 3px rgba(0,0,0,.5)">+1</span></span>')
    return t


def seat_coin(kind, n, d, spend=0):
    c = coin(kind, n, d)
    if not spend:
        return c
    return (f'<span style="position:relative;display:block;transform:translateY(-3px)">'
            f'<span style="display:block;border-radius:50%;box-shadow:0 0 0 2px {GILT_HI},0 0 10px 2px rgba(242,184,75,.55)">{c}</span>'
            f'<span style="position:absolute;top:-9px;right:-10px;height:18px;padding:0 5px;border-radius:9px;background:{OX};color:#fbe9d2;'
            f'font:900 12px/18px {F_U};box-shadow:0 0 0 1px {GILT_HI},0 2px 3px rgba(0,0,0,.5)">−{spend}</span></span>')


def reserved_slots(cards, w, k):
    out = ''
    for i in range(3):
        if i < len(cards):
            out += card(cards[i], w, 'neutral', tag='button')
        else:
            out += f'<span aria-hidden="true" style="width:{w}px;height:{r(w*1.4)}px;border-radius:4px;border:1.5px dashed rgba(243,231,201,.3);box-sizing:border-box;display:block"></span>'
    return (f'<div style="display:flex;flex-direction:column;align-items:flex-end;gap:{r(5*k)}px">{caps(f"reserved {len(cards)} / 3", max(10, r(11*k)))}'
            f'<div style="display:flex;gap:{r(5*k)}px">{out}</div></div>')


def seat_ledger(p, k, pay=None, w=388):
    lab = r(20 * k)
    pitch = (w - lab - r(8 * k)) // 6
    tw, th = min(r(42 * k), pitch - 10), r(48 * k)
    cd = r(36 * k)
    cols = f'grid-template-columns:{lab}px repeat(6,{pitch}px)'
    spend = (pay or {}).get('spend', {})
    gain = (pay or {}).get('gain')
    top = f'<span style="display:grid;place-items:center">{card_glyph(r(16*k))}</span>'
    for g in ORDER:
        top += f'<span style="display:grid;place-items:center">{seat_tile(g, p["cards"][g], tw, th, gain == g)}</span>'
    top += f'<span style="display:grid;place-items:center;font:italic 500 {max(11, r(11.5*k))}px/1.1 {F_U};color:{CREAM2};text-align:center">no gold<br>cards</span>'
    bot = f'<span style="display:grid;place-items:center">{coin_glyph(r(13*k))}</span>'
    for g in ALL6:
        bot += f'<span style="display:grid;place-items:center">{seat_coin(g, p["tokens"][g], cd, spend.get(g, 0))}</span>'
    tot = f'<span style="display:grid;place-items:center;font:900 {r(15*k)}px/1 {F_D};color:{CREAM2}">=</span>'
    for g in ALL6:
        v = p['tokens'][g] + (p['cards'][g] if g != 'gold' else 0)
        txt = f'+{v}' if g == 'gold' else str(v)
        tot += f'<span style="display:grid;place-items:center;font:800 {r(16*k)}px/1 {F_U};color:{CREAM if v else "rgba(243,231,201,.4)"};font-variant-numeric:tabular-nums">{txt}</span>'
    ng = ngems(p)
    at = ng >= 10
    lim = (f'<span style="font:800 {r(15*k)}px/1 {F_U};color:{GILT_HI if at else CREAM}">{ng}<span style="font-weight:500;color:{CREAM2}"> / 10{" · at the limit" if at else ""}</span></span>')
    lbl = 'Your cards: ' + ', '.join(f'{p["cards"][g]} {g}' for g in ORDER) + '. Your gems: ' + ', '.join(f'{p["tokens"][g]} {g}' for g in ALL6)
    return (f'<div style="position:relative;display:flex;flex-direction:column;gap:{r(6*k)}px">'
            f'<div style="display:flex;align-items:baseline;justify-content:space-between">'
            f'<span style="display:flex;align-items:baseline;gap:{r(8*k)}px">{caps("cards", max(10, r(12*k)))}<span style="font:italic 500 {max(11, r(12.5*k))}px/1 {F_U};color:{CREAM2}">keep · discount every buy</span></span>'
            f'<button type="button" style="border:0;background:none;padding:4px 0;color:{GILT_HI};font:700 {max(11, r(13*k))}px/1 {F_U};cursor:pointer;text-decoration:underline;text-underline-offset:3px">details</button></div>'
            f'<span role="img" aria-label="{lbl}" style="display:flex;flex-direction:column;gap:{r(6*k)}px">'
            f'<span style="display:grid;{cols};padding:{r(6*k)}px {r(4*k)}px 0">{top}</span>'
            f'<span style="display:flex;align-items:baseline;justify-content:space-between;padding-top:{r(4*k)}px">'
            f'<span style="display:flex;align-items:baseline;gap:{r(8*k)}px">{caps("gems", max(10, r(12*k)))}<span style="font:italic 500 {max(11, r(12.5*k))}px/1 {F_U};color:{CREAM2}">spend</span></span>{lim}</span>'
            f'<span style="display:grid;{cols};padding:{r(6*k)}px {r(4*k)}px;border-radius:{r(24*k)}px;{TRAY}">{bot}</span>'
            f'<span style="display:grid;{cols};padding:0 {r(4*k)}px" title="cards + gems: what you can pay in each colour">{tot}</span></span></div>')


def seat2_inner(p, k, w, pay=None):
    head = (f'<div style="position:relative;display:flex;align-items:center;gap:{r(12*k)}px">{medallion(p["prestige"], r(64*k))}'
            f'<div style="display:flex;flex-direction:column;gap:{r(5*k)}px;flex:1;min-width:0">'
            f'<span style="display:flex;align-items:baseline;gap:8px"><span style="font:800 {r(22*k)}px/1 {F_D};color:{CREAM}">{p["name"]}</span>{caps("you", max(10, r(12*k)), GILT_HI)}</span>'
            f'<span style="font:500 {max(11, r(13.5*k))}px/1.3 {F_U};color:{CREAM2}">{ncards(p)} cards · {p["nobles"]} noble{"s" if p["nobles"] != 1 else ""}</span></div>'
            f'{reserved_slots(p["reserved"], r(40*k), k)}</div>')
    return head + f'<div style="height:1px;background:rgba(243,231,201,.14)"></div>' + seat_ledger(p, k, pay, w)


def seat2_box(p, k, w, pay=None, below=''):
    pad = r(16 * k)
    return (f'<section aria-label="Your seat" style="{leather_style(14)};width:{w}px;padding:{pad}px {pad}px {r(14*k)}px;display:flex;flex-direction:column;gap:{r(12*k)}px;box-sizing:border-box">'
            f'{grain("wood", .12, "overlay", 14)}<div style="position:relative;display:flex;flex-direction:column;gap:{r(12*k)}px">{seat2_inner(p, k, w - 2*pad, pay)}</div>{below}</section>')
