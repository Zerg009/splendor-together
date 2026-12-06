from small import *

EARLY = {'name': 'Alice', 'letter': 'A', 'color': '#8e2a20', 'prestige': 0, 'cards': 1, 'nobles': 0, 'reserved': [1],
         'strips': {D: [], S: [0], E: [], R_: [], O: []}, 'tokens': {D: 1, S: 1, E: 1, R_: 1, O: 1, G: 0},
         'last': last_line('Last turn: took 1 diamond, 1 emerald, 1 onyx', (D, E, O))}
BUSY = {'name': 'Carlo', 'letter': 'C', 'color': '#2c4f5e', 'prestige': 11, 'cards': 14, 'nobles': 1, 'reserved': [3, 2],
        'strips': {D: [1, 0, 0], S: [3, 1, 0, 0], E: [1, 0], R_: [2, 0, 0], O: [0, 0]}, 'tokens': {D: 2, S: 1, E: 2, R_: 1, O: 2, G: 2},
        'last': 'Last turn: bought a Tier II card'}

TRAY = ('background:linear-gradient(180deg,#24120b,#341c10);box-shadow:inset 0 4px 10px rgba(0,0,0,.75),inset 0 0 0 1px rgba(0,0,0,.6),'
        '0 0 0 1px rgba(122,90,34,.75),0 1px 0 rgba(255,240,200,.35)')
PAPERWELL = 'background:rgba(255,250,236,.62);box-shadow:inset 0 0 0 1px rgba(122,90,34,.4)'


def fz(x, k, lo=10.5):
    return max(r(lo), r(x * k))


def head(p, k):
    nob = p['nobles']
    sub = f"{p['cards']} card" + ('s' if p['cards'] != 1 else '') + f" · {nob} noble" + ('s' if nob != 1 else '')
    res = ''.join(tiny_back(t, r(13 * k)) for t in p['reserved']) or f'<span style="font:500 {r(12*k)}px/1 {F_U};color:{INK2}">none</span>'
    return (f'<div style="position:relative;display:flex;align-items:center;gap:{r(12*k)}px">'
            f'<span style="display:flex;flex-direction:column;align-items:center;min-width:{r(46*k)}px"><span style="font:900 {r(36*k)}px/.95 {F_D};color:{INK};font-variant-numeric:lining-nums">{p["prestige"]}</span>'
            f'<span style="font:700 {fz(10.5,k,10)}px/1 {F_SC};color:{INK2};letter-spacing:.05em">prestige</span></span>'
            f'<span style="display:flex;flex-direction:column;gap:{r(4*k)}px;flex:1;min-width:0">'
            f'<span style="display:flex;align-items:center;gap:{r(8*k)}px">{wax(p["letter"], r(26*k), p["color"])}<span style="font:700 {r(18*k)}px/1.1 {F_D};color:{INK}">{p["name"]}</span></span>'
            f'<span style="font:500 {fz(12.5,k,11.5)}px/1.2 {F_U};color:{INK2}">{sub}</span></span>'
            f'<span style="display:flex;flex-direction:column;align-items:flex-end;gap:{r(4*k)}px">{caps("reserved", fz(10.5,k,10), INK2)}<span style="display:flex;gap:{r(4*k)}px">{res}</span></span></div>')


def shell(p, k, w, inner, footer=True):
    foot = ''
    if footer:
        foot = (f'<span style="position:relative;display:flex;align-items:center;gap:6px;padding-top:{r(6*k)}px;border-top:1px solid rgba(122,90,34,.3);'
                f'font:italic 500 {fz(12.5,k,11.5)}px/1.2 {F_U};color:{INK2}">{p["last"]}</span>')
    return (f'<section aria-label="{p["name"]}, {p["prestige"]} prestige" style="{parch_style(10)};width:{w}px;box-sizing:border-box;padding:{r(12*k)}px {r(14*k)}px;'
            f'display:flex;flex-direction:column;gap:{r(10*k)}px">{grain("paper", .18, "multiply", 10)}{head(p, k)}{inner}{foot}</section>')


def zlabel(text, sub, k, dark=False, right=''):
    c1 = CREAM2 if dark else INK2
    return (f'<span style="position:relative;display:flex;align-items:baseline;gap:{r(7*k)}px">{caps(text, fz(11.5,k,10.5), c1)}'
            f'<span style="font:italic 500 {fz(12,k,11)}px/1 {F_U};color:{c1}">{sub}</span><span style="flex:1"></span>{right}</span>')


