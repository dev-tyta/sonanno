"""The picture at the top of the sign-in email: the Record cover, "Your {year}" beside a record pressed from the sample months.

Usage: pip install fonttools brotli; needs node and ffmpeg (with librsvg). Then: python3 tools/email-header.py 2026
Writes backend/app/email/header-{year}.png (1200 by 540, shown at 600 by 270). The words are drawn as shapes, so no font is needed to show it.
"""
import json, os, subprocess, sys, tempfile
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
year = sys.argv[1] if len(sys.argv) > 1 else '2026'
font = instancer.instantiateVariableFont(TTFont(os.path.join(ROOT, 'assets/fonts/looks/familjen-grotesk.woff2')), {'wght': 700})
glyphs, cmap, upem, hmtx = font.getGlyphSet(), font.getBestCmap(), font['head'].unitsPerEm, font['hmtx']


def words(text, x, y, size, track):
    """text as one SVG path, its baseline at y, letters `track` px apart beyond their own width"""
    out, k = '', size / upem
    for ch in text:
        name = cmap[ord(ch)]
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(pen)
        out += f'<path transform="translate({x:.2f} {y:.2f}) scale({k:.5f} {-k:.5f})" d="{pen.getCommands()}"/>'
        x += hmtx[name][0] * k + track
    return out


disc = subprocess.run(['node', '-e', """
require('./app/js/review.js'); require('./app/js/cards/draw.js'); require('./app/js/cards/record.js');
const S = globalThis.Sonanno; process.stdout.write(JSON.stringify(S.record.disc(478, 214, 196, S.review.SAMPLE.months, {})));
"""], cwd=ROOT, capture_output=True, text=True, check=True).stdout
K, M = '#1B0F14', '#FFB51F'
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="540" viewBox="0 0 600 270"><rect width="600" height="270" fill="{M}"/>{json.loads(disc)}'
       f'<g fill="{K}">{words("Sonanno", 32, 52, 24, -0.5)}{words("Your", 27, 158, 96, -3.8)}{words(year, 27, 238, 96, -3.8)}</g></svg>')
out = os.path.join(ROOT, f'backend/app/email/header-{year}.png')
os.makedirs(os.path.dirname(out), exist_ok=True)
with tempfile.NamedTemporaryFile('w', suffix='.svg', delete=False) as f:
    f.write(svg)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-frames:v', '1', out], check=True)
os.unlink(f.name)
print(out, os.path.getsize(out), 'bytes')
