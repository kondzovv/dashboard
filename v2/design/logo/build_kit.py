import math, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

INK, SUN, SUN_DEEP, CREAM = '#1E1E1C', '#F3CF52', '#E2B72C', '#F3F1EA'
f = lambda v: f"{v:.2f}".rstrip('0').rstrip('.')

def horizon(cx, cy, r, g, yh):
    """Disc split by a horizontal gutter of width g centred at y=yh. Returns (sun, desk) paths."""
    xo = math.sqrt(r*r - (yh - g/2 - cy)**2); xb = math.sqrt(r*r - (yh + g/2 - cy)**2)
    sun = f"M{f(cx-xo)} {f(yh-g/2)}A{r} {r} 0 1 1 {f(cx+xo)} {f(yh-g/2)}Z"
    desk = f"M{f(cx-xb)} {f(yh+g/2)}H{f(cx+xb)}A{r} {r} 0 0 1 {f(cx-xb)} {f(yh+g/2)}Z"
    return sun, desk

# Master: gutter 14 (5.5 % of the 256 grid), horizon 28 below centre. Disc sits 4 px above
# geometric centre (optical centring).
MASTER = horizon(128, 124, 88, 14, 152)
# Small-size cut (≤48 px): bigger disc, double gutter, horizon a bit lower so the desk stays thick.
SMALL = horizon(128, 128, 104, 30, 158)

def sym(paths, top, bot, title='Pulpit'):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><title>{title}</title>'
            f'<path fill="{top}" d="{paths[0]}"/><path fill="{bot}" d="{paths[1]}"/></svg>\n')

def tile(paths, scale, rx, bg=INK, top=SUN, bot=CREAM, size=512):
    k = size / 256 * scale; off = size * (1 - scale) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}"><title>Pulpit</title>'
            f'<rect width="{size}" height="{size}" rx="{rx}" fill="{bg}"/>'
            f'<g transform="translate({f(off)} {f(off)}) scale({f(k)})">'
            f'<path fill="{top}" d="{paths[0]}"/><path fill="{bot}" d="{paths[1]}"/></g></svg>\n')

def wordmark(text, font_path, wght=500):
    font = TTFont(font_path)
    font = instantiateVariableFont(font, {'wght': wght})
    gs = font.getGlyphSet(); cmap = font.getBestCmap(); upm = font['head'].unitsPerEm
    hmtx = font['hmtx']; x = 0; out = []
    kern = -0.03 * upm  # tracking -3 %, matching the UI's tight headings
    for ch in text:
        gn = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        gs[gn].draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
        out.append(pen.getCommands())
        x += hmtx[gn][0] + kern
    cap = font['OS/2'].sCapHeight
    return ' '.join(out), x - kern, cap, upm

def lockup(font_path, sun, desk, out_path):
    d, width, cap, upm = wordmark('Pulpit', font_path)
    # Symbol 256 high; cap height of the word = 46 % of the symbol's disc diameter, baseline on the horizon.
    s = (176 * 0.46) / cap
    gap = 56
    sym_w = 176  # disc diameter; symbol occupies x 40..216 on its grid
    tx = 216 + gap; ty = 152 + 7 + cap * s * 0.5 - 4  # optical: word centred on the disc
    ty = 124 + cap * s / 2
    total = tx + width * s + 40
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(total)} 256"><title>Pulpit</title>'
            f'<path fill="{sun}" d="{MASTER[0]}"/><path fill="{desk}" d="{MASTER[1]}"/>'
            f'<path fill="{desk}" transform="translate({f(tx)} {f(ty)}) scale({f(s)})" d="{d}"/></svg>\n')

font = sys.argv[1]
w = lambda n, s: open(n, 'w').write(s)
w('pulpit-symbol.svg', sym(MASTER, SUN_DEEP, INK))                 # light backgrounds
w('pulpit-symbol-reversed.svg', sym(MASTER, SUN, CREAM))           # dark backgrounds
w('pulpit-symbol-black.svg', sym(MASTER, '#000', '#000'))
w('pulpit-symbol-white.svg', sym(MASTER, '#fff', '#fff'))
w('pulpit-symbol-small.svg', sym(SMALL, SUN_DEEP, INK))
w('pulpit-lockup.svg', lockup(font, SUN_DEEP, INK, None))
w('pulpit-lockup-reversed.svg', lockup(font, SUN, CREAM, None))
# Icons. iOS masks apple-touch itself -> full-bleed square. Maskable keeps the mark in the 80 % safe circle.
w('icon-tile.svg', tile(SMALL, 0.74, 112))          # "any" PWA icon, rounded tile
w('apple-touch.svg', tile(SMALL, 0.68, 0))           # full-bleed
w('maskable.svg', tile(SMALL, 0.56, 0))
w('favicon.svg', tile(SMALL, 0.8, 120))