def limit(total, k, dark=True, note=True):
    at = total >= 10
    if dark:
        col, sub = (GILT_HI if at else CREAM), CREAM2
    else:
        col, sub = ('#7a5a22' if at else INK), INK2
    nt = ' · at the limit' if (at and note) else ''
    return (f'<span style="font:800 {fz(13.5,k,12)}px/1 {F_U};color:{col}">{total}<span style="font-weight:500;color:{sub}"> / 10{nt}</span></span>')


def ctile(kind, n, w):
    h = r(w * 1.36)
    if n == 0:
        return (f'<span role="img" aria-label="no {kind} cards" style="width:{w}px;height:{h}px;border-radius:4px;border:1.5px dashed rgba(90,68,48,.42);box-sizing:border-box;'
                f'display:grid;place-items:center">{gem(kind, r(w*.4), extra="opacity:.28;filter:grayscale(1)")}</span>')
    bh = r(h * .36)
    edge = '#a99f90' if kind == 'diamond' else FILL[kind]
    lay = []
    if n >= 2:
        lay.append('3px -3px 0 -1px #e4d6b2')
    if n >= 4:
        lay.append('6px -6px 0 -2px #d3c29a')
    sh = ','.join(lay + ['0 0 0 1px rgba(42,27,16,.5)', '0 2px 3px rgba(0,0,0,.35)'])
    return (f'<span role="img" aria-label="{n} {kind} cards, discount {n}" style="position:relative;width:{w}px;height:{h}px;border-radius:4px;background:linear-gradient(180deg,#fbf4e3,#efe2c2);'
            f'box-shadow:{sh};display:flex;flex-direction:column">'
            f'<span style="height:{bh}px;border-bottom:{max(3, r(w*.07))}px solid {edge};display:grid;place-items:center;box-sizing:content-box">{gem(kind, r(bh*.74))}</span>'
            f'<span style="flex:1;display:grid;place-items:center;font:900 {r(h*.34)}px/1 {F_D};color:{INK};font-variant-numeric:lining-nums">{n}</span></span>')


def gtoken(kind, n, d):
    st = 'empty' if n == 0 else 'normal'
    return token(kind, n, d, st, tag='div', label=f'{kind}: {n} in hand')


# ---------- A: stacked ledgers ----------
def var_a(p, k, w):
    cw = r(46 * k)
    cells = ''
    for g in ORDER:
        cells += f'<span style="display:flex;justify-content:center">{ctile(g, len(p["strips"][g]), cw)}</span>'
    cells += '<span></span>'
    chips = ''
    for g in ALL6:
        chips += f'<span style="display:flex;justify-content:center">{gtoken(g, p["tokens"][g], r(36*k))}</span>'
    tot = sum(p['tokens'].values())
    z1 = (f'<div style="position:relative;display:flex;flex-direction:column;gap:{r(6*k)}px">{zlabel("cards", "permanent discount", k)}'
          f'<div style="display:grid;grid-template-columns:repeat(6,1fr);align-items:end;padding-top:{r(6*k)}px">{cells}</div></div>')
    z2 = (f'<div style="position:relative;{TRAY};border-radius:{r(12*k)}px;padding:{r(8*k)}px {r(10*k)}px {r(12*k)}px;display:flex;flex-direction:column;gap:{r(8*k)}px">'
          f'{zlabel("gems", "spend now", k, True, limit(tot, k))}'
          f'<div style="display:grid;grid-template-columns:repeat(6,1fr);align-items:center">{chips}</div></div>')
    return shell(p, k, w, z1 + z2)


# ---------- B: colour rows ----------
def card_tally(kind, n, s):
    if n == 0:
        return f'<span style="width:{r(s*.78)}px;height:{s}px;border-radius:3px;border:1px dashed rgba(90,68,48,.4);box-sizing:border-box;display:block"></span>'
    w = r(s * .78)
    ov = r(w * .5)
    edge = '#a99f90' if kind == 'diamond' else FILL[kind]
    out = ''
    for i in range(min(n, 8)):
        out += (f'<span style="width:{w}px;height:{s}px;margin-left:{0 if i == 0 else -ov}px;border-radius:3px;background:linear-gradient(180deg,#fbf4e3,#efe2c2);'
                f'border-bottom:{max(3, r(s*.2))}px solid {edge};box-sizing:border-box;box-shadow:0 0 0 1px rgba(42,27,16,.5),1px 0 2px rgba(0,0,0,.35);position:relative;z-index:{i}"></span>')
    return f'<span style="display:flex;align-items:center">{out}</span>'


