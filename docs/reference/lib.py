# Shared helpers that emit static .dc.html markup for the Counting House design.
B = '/_blob/'
ART = {
 't3_0': B+'034ed018c63471be068a0189daf61204', 't3_1': B+'e5ed9569933c910fe9527598b32cea01',
 't3_2': B+'958151c4457ae7dad20c632d04399cc6', 't3_3': B+'44a18b87117b912140f916051ccc8758',
 't2_0': B+'dd7008011ac959c978095b64eaba7bfb', 't2_1': B+'c5e98c82851a6c27ec34990ce2938e8c',
 't2_2': B+'876cb57065b78823f09fe4a4a6dbd9fd', 't2_3': B+'67e355d02447966d70fd356e93608ddf',
 't1_0': B+'30ee5f6393a648319e014ad749662e83', 't1_1': B+'9be52b7b5d75df7e70c2100ec1f8f0c0',
 't1_2': B+'0bb50598268bd5658b2b2daf8d6b0de4', 't1_3': B+'9d688aef83dd04ed281800f55c74d1c0',
 'n0': B+'5f95b53381e6698d87d710910399fffe', 'n1': B+'1e38c05747350d2113aaf6b785425b29',
 'n2': B+'6dc39137509b36f47cfef62974c3dcc4',
 'd3': B+'67c9d571ea6ae25dce77aa1efbe8ace6', 'd2': B+'374ce65223962a9027b815a96783e3d0',
 'd1': B+'b20ec2c6fc45c47d39542ae43fe9919d',
 'm0': B+'1f865071f2addd7fe99d8a1934425e8e', 'm1': B+'343c66fa5302a7016136cce78bb9421f',
 'm2': B+'d90d5bb1ca242735a6e0a3f3cdf85775',
}
GEMC = {'diamond': B+'4bf73488f0aed2aa9bb0fe2b3a32c08e', 'sapphire': B+'b24afdaba23333a49fe416b77701f159',
        'emerald': B+'70f5e81f1b5fad3bd98709f2d58fe908', 'ruby': B+'8d33951e40643d8a22ee82c4900895a9',
        'onyx': B+'027ba7690c3c76f1ddfa564fb6efc5d5', 'gold': B+'2b9970925a5cbc274fd04180fbcbe4fc'}
GEMM = {'diamond': B+'51f9e92aea5d060c418fdc8cac4fabad', 'sapphire': B+'a72d4e30fe235c3d31b28408932b819f',
        'emerald': B+'ebd33e1e88c249f13c50fc44568742e3', 'ruby': B+'af38ad534c16a7d28987f2a8fbf77645',
        'onyx': B+'0de6254d59864d68675465578c992028', 'gold': B+'7ed7321e4df4318ba899e87c4ad87715'}
ORDER = ['diamond', 'sapphire', 'emerald', 'ruby', 'onyx']
ALL6 = ORDER + ['gold']
FILL = {'diamond': '#f3eee2', 'sapphire': '#1d4a98', 'emerald': '#146c42', 'ruby': '#a01a33', 'onyx': '#2b2623', 'gold': '#d4a02c'}
DARK = {'diamond': '#8c8478', 'sapphire': '#0c2556', 'emerald': '#0a3f26', 'ruby': '#5c0a1a', 'onyx': '#0b0908', 'gold': '#6e4a0e'}
LIGHT = {'diamond': '#ffffff', 'sapphire': '#3d74c9', 'emerald': '#2a9a62', 'ruby': '#cf3b56', 'onyx': '#5a524c', 'gold': '#f2cf6e'}
INSERT = {'diamond': '#6f7881', 'gold': '#fff1c8'}
TXT = {'diamond': '#2a1b10', 'gold': '#2a1b10'}

F_D = "'Alegreya', Georgia, 'Times New Roman', serif"
F_U = "'Alegreya Sans', 'Segoe UI', system-ui, sans-serif"
F_SC = "'Alegreya Sans SC', 'Alegreya Sans', 'Segoe UI', system-ui, sans-serif"

INK = '#2a1b10'; INK2 = '#5a4430'; PARCH = '#f1e6cc'; GILT = '#c9a14a'; GILT_HI = '#f0cf75'; GILT_DK = '#7a5a22'
CREAM = '#f3e7c9'; CREAM2 = '#cdb68e'; OX = '#7e231b'; CANDLE = '#f2b84b'

FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin=""><link href="https://fonts.googleapis.com/css2?family=Alegreya:wght@500;700;800;900&amp;family=Alegreya+Sans:ital,wght@0,400;0,500;0,700;0,800;1,400;1,500&amp;family=Alegreya+Sans+SC:wght@500;700;800&amp;display=swap" rel="stylesheet">'

HELMET_CSS = """
body{margin:0}
a{color:#7a5a22}a:hover{color:#2a1b10}
button{font:inherit;color:inherit}
@keyframes candle{0%,100%{box-shadow:0 0 0 2px #f0cf75,0 0 18px 2px rgba(242,184,75,.45),0 10px 22px rgba(0,0,0,.5)}50%{box-shadow:0 0 0 2px #f6dc92,0 0 30px 6px rgba(242,184,75,.7),0 10px 22px rgba(0,0,0,.5)}}
@keyframes choose{0%,100%{outline-color:rgba(240,207,117,.95)}50%{outline-color:rgba(240,207,117,.35)}}
@keyframes urgent{0%,100%{box-shadow:0 0 0 2px #f0cf75,0 0 0 5px rgba(126,35,27,.0),0 10px 22px rgba(0,0,0,.5)}50%{box-shadow:0 0 0 2px #f0cf75,0 0 0 7px rgba(200,60,45,.45),0 10px 22px rgba(0,0,0,.5)}}
@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}
"""


