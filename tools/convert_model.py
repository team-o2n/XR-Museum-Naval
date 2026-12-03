"""
Konversi model OBJ (+MTL +tekstur) menjadi file ringan models/<id>.js untuk museum.

Pemakaian:
  python tools/convert_model.py "<folder model>" <berkas.obj> <berkas.mtl> <id> [--cell 0.3] [--balik]

Contoh:
  python tools/convert_model.py "RN Roma" battleship_littorio_class_roma_0.obj battleship_littorio_class_roma_0.mtl roma

  <id>      harus sama dengan id kapal di js/ships-data.js (roma, dunkerque, dst.)
  --cell    ukuran sel penyederhanaan dalam satuan model. Makin kecil makin detail tapi file makin besar
            (0.3 menghasilkan sekitar 110 ribu segitiga, sekitar 1,2 MB). Coba 0.25 atau 0.2 bila ingin lebih detail.
  --balik   putar model 180 derajat bila haluan ternyata menghadap ke kiri (lihat tools/preview_side.py).

Kebutuhan: Python 3, numpy, pillow  (pip install numpy pillow)
Asumsi model: panjang kapal di sumbu X, atas di sumbu Y, garis air di Y=0, haluan di +X.
Warna diambil dari tekstur (rata-rata per titik), tekstur aslinya tidak dipakai.
"""

import sys
import os
import json
import gzip
import base64

import numpy as np
from PIL import Image

# ---- Argumen ----
args = [a for a in sys.argv[1:] if not a.startswith('--')]
cell = float(sys.argv[sys.argv.index('--cell') + 1]) if '--cell' in sys.argv else 0.3
if '--cell' in sys.argv:
    args.remove(sys.argv[sys.argv.index('--cell') + 1])
flip = '--balik' in sys.argv
if len(args) != 4:
    sys.exit(__doc__)

D, OBJ, MTL, NAME = args[0].rstrip('/\\') + '/', args[1], args[2], args[3]

# ---- Baca MTL: nama material -> berkas tekstur ----
mt, cur = {}, None
for l in open(D + MTL, errors='ignore'):
    l = l.strip()
    if l.startswith('newmtl'):
        cur = l.split(None, 1)[1]
    elif l.startswith('map_Kd'):
        mt[cur] = l.split(None, 1)[1].replace('\\', '/')

cache = {}


def tex(p):
    """Muat tekstur sebagai array RGB 0..1, diperkecil maksimal 1024 px."""
    if p not in cache:
        im = Image.open(D + p).convert('RGBA')
        if im.size[0] > 1024:
            im = im.resize((1024, 1024))
        cache[p] = np.asarray(im).astype(np.float32)[..., :3] / 255
    return cache[p]


# ---- Baca OBJ: titik, koordinat UV, dan segitiga per material ----
V, UV, F, NT, FM, m = [], [], [], [], [], None
for l in open(D + OBJ, errors='ignore'):
    if l[0] == 'v' and l[1] == ' ':
        V.append(l[2:].split()[:3])
    elif l[:3] == 'vt ':
        UV.append(l[3:].split()[:2])
    elif l[:6] == 'usemtl':
        m = l.split(None, 1)[1].strip()
    elif l[0] == 'f':
        t = [x.split('/') for x in l[2:].split()]
        vi = [int(x[0]) for x in t]
        ti = [int(x[1]) if len(x) > 1 and x[1] else 0 for x in t]
        for k in range(1, len(t) - 1):
            F.append([vi[0], vi[k], vi[k + 1]])
            NT.append([ti[0], ti[k], ti[k + 1]])
            FM.append(m)

if not V or not F:
    sys.exit('Berkas OBJ kosong atau tidak berisi bentuk. Ekspor ulang modelnya.')

V = np.array(V, np.float32)
UV = np.array(UV, np.float32)
F = np.array(F) - 1
NT = np.array(NT) - 1
print('titik', len(V), 'segitiga', len(F))

# ---- Warna titik: ambil rata-rata piksel tekstur di tiap UV ----
col = np.full((len(V), 3), .5, np.float32)
FMa = np.array(FM, object)
for mm in set(FM):
    p = mt.get(mm)
    if not p:
        continue
    try:
        t = tex(p)
    except Exception as e:
        print('lewati tekstur', p, e)
        continue

    sel = np.where(FMa == mm)[0]
    vi = F[sel].ravel()
    ti = NT[sel].ravel()
    ok = ti >= 0
    vi, ti = vi[ok], ti[ok]

    u = UV[ti]
    h, w = t.shape[:2]
    x = ((u[:, 0] % 1) * w).astype(int).clip(0, w - 1)
    y = ((1 - (u[:, 1] % 1)) * h).astype(int).clip(0, h - 1)
    col[vi] = t[y, x]

# ---- Penyederhanaan: gabungkan titik dalam sel --cell ----
mn = V.min(0)
k = np.floor((V - mn) / cell).astype(np.int64)
key = k[:, 0] * 10**8 + k[:, 1] * 10**4 + k[:, 2]
u, inv = np.unique(key, return_inverse=True)
n = len(u)
cnt = np.bincount(inv, minlength=n).astype(np.float32)
P = np.stack([np.bincount(inv, V[:, i], n) for i in range(3)], 1) / cnt[:, None]
C = np.stack([np.bincount(inv, col[:, i], n) for i in range(3)], 1) / cnt[:, None]

T = inv[F]
ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])
T = T[ok]
_, ix = np.unique(np.sort(T, 1), axis=0, return_index=True)
T = T[np.sort(ix)]

# Buang titik yang tidak dipakai segitiga mana pun.
used = np.unique(T)
rm = -np.ones(n, np.int64)
rm[used] = np.arange(len(used))
P, C, T = P[used], C[used], rm[T]

# ---- Kemas: posisi Int16, warna Uint8, indeks Uint32, lalu gzip+base64 ----
mn2, mx2 = P.min(0), P.max(0)
q = np.round((P - mn2) / (mx2 - mn2) * 65535 - 32768).astype(np.int16)
c8 = np.clip(C * 255 * 1.15, 0, 255).astype(np.uint8)
z = gzip.compress(q.tobytes() + c8.tobytes() + T.astype(np.uint32).tobytes(), 9)

meta = dict(
    n=len(P),
    t=len(T),
    mn=mn2.tolist(),
    mx=mx2.tolist(),
    fx=-1 if flip else 1,
    b=base64.b64encode(z).decode(),
)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models', NAME + '.js')
open(out, 'w').write(
    'window.MODELS=window.MODELS||{};\nwindow.MODELS["%s"]=%s;\n' % (NAME, json.dumps(meta))
)

print('selesai:', os.path.normpath(out), round(os.path.getsize(out) / 1e6, 2), 'MB,', len(T), 'segitiga')
print('Langkah berikut: jalankan tools/preview_side.py', NAME, 'lalu tambahkan <script src="models/%s.js"> di index.html' % NAME)