def chip_tally(kind, n, s):
    if n == 0:
        return f'<span style="width:{s}px;height:{s}px;border-radius:50%;border:1px dashed rgba(243,231,201,.35);box-sizing:border-box;display:block"></span>'
    ov = r(s * .32)
    out = ''
    for i in range(min(n, 10)):
        out += (f'<span style="width:{s}px;height:{s}px;margin-left:{0 if i == 0 else -ov}px;border-radius:50%;background:radial-gradient(circle at 36% 30%,{LIGHT[kind]},{FILL[kind]} 72%);'
                f'box-shadow:0 0 0 1.5px rgba(245,236,214,.8),0 1px 2px rgba(0,0,0,.6);position:relative;z-index:{i}"></span>')
    return f'<span style="display:flex;align-items:center">{out}</span>'


def var_b(p, k, w):
    rh = r(28 * k); gp = r(4 * k); hh = r(16 * k)
    cw = r(30 * k); tw = r(46 * k)
    hd = lambda t, c: f'<span style="height:{hh}px;display:flex;align-items:center">{caps(t, r(11*k), c)}</span>'
    icons = ''.join(f'<span style="height:{rh}px;display:grid;place-items:center">{gem(g, r(22*k))}</span>' for g in ALL6)
    crow = ''
    trow = ''
    buys = ''
    for g in ALL6:
        n = len(p['strips'].get(g, []))
        t = p['tokens'][g]
        if g == 'gold':
            crow += f'<span style="height:{rh}px;display:flex;align-items:center;font:italic 500 {r(12*k)}px/1 {F_U};color:{INK2};opacity:.6">no gold cards</span>'
            buys += f'<span style="height:{rh}px;display:grid;place-items:center;font:italic 500 {r(12*k)}px/1 {F_U};color:{INK2}">wild</span>'
        else:
            crow += (f'<span style="height:{rh}px;display:flex;align-items:center;gap:{r(8*k)}px"><span style="min-width:{r(16*k)}px;font:900 {r(20*k)}px/1 {F_D};color:{INK if n else "rgba(90,68,48,.45)"};'
                     f'font-variant-numeric:lining-nums">{n}</span>{card_tally(g, n, r(18*k))}</span>')
            buys += f'<span style="height:{rh}px;display:grid;place-items:center;font:900 {r(20*k)}px/1 {F_D};color:{INK};font-variant-numeric:lining-nums">{n + t}</span>'
        trow += (f'<span style="height:{rh}px;display:flex;align-items:center;gap:{r(8*k)}px"><span style="min-width:{r(16*k)}px;font:900 {r(20*k)}px/1 {F_D};color:{CREAM if t else "rgba(243,231,201,.4)"};'
                 f'font-variant-numeric:lining-nums">{t}</span>{chip_tally(g, t, r(16*k))}</span>')
    tot = sum(p['tokens'].values())
    col = lambda inner, st, wd: f'<div style="display:flex;flex-direction:column;gap:{gp}px;{wd}">{inner}</div>'
    band_c = f'<div style="{PAPERWELL};border-radius:{r(9*k)}px;padding:{r(4*k)}px {r(8*k)}px;display:flex;flex-direction:column;gap:{gp}px;flex:1;min-width:0">{crow}</div>'
    band_t = f'<div style="{TRAY};border-radius:{r(9*k)}px;padding:{r(4*k)}px {r(8*k)}px;display:flex;flex-direction:column;gap:{gp}px;flex:1;min-width:0">{trow}</div>'
    body = (f'<div style="position:relative;display:flex;gap:{r(8*k)}px;align-items:flex-start">'
            f'<div style="display:flex;flex-direction:column;gap:{gp}px;width:{cw}px"><span style="height:{hh}px"></span><div style="display:flex;flex-direction:column;gap:{gp}px;padding:{r(4*k)}px 0">{icons}</div></div>'
            f'<div style="display:flex;flex-direction:column;gap:{r(4*k)}px;flex:1;min-width:0">{hd("cards · discount", INK2)}{band_c}</div>'
            f'<div style="display:flex;flex-direction:column;gap:{r(4*k)}px;flex:1;min-width:0"><span style="height:{hh}px;display:flex;align-items:center;justify-content:space-between">{caps("gems · in hand", r(11*k), INK2)}{limit(tot, k, False, False)}</span>{band_t}</div>'
            f'<div style="display:flex;flex-direction:column;gap:{r(4*k)}px;width:{tw}px"><span style="height:{hh}px;display:flex;align-items:center;justify-content:center">{caps("buys", r(11*k), INK2)}</span>'
            f'<div style="display:flex;flex-direction:column;gap:{gp}px;padding:{r(4*k)}px 0">{buys}</div></div></div>')
    return shell(p, k, w, body)