def page(title, w, h, body, extra_css='', fill_root=True):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{FONTS}
<style>
{HELMET_CSS}{extra_css}
</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    return {{}};
  }}
}}
</script>
</body>
</html>
'''


def r(x):
    return int(round(x))


# ---------- textures ----------
_gid = [0]


def grain(kind='wood', opacity=.32, blend='overlay', radius=0):
    _gid[0] += 1
    i = f'gr{_gid[0]}'
    if kind == 'wood':
        filt = f'<feTurbulence type="fractalNoise" baseFrequency="0.0035 0.09" numOctaves="3" seed="{_gid[0]*7}"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .33  0 0 0 0 .18  0 0 0 1.4 -0.35"/>'
    elif kind == 'felt':
        filt = f'<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="{_gid[0]*3}"/><feColorMatrix values="0 0 0 0 .8  0 0 0 0 .9  0 0 0 0 .75  0 0 0 .9 -0.25"/>'
    else:  # paper
        filt = f'<feTurbulence type="fractalNoise" baseFrequency="0.6 0.5" numOctaves="3" seed="{_gid[0]*5}"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .32  0 0 0 0 .18  0 0 0 .9 -0.3"/>'
    return (f'<svg aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;opacity:{opacity};mix-blend-mode:{blend};pointer-events:none;border-radius:{radius}px">'
            f'<filter id="{i}">{filt}</filter><rect width="100%" height="100%" filter="url(#{i})"></rect></svg>')


WALNUT_BG = 'background:radial-gradient(ellipse 95% 85% at 38% 42%, #4b2c19 0%, #2f1a10 52%, #160b06 100%)'
BAIZE_BG = 'background:radial-gradient(ellipse 72% 70% at 48% 46%, #2f5f47 0%, #234b38 48%, #163424 100%)'


def baize(x, y, w, h, inner, rad=18):
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{h}px;{BAIZE_BG};border-radius:{rad}px;'
            f'box-shadow:0 0 0 2px #9c7a34,0 0 0 7px #3b2215,0 0 0 8px rgba(0,0,0,.55),0 26px 50px rgba(0,0,0,.6),inset 0 0 90px rgba(0,0,0,.5)">'
            f'{grain("felt", .16, "overlay", rad)}'
            f'<div aria-hidden="true" style="position:absolute;inset:9px;border:1px dashed rgba(233,214,160,.26);border-radius:{rad-6}px;pointer-events:none"></div>'
            f'{inner}</div>')


def parch_style(rad=10):
    return (f'background:linear-gradient(180deg,#f5ecd6 0%,#ecdcb8 100%);border-radius:{rad}px;color:{INK};'
            f'box-shadow:0 0 0 1px rgba(122,90,34,.6),inset 0 0 0 3px rgba(255,250,236,.45),0 8px 18px rgba(0,0,0,.45);position:relative')


def leather_style(rad=14):
    return (f'background:radial-gradient(ellipse 120% 90% at 25% 10%, #5b2b1d 0%, #3d1c13 55%, #2a120b 100%);border-radius:{rad}px;color:{CREAM};'
            f'box-shadow:0 0 0 1px #140805,inset 0 0 0 6px rgba(61,28,19,1),inset 0 0 0 7px rgba(201,161,74,.75),0 12px 26px rgba(0,0,0,.55);position:relative')


# ---------- icons ----------
def icon(name, s, color='currentColor', sw=1.8):
    p = {
        'left': '<path d="M15 6l-6 6 6 6"/>',
        'chat': '<path d="M4 5h16v11H9l-5 4z"/>',
        'menu': '<path d="M4 7h16M4 12h16M4 17h16"/>',
        'hourglass': '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
        'flame': '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 2 3 0-3 1-5 1-7z"/>',
        'crown': '<path d="M4 17l-1-9 5 4 4-6 4 6 5-4-1 9z M4 20h16"/>',
        'check': '<path d="M5 12.5l4.5 4.5L19 7"/>',
        'x': '<path d="M6 6l12 12M18 6L6 18"/>',
        'lock': '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
        'info': '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
        'warn': '<path d="M12 4l9 16H3z M12 10v4 M12 17v.5"/>',
        'eye-off': '<path d="M3 3l18 18M10.6 6.2A9.5 9.5 0 0 1 12 6c5 0 9 6 9 6a15 15 0 0 1-3.2 3.7M6.3 7.6A15 15 0 0 0 3 12s4 6 9 6a8.6 8.6 0 0 0 3.4-.7"/>',
        'wifi-off': '<path d="M3 3l18 18M8.5 16a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4-2.3M19 12.5a10 10 0 0 0-3.3-2.1M2 9a15 15 0 0 1 4.2-2.6M22 9a15 15 0 0 0-9.5-3.9M12 20v.5"/>',
        'send': '<path d="M4 12l16-8-6 16-3-6z"/>',
        'swap': '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
        'minus': '<path d="M6 12h12"/>',
        'plus': '<path d="M12 6v12M6 12h12"/>',
        'scroll': '<path d="M7 4h11v13a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1h11v1a3 3 0 0 0 3 3M7 4a3 3 0 0 0-3 3v1h3"/>',
        'laurel': '<path d="M12 20c-4-2-7-6-7-12M12 20c4-2 7-6 7-12M5 11c1.5 0 3 .5 3.5 2M5 7.5c1.5 0 3 .5 3.5 2M19 11c-1.5 0-3 .5-3.5 2M19 7.5c-1.5 0-3 .5-3.5 2"/>',
        'copy': '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5H4v11h4"/>',
        'cursor': '<path d="M5 3l14 8-6 2-2 6z"/>',
        'key': '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
    }[name]
    return (f'<svg aria-hidden="true" viewBox="0 0 24 24" width="{s}" height="{s}" style="display:block;flex:none" fill="none" '
            f'stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{p}</svg>')


def gem(kind, s, mono=False, extra=''):
    src = GEMM[kind] if mono else GEMC[kind]
    return f'<img src="{src}" alt="{kind}" style="width:{s}px;height:{s}px;display:block;flex:none;{extra}">'


# ---------- price pills (round) and noble chips (square) ----------
def pill(kind, n, h, square=False):
    fs = r(h * .66); ic = r(h * .64)
    bw = 1.5 if h >= 16 else 1
    rad = 3 if square else h
    inset = ',inset 0 0 0 1px rgba(42,27,16,.55)' if kind == 'diamond' else ''
    return (f'<span style="display:inline-flex;align-items:center;gap:{max(2, r(h*.1))}px;height:{h}px;padding:0 {r(h*.34)}px 0 {r(h*.2)}px;'
            f'border-radius:{rad}px;background:{FILL[kind]};color:{TXT.get(kind, "#fff")};border:{bw}px solid #f5ecd6;'
            f'box-shadow:0 1px 3px rgba(0,0,0,.55){inset};font:800 {fs}px/1 {F_U};box-sizing:border-box;font-variant-numeric:lining-nums tabular-nums">'
            f'{gem(kind, ic, True)}<span>{n}</span></span>')


def chip(kind, n, h):
    return pill(kind, n, h, square=True)


# ---------- development card ----------
def seal(s, hollow=False):
    if hollow:
        st = f'background:rgba(26,18,12,.82);border:2px solid {GILT_HI}'
        col = GILT_HI
    else:
        st = 'background:radial-gradient(circle at 35% 30%, #fde7a2 0%, #dcaa3e 58%, #8a6220 100%);border:2px solid #5c3f12'
        col = INK
    return (f'<span aria-hidden="true" style="position:absolute;display:grid;place-items:center;width:{s}px;height:{s}px;border-radius:50%;{st};'
            f'box-shadow:0 2px 4px rgba(0,0,0,.55);box-sizing:border-box">{icon("check", r(s*.62), col, 3)}</span>')


SHADOW = {
    'neutral': '0 2px 3px rgba(0,0,0,.45),0 7px 16px rgba(0,0,0,.28)',
    'ready': '0 2px 3px rgba(0,0,0,.45),0 7px 16px rgba(0,0,0,.28)',
    'dim': '0 1px 2px rgba(0,0,0,.4)',
    'buy': '0 0 0 2px #f0cf75,0 0 18px 3px rgba(242,184,75,.55),0 10px 18px rgba(0,0,0,.45)',
    'selected': '0 0 0 3px #f6da86,0 0 0 6px #2a1b10,0 0 28px 8px rgba(242,184,75,.6),0 18px 30px rgba(0,0,0,.6)',
    'focus': '0 0 0 3px #1a120c,0 0 0 6px #fffaf0,0 7px 16px rgba(0,0,0,.35)',
}
LIFT = {'buy': 'translateY(-3px)', 'selected': 'translateY(-8px)'}


def card_label(c):
    cost = ', '.join(f'{k} {n}' for k, n in c['cost'])
    pts = f"{c['pts']} prestige" if c['pts'] else 'no prestige'
    return f"Tier {c.get('tier', '')} card, {pts}, {c['gem']} bonus, costs {cost}"


def card(c, w, state='neutral', need=None, tag='button', show_need=True, extra='', ph=None):
    h = r(w * 1.4)
    rad = max(4, r(w * .055))
    hb = r(h * .19)
    pf = r(hb * .8)
    gi = r(hb * .74)
    ph = ph or max(15, r(w * .135))
    pad = max(4, r(w * .05))
    bw = max(2, r(w * .018))
    art_f = 'filter:grayscale(.92) brightness(.48) contrast(.9);' if state == 'dim' else ''
    costs = ''.join(pill(k, n, ph) for k, n in c['cost'])
    pts = c['pts'] if c['pts'] else ''
    inner = (
        f'<img src="{c["art"]}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;{art_f}">'
        f'<span style="position:absolute;left:0;right:0;top:0;height:{hb}px;display:flex;align-items:center;justify-content:space-between;'
        f'padding:0 {pad+1}px;box-sizing:border-box;background:linear-gradient(180deg,rgba(250,244,230,.97),rgba(236,224,196,.95));'
        f'border-bottom:1px solid rgba(122,90,34,.65)">'
        f'<span style="font:900 {pf}px/1 {F_D};color:{INK};font-variant-numeric:lining-nums">{pts}</span>'
        f'{gem(c["gem"], gi, extra="filter:drop-shadow(0 1px 1px rgba(0,0,0,.4))")}</span>'
        f'<span style="position:absolute;left:{pad}px;bottom:{pad}px;display:flex;flex-direction:column;align-items:flex-start;gap:{max(2, r(ph*.24))}px">{costs}</span>'
        f'<span aria-hidden="true" style="position:absolute;inset:0;border-radius:{rad}px;box-shadow:inset 0 0 0 {bw}px #efe2c2,inset 0 0 0 {bw+1}px rgba(0,0,0,.35);pointer-events:none"></span>'
    )
    s = max(18, r(w * .19))
    if state in ('buy', 'selected'):
        inner += seal(s).replace('position:absolute;', f'position:absolute;right:{pad}px;bottom:{pad}px;', 1)
    elif state == 'ready':
        inner += seal(s, True).replace('position:absolute;', f'position:absolute;right:{pad}px;bottom:{pad}px;', 1)
    if state == 'dim' and need and show_need and w >= 120:
        nh = max(13, r(ph * .9))
        np = ''.join(pill(k, n, nh) for k, n in need)
        inner += (f'<span style="position:absolute;right:{pad}px;bottom:{pad}px;display:flex;flex-direction:column;align-items:flex-end;gap:3px;'
                  f'padding:{r(nh*.3)}px;border-radius:6px;background:rgba(22,14,9,.9);box-shadow:0 0 0 1px rgba(240,207,117,.45)">'
                  f'<span style="font:700 {max(10, r(nh*.72))}px/1 {F_SC};color:{GILT_HI};letter-spacing:.04em">still need</span>{np}</span>')
    tr = LIFT.get(state, 'none')
    attrs = f'aria-label="{card_label(c)}"' if tag == 'button' else 'role="img" aria-label="' + card_label(c) + '"'
    if tag == 'button':
        attrs += ' type="button"' + (' aria-disabled="true"' if state == 'dim' else '') + (' aria-pressed="true"' if state == 'selected' else '')
    return (f'<{tag} {attrs} style="position:relative;display:block;flex:none;width:{w}px;height:{h}px;padding:0;border:0;margin:0;background:#1a120c;'
            f'border-radius:{rad}px;overflow:hidden;cursor:pointer;box-shadow:{SHADOW[state]};transform:{tr};text-align:left;{extra}">{inner}</{tag}>')


# ---------- deck ----------
def pips(n, s, color=INK, ring='#f5ecd6'):
    return ''.join(f'<span style="width:{s}px;height:{s}px;border-radius:50%;background:{color};box-shadow:0 0 0 {max(1, r(s*.2))}px {ring}"></span>' for _ in range(n))


def deck(tier, n, w, state='normal'):
    h = r(w * 1.4)
    rad = max(4, r(w * .055))
    layers = 3 if n > 12 else (2 if n > 4 else (1 if n > 0 else 0))
    off = max(2, r(w * .018))
    under = ''.join(f'<span aria-hidden="true" style="position:absolute;left:{off*(i+1)}px;top:{off*(i+1)}px;width:{w}px;height:{h}px;border-radius:{rad}px;background:#cdb88c;box-shadow:inset 0 0 0 1px rgba(60,40,20,.5),0 2px 4px rgba(0,0,0,.4)"></span>' for i in reversed(range(layers)))
    if n == 0:
        return (f'<div style="position:relative;width:{w}px;height:{h}px;flex:none;border-radius:{rad}px;border:2px dashed rgba(243,231,201,.35);box-sizing:border-box;display:grid;place-items:center">'
                f'<span style="font:700 {max(11, r(w*.085))}px/1.2 {F_SC};color:rgba(243,231,201,.6);text-align:center">Tier {"I"*tier}<br>deck empty</span></div>')
    ring = ''
    if state == 'hover':
        ring = 'box-shadow:0 0 0 2px #f0cf75,0 0 16px 3px rgba(242,184,75,.5),0 6px 12px rgba(0,0,0,.5);transform:translate(-2px,-3px);'
    elif state == 'focus':
        ring = 'box-shadow:0 0 0 3px #1a120c,0 0 0 6px #fffaf0;'
    else:
        ring = 'box-shadow:0 3px 8px rgba(0,0,0,.5);'
    tip = ''
    if state in ('hover', 'focus'):
        tip = (f'<span style="position:absolute;left:50%;bottom:-{r(w*.06)}px;transform:translate(-50%,100%);white-space:nowrap;padding:5px 9px;border-radius:6px;'
               f'background:{INK};color:{CREAM};font:700 {max(11, r(w*.075))}px/1 {F_U};box-shadow:0 4px 10px rgba(0,0,0,.5);z-index:3">Reserve blind · +1 gold</span>')
    roman = 'I' * tier
    return (f'<button type="button" aria-label="Tier {roman} deck, {n} cards left. Reserve the top card blind" style="position:relative;flex:none;width:{w+off*layers}px;height:{h+off*layers}px;padding:0;border:0;background:none;cursor:pointer">'
            f'{under}<span style="position:absolute;left:0;top:0;width:{w}px;height:{h}px;border-radius:{rad}px;overflow:hidden;{ring}display:block">'
            f'<img src="{ART["d"+str(tier)]}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">'
            f'<span style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:{r(w*.035)}px">'
            f'<span style="display:flex;gap:{r(w*.045)}px">{pips(tier, max(6, r(w*.06)))}</span>'
            f'<span style="font:900 {r(w*.25)}px/0.9 {F_D};color:{INK};font-variant-numeric:lining-nums">{n}</span>'
            f'<span style="font:700 {max(10, r(w*.075))}px/1 {F_SC};color:{INK2};letter-spacing:.06em">in deck</span></span></span>{tip}</button>')


# ---------- noble ----------
NOBLES = {
    'n0': {'art': ART['n0'], 'req': [('emerald', 3), ('ruby', 3), ('onyx', 3)], 'name': 'The Merchant Prince'},
    'n1': {'art': ART['n1'], 'req': [('sapphire', 3), ('emerald', 3), ('ruby', 3)], 'name': 'The Dowager'},
    'n2': {'art': ART['n2'], 'req': [('diamond', 3), ('sapphire', 3), ('onyx', 3)], 'name': 'The Lady in White'},
}


def noble(key, w, state='neutral', have=None, tag='div'):
    n = NOBLES[key]
    rad = max(5, r(w * .05))
    ch = max(14, r(w * .15))
    pad = max(4, r(w * .05))
    bw = max(2, r(w * .018))
    horiz = w >= 104
    rows = ''
    if horiz:
        ch = max(15, r(w * .135))
        for k, q in n['req']:
            bar = ''
            if have is not None:
                got = min(have.get(k, 0), q)
                seg = ''.join(f'<span style="flex:1;height:3px;border-radius:1px;background:{GILT_HI if i < got else "rgba(243,231,201,.28)"}"></span>' for i in range(q))
                bar = f'<span style="display:flex;gap:2px;width:100%">{seg}</span>'
            rows += f'<span style="display:flex;flex-direction:column;align-items:center;gap:3px;flex:1;min-width:0">{chip(k, q, ch)}{bar}</span>'
    else:
        for k, q in n['req']:
            bar = ''
            if have is not None:
                got = min(have.get(k, 0), q)
                seg = ''.join(f'<span style="width:{max(4, r(w*.045))}px;height:{max(4, r(ch*.34))}px;border-radius:1px;background:{GILT_HI if i < got else "rgba(243,231,201,.22)"}"></span>' for i in range(q))
                bar = f'<span style="display:flex;gap:2px">{seg}</span>'
            rows += f'<span style="display:flex;align-items:center;gap:{r(ch*.3)}px">{chip(k, q, ch)}{bar}</span>'
    box = 'box-shadow:0 2px 3px rgba(0,0,0,.45),0 7px 16px rgba(0,0,0,.28);'
    badge = ''
    extra = ''
    if state == 'qualify':
        box = 'box-shadow:0 0 0 2px #f0cf75,0 0 20px 4px rgba(242,184,75,.55),0 8px 16px rgba(0,0,0,.45);'
        badge = (f'<span style="position:absolute;right:{pad}px;top:{pad}px;display:flex;align-items:center;gap:4px;padding:3px 7px 3px 5px;border-radius:4px;'
                 f'background:{GILT_HI};color:{INK};font:800 {max(10, r(w*.075))}px/1 {F_SC};box-shadow:0 2px 4px rgba(0,0,0,.5)">{icon("crown", max(11, r(w*.085)), INK, 2)}visits you</span>')
    elif state == 'select':
        box = 'box-shadow:0 0 0 2px #2a1b10,0 10px 20px rgba(0,0,0,.5);'
        extra = 'outline:3px dashed rgba(240,207,117,.95);outline-offset:4px;animation:choose 1.4s ease-in-out infinite;'
    elif state == 'focus':
        box = 'box-shadow:0 0 0 3px #1a120c,0 0 0 6px #fffaf0;'
    tabs = max(18, r(w * .23))
    label = f'role="img" aria-label="Noble, 3 prestige, requires ' + ', '.join(f'{q} {k}' for k, q in n['req']) + ' cards"'
    if tag == 'button':
        label = f'type="button" aria-label="Choose {n["name"]}: 3 prestige"'
    return (f'<{tag} {label} style="position:relative;display:block;flex:none;width:{w}px;height:{w}px;padding:0;border:0;border-radius:{rad}px;overflow:hidden;background:#1a120c;{box}{extra}">'
            f'<img src="{n["art"]}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 12%">'
            f'<span style="position:absolute;left:0;top:0;width:{tabs}px;height:{tabs}px;display:grid;place-items:center;border-bottom-right-radius:{rad}px;'
            f'background:linear-gradient(180deg,rgba(250,244,230,.97),rgba(236,224,196,.95));box-shadow:1px 1px 0 rgba(122,90,34,.65)">'
            f'<span style="font:900 {r(tabs*.72)}px/1 {F_D};color:{INK}">3</span></span>'
            + (f'<span style="position:absolute;left:0;right:0;bottom:0;display:flex;gap:{max(2,r(w*.02))}px;padding:{max(4, r(w*.04))}px {max(3, r(w*.03))}px;background:linear-gradient(180deg,rgba(20,13,8,.82),rgba(20,13,8,.9))">{rows}</span>' if horiz else f'<span style="position:absolute;left:{pad}px;bottom:{pad}px;display:flex;flex-direction:column;gap:{max(2, r(ch*.2))}px;padding:{max(3, r(ch*.22))}px;border-radius:4px;background:rgba(20,13,8,.72)">{rows}</span>')
            + f'<span aria-hidden="true" style="position:absolute;inset:0;border-radius:{rad}px;box-shadow:inset 0 0 0 {bw}px #efe2c2,inset 0 0 0 {bw+1}px rgba(0,0,0,.35)"></span>'
            f'{badge}</{tag}>')


def noble_gone(w, who):
    return (f'<div style="width:{w}px;height:{w}px;flex:none;border-radius:{max(5, r(w*.05))}px;border:2px dashed rgba(243,231,201,.3);box-sizing:border-box;'
            f'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:rgba(243,231,201,.72)">'
            f'{icon("crown", r(w*.18), "rgba(243,231,201,.6)", 1.6)}<span style="font:700 {max(11, r(w*.085))}px/1.2 {F_SC};text-align:center">visited<br>{who}</span></div>')


# ---------- token (poker-chip) ----------
def token(kind, count, d, state='normal', badge=True, picked=0, tag='button', label=None):
    ins = INSERT.get(kind, '#f5ecd6')
    if state == 'empty':
        body = (f'<span style="position:absolute;inset:0;border-radius:50%;border:2px dashed rgba(243,231,201,.42);box-sizing:border-box;display:grid;place-items:center">'
                f'{gem(kind, r(d*.46), extra="opacity:.32;filter:grayscale(1)")}</span>')
        sh = 'none'
    else:
        stack = min(max(count, 1), 6)
        layers = ','.join(f'0 {i*2}px 0 {DARK[kind] if i % 2 else ins}' for i in range(1, stack + 1))
        sh = layers + f',0 {stack*2+3}px 8px rgba(0,0,0,.55)'
        body = (f'<span style="position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from 8deg, {FILL[kind]} 0deg 22deg, {ins} 22deg 30deg)"></span>'
                f'<span style="position:absolute;inset:{r(d*.11)}px;border-radius:50%;background:radial-gradient(circle at 36% 30%, {LIGHT[kind]} 0%, {FILL[kind]} 72%);'
                f'box-shadow:inset 0 0 0 1.5px rgba(245,236,214,.7),inset 0 -2px 4px rgba(0,0,0,.3);display:grid;place-items:center">{gem(kind, r(d*.5), extra="filter:drop-shadow(0 1px 1px rgba(0,0,0,.45))")}</span>')
    tr = 'none'
    ring = ''
    if state == 'selected':
        tr = 'translateY(-7px)'
        ring = f'<span aria-hidden="true" style="position:absolute;inset:-5px;border-radius:50%;box-shadow:0 0 0 3px {GILT_HI},0 0 16px 4px rgba(242,184,75,.6)"></span>'
    elif state == 'focus':
        ring = f'<span aria-hidden="true" style="position:absolute;inset:-6px;border-radius:50%;box-shadow:0 0 0 3px #1a120c,0 0 0 6px #fffaf0"></span>'
    elif state == 'blocked':
        ring = f'<span aria-hidden="true" style="position:absolute;inset:-5px;border-radius:50%;box-shadow:0 0 0 2px rgba(243,231,201,.5)"></span>'
    b = ''
    if badge:
        bs = max(16, r(d * .36))
        bg = '#e8dcc0' if state != 'empty' else 'rgba(243,231,201,.25)'
        col = INK if state != 'empty' else CREAM
        b = (f'<span style="position:absolute;right:-{r(d*.12)}px;bottom:-{r(d*.08)}px;min-width:{bs}px;height:{bs}px;padding:0 4px;box-sizing:border-box;border-radius:{bs}px;'
             f'display:grid;place-items:center;background:{bg};color:{col};font:800 {r(bs*.72)}px/1 {F_U};box-shadow:0 0 0 1px {GILT_DK},0 2px 3px rgba(0,0,0,.45);font-variant-numeric:tabular-nums">{count}</span>')
    if picked:
        ps = max(16, r(d * .36))
        b += (f'<span style="position:absolute;left:-{r(d*.12)}px;top:-{r(d*.12)}px;height:{ps}px;padding:0 5px;border-radius:{ps}px;display:grid;place-items:center;'
              f'background:{GILT_HI};color:{INK};font:900 {r(ps*.7)}px/1 {F_U};box-shadow:0 0 0 1px {INK},0 2px 3px rgba(0,0,0,.5)">×{picked}</span>')
    lab = label or (f'{kind}, {count} left' + (', selected' if state == 'selected' else ''))
    dis = ' disabled' if state == 'empty' and tag == 'button' else ''
    t_attrs = f'type="button" aria-label="{lab}"{dis}' if tag == 'button' else f'role="img" aria-label="{lab}"'
    return (f'<{tag} {t_attrs} style="position:relative;display:block;flex:none;width:{d}px;height:{d}px;padding:0;border:0;border-radius:50%;background:none;'
            f'cursor:{"default" if state=="empty" else "pointer"};box-shadow:{sh};transform:{tr}">{body}{ring}{b}</{tag}>')


# ---------- compact chips for opponents ----------
def mini_bonus(kind, n, s):
    w = r(s * .78)
    if n == 0:
        return f'<span style="width:{w}px;height:{s}px;border-radius:3px;border:1px dashed rgba(90,68,48,.45);box-sizing:border-box;display:block"></span>'
    inset = 'inset 0 0 0 1px rgba(42,27,16,.6),' if kind == 'diamond' else ''
    return (f'<span style="width:{w}px;height:{s}px;border-radius:3px;background:{FILL[kind]};color:{TXT.get(kind, "#fff")};display:grid;place-items:center;'
            f'font:800 {r(s*.56)}px/1 {F_U};box-shadow:{inset}0 1px 2px rgba(0,0,0,.4);font-variant-numeric:tabular-nums">{n}</span>')


def mini_token(kind, n, s):
    if n == 0:
        return f'<span style="width:{s}px;height:{s}px;border-radius:50%;border:1px dashed rgba(90,68,48,.45);box-sizing:border-box;display:block"></span>'
    inset = 'inset 0 0 0 1px rgba(42,27,16,.6),' if kind in ('diamond',) else ''
    return (f'<span style="width:{s}px;height:{s}px;border-radius:50%;background:{FILL[kind]};color:{TXT.get(kind, "#fff")};display:grid;place-items:center;'
            f'font:800 {r(s*.56)}px/1 {F_U};box-shadow:{inset}0 0 0 2px rgba(245,236,214,.0),0 1px 2px rgba(0,0,0,.4);font-variant-numeric:tabular-nums">{n}</span>')


def tiny_back(tier, w):
    h = r(w * 1.4)
    return (f'<span style="position:relative;width:{w}px;height:{h}px;border-radius:2px;overflow:hidden;display:block;flex:none;box-shadow:0 1px 2px rgba(0,0,0,.5)">'
            f'<img src="{ART["d"+str(tier)]}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">'
            f'<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:2px">{pips(tier, max(3, r(w*.16)))}</span></span>')


def wax(letter, s, color='#8e2a20'):
    return (f'<span aria-hidden="true" style="width:{s}px;height:{s}px;flex:none;border-radius:50%;display:grid;place-items:center;'
            f'background:radial-gradient(circle at 35% 30%, #c0503f 0%, {color} 55%, #4e130c 100%);box-shadow:0 0 0 2px rgba(78,19,12,.5),0 2px 3px rgba(0,0,0,.4),inset 0 0 0 {max(2, r(s*.09))}px rgba(255,210,180,.18);'
            f'font:800 {r(s*.5)}px/1 {F_D};color:#fbe9d2">{letter}</span>')


def opponent(p, w, k=1.0, state='idle'):
    """p: name, letter, color, prestige, cards, nobles, reserved [tiers], bonus{}, tokens{}, last"""
    s = r(22 * k)
    cols = ''
    for kind in ALL6:
        b = p['bonus'].get(kind, 0)
        t = p['tokens'].get(kind, 0)
        top = gem(kind, r(15 * k))
        bon = mini_bonus(kind, b, s) if kind != 'gold' else f'<span style="height:{s}px;display:block"></span>'
        cols += f'<span style="display:flex;flex-direction:column;align-items:center;gap:{r(4*k)}px">{top}{bon}{mini_token(kind, t, r(s*.92))}</span>'
    res = ''.join(tiny_back(t, r(13 * k)) for t in p['reserved'])
    if not p['reserved']:
        res = f'<span style="font:500 {r(12*k)}px/1 {F_U};color:{INK2}">none</span>'
    crowns = ''.join(f'<span aria-hidden="true" style="width:{r(13*k)}px;height:{r(13*k)}px;border-radius:2px;background:linear-gradient(135deg,{GILT_HI},{GILT_DK});box-shadow:0 1px 2px rgba(0,0,0,.4)"></span>' for _ in range(p['nobles']))
    st = parch_style(10)
    status = ''
    if state == 'active':
        st += ';animation:candle 2.4s ease-in-out infinite;box-shadow:0 0 0 2px #f0cf75,0 0 22px 4px rgba(242,184,75,.55),0 10px 22px rgba(0,0,0,.5)'
        status = (f'<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:10px;background:{INK};color:{GILT_HI};font:700 {r(11*k)}px/1.3 {F_SC}">'
                  f'{icon("hourglass", r(11*k), GILT_HI, 2)}choosing · 0:24</span>')
    elif state == 'offline':
        st += ';filter:saturate(.35);opacity:.82'
        status = (f'<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:10px;background:#4a3a2c;color:{CREAM};font:700 {r(11*k)}px/1.3 {F_SC}">'
                  f'{icon("wifi-off", r(11*k), CREAM, 2)}reconnecting · 1:40</span>')
    last = p.get('last', '')
    return (f'<section aria-label="{p["name"]}, {p["prestige"]} prestige" style="{st};padding:{r(10*k)}px {r(12*k)}px;display:grid;grid-template-columns:auto minmax(0,1fr) auto;column-gap:{r(12*k)}px;row-gap:{r(8*k)}px;align-items:center">'
            f'{grain("paper", .18, "multiply", 10)}'
            f'<span style="position:relative;display:flex;flex-direction:column;align-items:center;min-width:{r(44*k)}px"><span style="font:900 {r(36*k)}px/0.95 {F_D};color:{INK};font-variant-numeric:lining-nums">{p["prestige"]}</span>'
            f'<span style="font:700 {r(10.5*k)}px/1 {F_SC};color:{INK2};letter-spacing:.05em">prestige</span></span>'
            f'<span style="position:relative;display:flex;flex-direction:column;gap:{r(5*k)}px;min-width:0">'
            f'<span style="display:flex;align-items:center;gap:{r(8*k)}px">{wax(p["letter"], r(28*k), p.get("color", "#8e2a20"))}<span style="font:700 {r(18*k)}px/1.1 {F_D};color:{INK};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{p["name"]}</span></span>'
            f'<span style="font:500 {r(12.5*k)}px/1.25 {F_U};color:{INK2}">{p["cards"]} cards · {p["nobles"]} noble{"s" if p["nobles"] != 1 else ""}</span>'
            f'<span style="display:flex;align-items:center;gap:{r(5*k)}px;font:500 {r(12.5*k)}px/1 {F_U};color:{INK2}">reserved{res}{SPACER if crowns else ""}{crowns}</span>'
            f'{status}</span>'
            f'<span style="position:relative;display:flex;gap:{r(6*k)}px">{cols}</span>'
            + (f'<span style="position:relative;grid-column:1/-1;display:flex;align-items:center;gap:6px;padding-top:{r(6*k)}px;border-top:1px solid rgba(122,90,34,.3);font:italic 500 {r(12.5*k)}px/1.2 {F_U};color:{INK2}">{last}</span>' if last else '')
            + '</section>')


def band(kind, pts, w, h):
    return (f'<span style="display:flex;align-items:center;justify-content:space-between;width:{w}px;height:{h}px;padding:0 {r(h*.25)}px;box-sizing:border-box;border-radius:3px;'
            f'background:linear-gradient(180deg,#faf3e4,#e9dcbd);border-bottom:{max(2, r(h*.18))}px solid {FILL[kind] if kind != "diamond" else "#a99f90"};'
            f'box-shadow:0 1px 2px rgba(0,0,0,.45)"><span style="font:900 {r(h*.78)}px/1 {F_D};color:{INK}">{pts or ""}</span>{gem(kind, r(h*.72))}</span>')


def fan(kind, cards, bw, bh, per_col, k=1.0, cream=True):
    """cards: list of prestige values for purchased cards of this colour"""
    cards = sorted(cards, reverse=True)
    cols = [cards[i:i + per_col] for i in range(0, len(cards), per_col)] or [[]]
    colhtml = ''.join(f'<span style="display:flex;flex-direction:column;gap:{max(2, r(bh*.12))}px">' + ''.join(band(kind, p, bw, bh) for p in c) + '</span>' for c in cols)
    head_col = CREAM if cream else INK
    return (f'<div role="group" aria-label="{len(cards)} {kind} cards, bonus {len(cards)}" style="display:flex;flex-direction:column;gap:{r(6*k)}px;align-items:flex-start">'
            f'<span style="display:flex;align-items:center;gap:{r(5*k)}px">{gem(kind, r(20*k))}<span style="font:900 {r(22*k)}px/1 {F_D};color:{head_col};font-variant-numeric:lining-nums">{len(cards)}</span></span>'
            f'<span style="display:flex;gap:{r(3*k)}px">{colhtml}</span></div>')


SPACER = '<span style="width:6px"></span>'
DIS = ' aria-disabled="true"'


def btn(label, kind='primary', k=1.0, icon_name=None, disabled=False, note=None, grow=False):
    h = r(44 * k)
    if kind == 'primary':
        st = f'background:linear-gradient(180deg,#f8dd8e 0%,#e0ae45 55%,#b98527 100%);color:{INK};box-shadow:0 0 0 1px #5c3f12,inset 0 1px 0 rgba(255,255,255,.6),0 3px 6px rgba(0,0,0,.45)'
    elif kind == 'secondary':
        st = f'background:#f6eedb;color:{INK};box-shadow:0 0 0 1px rgba(122,90,34,.8),0 2px 4px rgba(0,0,0,.3)'
    elif kind == 'dark':
        st = f'background:#3a2418;color:{CREAM};box-shadow:0 0 0 1px rgba(201,161,74,.6),0 2px 4px rgba(0,0,0,.3)'
    else:
        st = f'background:transparent;color:{INK2};box-shadow:none'
    if disabled:
        st = f'background:#e2d6bb;color:#6e5b46;box-shadow:0 0 0 1px rgba(122,90,34,.4);cursor:not-allowed'
    ic = icon(icon_name, r(18 * k), 'currentColor', 2) if icon_name else ''
    n = f'<span style="font:500 {r(12*k)}px/1 {F_U};opacity:.85">{note}</span>' if note else ''
    return (f'<button type="button"{DIS if disabled else ""} style="display:inline-flex;align-items:center;justify-content:center;gap:{r(7*k)}px;min-height:{max(44, h)}px;padding:0 {r(16*k)}px;'
            f'border:0;border-radius:8px;cursor:pointer;font:800 {r(16*k)}px/1 {F_U};{"flex:1;" if grow else ""}{st}">{ic}<span>{label}</span>{n}</button>')


def caps(text, size, color=CREAM2, extra=''):
    return f'<span style="font:700 {size}px/1 {F_SC};letter-spacing:.07em;color:{color};{extra}">{text}</span>'
