"""
Gambar siluet samping sebuah model di models/<id>.js menjadi tools/preview_<id>.png.
Dipakai untuk memeriksa arah haluan SEBELUM dipasang.

  python tools/preview_side.py <id>

Haluan yang benar ada di KANAN gambar: ujung runcing, tinggi, dan dua menara meriam depan.
Buritan di kiri: tumpul, rendah, ada kemudi dan baling-baling. Bila terbalik, ulangi konversi dengan --balik.
"""

import sys
import os
import re
import json
import gzip
import base64

import numpy as np
from PIL import Image, ImageDraw

if len(sys.argv) != 2:
    sys.exit(__doc__)

here = os.path.dirname(os.path.abspath(__file__))

# ---- Baca metadata model dari models/<id>.js ----
txt = open(os.path.join(here, '..', 'models', sys.argv[1] + '.js')).read()
M = json.loads(re.search(r'=(\{.*\});', txt, re.S).group(1))

# ---- Bongkar posisi (Int16) dan indeks segitiga (Uint32) ----
z = gzip.decompress(base64.b64decode(M['b']))
n, t = M['n'], M['t']

q = np.frombuffer(z[:n * 6], np.int16).reshape(n, 3).astype(np.float32)
mn, mx = np.array(M['mn']), np.array(M['mx'])
P = (q + 32768) / 65535 * (mx - mn) + mn

T = np.frombuffer(z[n * 9:n * 9 + t * 12], np.uint32).reshape(t, 3)

if M.get('fx', 1) < 0:
    P[:, 0] *= -1
    P[:, 2] *= -1

# ---- Gambar siluet tampak samping ----
W = 1500
s = (W - 60) / np.ptp(P[:, 0])
x0 = P[:, 0].min()

im = Image.new('RGB', (W, 330), 'white')
dr = ImageDraw.Draw(im)

for a, b, c in T:
    pts = [(30 + (P[i, 0] - x0) * s, 280 - (P[i, 1] + 4) * s) for i in (a, b, c)]
    dr.polygon(pts, fill=(60, 60, 60))

dr.text(
    (10, 8),
    sys.argv[1] + ': kiri = buritan (belakang), kanan = haluan (depan) bila arah sudah benar',
    fill='red',
)

out = os.path.join(here, 'preview_%s.png' % sys.argv[1])
im.save(out)
print('tersimpan:', out)