# ---------- C: tableau | purse ----------
def var_c(p, k, w):
    bw = r(50 * max(k, .88)); bh = max(14, r(15 * k))
    cols = ''
    for g in ORDER:
        pts = sorted(p['strips'][g], reverse=True)
        n = len(pts)
        strips = ''.join(band(g, x, bw, bh) for x in pts)
        if not strips:
            strips = f'<span style="width:{bw}px;height:{bh}px;border-radius:3px;border:1px dashed rgba(90,68,48,.4);box-sizing:border-box;display:block"></span>'
        numc = INK if n else 'rgba(90,68,48,.45)'
        cols += (f'<div role="group" aria-label="{n} {g} cards" style="display:flex;flex-direction:column;align-items:flex-start;gap:{r(6*k)}px">'
                 f'<span style="display:flex;align-items:center;gap:{r(4*k)}px">{gem(g, r(18*k))}<span style="font:900 {r(22*k)}px/1 {F_D};color:{numc};font-variant-numeric:lining-nums">{n}</span></span>'
                 f'<span style="display:flex;flex-direction:column;gap:{max(2, r(bh*.14))}px">{strips}</span></div>')
    d = r(30 * k)
    toks = ''.join(f'<span style="display:flex;justify-content:center">{gtoken(g, p["tokens"][g], d)}</span>' for g in ALL6)
    tot = sum(p['tokens'].values())
    left = (f'<div style="position:relative;flex:1;min-width:0;display:flex;flex-direction:column;gap:{r(8*k)}px">{zlabel("cards", "discount · prestige on each", k)}'
            f'<div style="display:flex;justify-content:space-between;gap:{r(4*k)}px">{cols}</div></div>')
    right = (f'<div style="position:relative;{TRAY};border-radius:{r(12*k)}px;padding:{r(8*k)}px {r(10*k)}px {r(10*k)}px;display:flex;flex-direction:column;gap:{r(8*k)}px;width:{r(106*k)}px;flex:none;box-sizing:border-box">'
             f'<span style="display:flex;align-items:baseline;justify-content:space-between">{caps("gems", fz(11.5,k,10.5))}{limit(tot, k, True, False)}</span>'
             f'<div style="display:grid;grid-template-columns:repeat(2,1fr);row-gap:{r(8*k)}px;justify-items:center;padding-bottom:{r(4*k)}px">{toks}</div></div>')
    return shell(p, k, w, f'<div style="position:relative;display:flex;gap:{r(14*k)}px;align-items:flex-start">{left}{right}</div>')


# ---------- collapsed one-line summary (4 players on a short screen) ----------
def collapsed(p, w=372):
    res = ''.join(tiny_back(t, 13) for t in p['reserved']) or f'<span style="font:500 12px/1 {F_U};color:{INK2}">no reserve</span>'
    cards = (f'<span role="img" aria-label="{p["cards"]} cards" style="display:flex;align-items:center;gap:6px"><span style="width:20px;height:27px;border-radius:3px;background:linear-gradient(180deg,#fbf4e3,#efe2c2);'
             f'border-bottom:4px solid {GILT_DK};box-shadow:0 0 0 1px rgba(42,27,16,.5),3px -3px 0 -1px #e4d6b2;box-sizing:border-box"></span>'
             f'<span style="font:900 19px/1 {F_D};color:{INK};font-variant-numeric:lining-nums">{p["cards"]}</span></span>')
    tot = sum(p['tokens'].values())
    gems = (f'<span role="img" aria-label="{tot} gems in hand" style="display:flex;align-items:center;gap:6px"><span style="width:26px;height:26px;border-radius:50%;{TRAY};box-shadow:0 0 0 1.5px {GILT_DK},inset 0 2px 4px rgba(0,0,0,.6)"></span>'
            f'<span style="font:900 19px/1 {F_D};color:{INK};font-variant-numeric:lining-nums">{tot}</span></span>')
    return (f'<section aria-label="{p["name"]}, {p["prestige"]} prestige, {p["cards"]} cards, {tot} gems" style="{parch_style(10)};width:{w}px;box-sizing:border-box;padding:8px 12px;display:flex;align-items:center;gap:12px">{grain("paper", .18, "multiply", 10)}'
            f'<span style="position:relative;font:900 30px/1 {F_D};color:{INK};min-width:34px;text-align:center;font-variant-numeric:lining-nums">{p["prestige"]}</span>'
            f'<span style="position:relative;display:flex;align-items:center;gap:7px;flex:1;min-width:0">{wax(p["letter"], 24, p["color"])}<span style="font:700 16px/1 {F_D};color:{INK}">{p["name"]}</span></span>'
            f'<span style="position:relative;display:flex;align-items:center;gap:14px">{cards}{gems}</span>'
            f'<span style="position:relative;display:flex;gap:3px">{res}</span></section>')
