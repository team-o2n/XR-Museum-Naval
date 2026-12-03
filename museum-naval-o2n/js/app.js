/* LOGIKA APLIKASI: adegan 3D (three.js), kamera, interaksi, panel info, audio.
   Urutan bagian: scene -> ruangan -> model prosedural -> tata letak -> model detail
   -> kamera -> input -> audio -> panel -> tombol -> loop animasi. */

/* ================= Scene ================= */
const R = new THREE.WebGLRenderer({ antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.prepend(R.domElement);

const S = new THREE.Scene();
S.background = new THREE.Color(0x0b1118);
S.fog = new THREE.Fog(0x0b1118, 50, 120);

const C = new THREE.PerspectiveCamera(58, 1, .01, 200);

/* Pembuat material standar: warna, kekasaran, kilau logam. */
const M = (c, r = .7, m = .1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

S.add(new THREE.HemisphereLight(0xcfe0f2, 0x2a2018, .9));

/* ================= Ruang museum tertutup (aula melingkar) ================= */
const RM = 28;
const room = new THREE.Group();
S.add(room);

/* Dinding silinder terbuka, dilihat dari dalam (BackSide). */
const side = (c, r, hh, y) => {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, hh, 72, 1, true),
    new THREE.MeshStandardMaterial({ color: c, roughness: .85, side: THREE.BackSide })
  );
  m.position.y = y;
  room.add(m);
};
side(0x22303f, RM, 11.7, 5.15);      // dinding utama
side(0x3a2c20, RM - .05, 1.8, .2);   // papan kayu bawah

const fl = new THREE.Mesh(new THREE.CircleGeometry(RM, 72), M(0x262c33, .35, .25));
fl.rotation.x = -Math.PI / 2;
fl.position.y = -.7;
room.add(fl);

const ce = new THREE.Mesh(new THREE.CircleGeometry(RM, 72), M(0x1a222b, .9));
ce.rotation.x = Math.PI / 2;
ce.position.y = 11;
room.add(ce);

const da = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, .08, 48), M(0x3a4654, .5, .3));
da.position.y = -.66;
room.add(da);

/* 12 pilar tiap 30 derajat, plus panel lampu di langit-langit. */
for (let k = 0; k < 12; k++) {
  const a = k * Math.PI / 6;

  const pi = new THREE.Mesh(new THREE.BoxGeometry(.9, 11.7, .6), M(0x2d3d4f, .8));
  pi.position.set((RM - .4) * Math.sin(a), 5.15, -(RM - .4) * Math.cos(a));
  pi.lookAt(0, 5.15, 0);
  room.add(pi);

  const lp = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, .08, 1.6),
    new THREE.MeshBasicMaterial({ color: 0xfff4dc })
  );
  lp.position.set(22 * Math.sin(a + .26), 10.95, -22 * Math.cos(a + .26));
  room.add(lp);

  if (k % 2 === 0) {
    const l2 = lp.clone();
    l2.position.set(11 * Math.sin(a), 10.95, -11 * Math.cos(a));
    room.add(l2);
  }
}

/* ================= Model kapal sederhana (cadangan) ================= */
/* Lambung dari THREE.Shape (tampak atas) yang diekstrusi setinggi H,
   lalu ditambah bangunan atas (T), menara meriam (G), dan cerobong (F). */
function build(c) {
  const g = new THREE.Group();
  const L = c.L * U;      // panjang
  const b = c.B * U / 2;  // setengah lebar
  const h = c.H * U;      // tinggi lambung

  const add = (geo, col, x, y, z) => {
    const m = new THREE.Mesh(geo, M(col, .6, .3));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };

  /* Garis luar lambung pada bidang datar (x memanjang, y menjadi lebar). */
  const sh = new THREE.Shape();
  sh.moveTo(-L / 2, -b * .85);
  sh.lineTo(L * .2, -b);
  sh.quadraticCurveTo(L * .42, -b * .9, L / 2, 0);
  sh.quadraticCurveTo(L * .42, b * .9, L * .2, b);
  sh.lineTo(-L / 2, b * .85);
  sh.closePath();

  const hull = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }),
    M(c.col, .6, .3)
  );
  hull.rotation.x = -Math.PI / 2;
  g.add(hull);

  if (c.deck) {
    add(new THREE.BoxGeometry(L * .97, .05, b * 2.5), 0x3a4048, 0, h + .025, 0);
  }

  /* Bangunan atas: n kotak bertumpuk, tiap tingkat mengecil 10%. */
  c.T.forEach(([tx, w, d, th, n, tz]) => {
    for (let i = 0; i < n; i++) {
      const f = 1 - .1 * i;
      const hh = th * U / n;
      add(
        new THREE.BoxGeometry(w * U * f, hh, d * U * f),
        0x8d99a3,
        tx * L,
        h + (c.deck ? .05 : 0) + (i + .5) * hh,
        tz ? b * .8 : 0
      );
    }
  });

  /* Menara meriam: rumah kotak + nb laras silinder. */
  c.G.forEach(([x, lift, dir, nb = 3]) => {
    const t = new THREE.Group();
    t.position.set(x * L, h + lift * U, 0);

    const bx = new THREE.Mesh(new THREE.BoxGeometry(.55, .2, .62), M(0x5a6670, .6, .3));
    bx.position.y = .1;
    t.add(bx);

    const barrels = { 2: [-.1, .1], 3: [-.19, 0, .19], 4: [-.27, -.09, .09, .27] }[nb];
    barrels.forEach(z => {
      const bl = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .8, 8), M(0x2a3138));
      bl.rotation.z = Math.PI / 2;
      bl.position.set(dir * .55, .14, z);
      t.add(bl);
    });

    g.add(t);
  });

  /* Cerobong: silinder meruncing yang dimiringkan sedikit. */
  c.F.forEach(([x, r, fh]) => {
    const f = add(
      new THREE.CylinderGeometry(r * U * .8, r * U, fh * U, 12),
      0x3a3f45,
      x * L,
      h + fh * U / 2,
      0
    );
    f.rotation.z = -.15;
  });

  g.position.y = -h * .4;
  return g;
}

/* ================= Layar bendera negara ================= */
/* Tiap kapal punya satu layar di dinding, tepat di atas alasnya. Gambar bendera
   dimuat dari img/flags/ sesuai peta FLAG di js/ships-data.js. Selama gambar
   belum ada atau gagal dimuat, layar memakai warna negara (NC) sebagai cadangan. */
const FB = 'img/flags/';
const FLAG_W = 4;   // lebar layar (satuan dunia); tinggi mengikuti rasio gambar

function flagBanner(nav) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(FLAG_W, FLAG_W / 1.5),   // 3:2 = rasio bendera umum
    new THREE.MeshBasicMaterial({ color: NC[nav] })
  );

  const file = FLAG[nav];
  if (!file) return m;

  new THREE.TextureLoader().load(FB + file, tex => {
    m.material.map = tex;
    m.material.color.set(0xffffff);   // tampilkan gambar apa adanya
    m.material.needsUpdate = true;

    /* Lebar layar tetap; tinggi disesuaikan dengan rasio gambar bendera. */
    const a = (tex.image.width / tex.image.height) || 1.5;
    m.geometry.dispose();
    m.geometry = new THREE.PlaneGeometry(FLAG_W, FLAG_W / a);
  }, undefined, () => {
    console.warn('Bendera belum ada: ' + FB + file + ' — layar memakai warna negara');
  });

  return m;
}

/* ================= Tata letak kapal di aula ================= */
/* Enam kapal pada busur setengah lingkaran radius R0, menghadap pusat. */
const R0 = 18;
const ang = [-75, -45, -15, 15, 45, 75].map(a => a * Math.PI / 180);
const sx = ang.map(a => R0 * Math.sin(a));
const sz = ang.map(a => -R0 * Math.cos(a));
const picks = [];  // grup kapal yang bisa diklik (raycast)
const spin = [];   // grup kapal yang digoyangkan saat idle

SHIPS.forEach((c, i) => {
  const sl = new THREE.Group();
  sl.position.set(sx[i], 0, sz[i]);
  sl.rotation.y = -ang[i];
  S.add(sl);

  /* Alas pameran. */
  const pl = new THREE.Mesh(
    new THREE.BoxGeometry(c.L * U + 1.4, .7, c.B * U + 1.8),
    M(0x1e2a36, .5, .4)
  );
  pl.position.set(0, -.35, 0);
  sl.add(pl);

  /* Garis warna negara pada tepi alas. */
  const st = new THREE.Mesh(
    new THREE.BoxGeometry(c.L * U + 1.4, .08, .06),
    new THREE.MeshBasicMaterial({ color: NC[c.nav] })
  );
  st.position.set(0, -.4, (c.B * U + 1.8) / 2 + .01);
  sl.add(st);

  /* Bidang air transparan. */
  const wt = new THREE.Mesh(
    new THREE.BoxGeometry(c.L * U + 1.1, .02, c.B * U + 1.5),
    new THREE.MeshStandardMaterial({ color: 0x1d5a7e, transparent: true, opacity: .8, roughness: .2 })
  );
  wt.position.set(0, .02, 0);
  sl.add(wt);

  /* Layar bendera negara di dinding. */
  const bn = flagBanner(c.nav);
  bn.position.set((RM - .25) * Math.sin(ang[i]), 6, -(RM - .25) * Math.cos(ang[i]));
  bn.lookAt(0, 6, 0);
  S.add(bn);

  /* Lampu sorot untuk kapal berindeks genap. */
  if (i % 2 === 0) {
    const mx = (sx[i] + sx[i + 1]) / 2;
    const mz = (sz[i] + sz[i + 1]) / 2;
    const sp = new THREE.SpotLight(0xfff1d6, 1.7, 45, .75, .6);
    sp.position.set(mx * .5, 10.5, mz * .5);
    sp.target.position.set(mx, 0, mz);
    S.add(sp, sp.target);
  }

  const g = build(c);
  g.userData.i = i;   // indeks kapal, dipakai saat raycast
  sl.add(g);
  picks.push(g);
  spin.push(g);
});

/* ================= Model kapal detail (hasil konversi OBJ) ================= */
/* Format biner di dalam MD.b (base64 gzip):
   [0, n*6)             posisi Int16 terkuantisasi (3 sumbu x 2 byte)
   [n*6, n*9)           warna Uint8 per titik (3 byte)
   [n*9, n*9 + t*12)    indeks Uint32 per segitiga (3 x 4 byte) */
async function loadShip(i, MD) {
  const hp = document.querySelector('#hd p');
  const old = hp.textContent;
  hp.textContent = 'Memuat model ' + SHIPS[i].name + '…';

  try {
    const bin = Uint8Array.from(atob(MD.b), c => c.charCodeAt(0));
    const buf = await new Response(
      new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))
    ).arrayBuffer();

    const n = MD.n;
    const t = MD.t;
    const q = new Int16Array(buf.slice(0, n * 6));
    const col = new Uint8Array(buf.slice(n * 6, n * 9));
    const idx = new Uint32Array(buf.slice(n * 9, n * 9 + t * 12));

    /* Dequantisasi posisi: Int16 -> rentang asli -> skala panjang kapal. */
    const pos = new Float32Array(n * 3);
    const mn = MD.mn;
    const mx = MD.mx;
    const s = SHIPS[i].L * U / (mx[0] - mn[0]);
    const cx = (mn[0] + mx[0]) / 2;
    const cz = (mn[2] + mx[2]) / 2;

    for (let k = 0; k < n; k++) {
      pos[k * 3] = ((q[k * 3] + 32768) / 65535 * (mx[0] - mn[0]) + mn[0] - cx) * s;
      pos[k * 3 + 1] = ((q[k * 3 + 1] + 32768) / 65535 * (mx[1] - mn[1]) + mn[1]) * s;
      pos[k * 3 + 2] = ((q[k * 3 + 2] + 32768) / 65535 * (mx[2] - mn[2]) + mn[2] - cz) * s;
    }

    /* fx < 0: model dicerminkan pada X dan Z agar haluan menghadap benar. */
    if (MD.fx < 0) {
      for (let k = 0; k < n; k++) {
        pos[k * 3] *= -1;
        pos[k * 3 + 2] *= -1;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: .7,
        metalness: .2,
        side: THREE.DoubleSide
      })
    );

    /* Ganti model sederhana dengan model detail. */
    const g = picks[i];
    while (g.children.length) g.remove(g.children[0]);
    g.add(mesh);
    g.position.y = .02;
  } catch (e) {
    console.warn('Model detail gagal dimuat, memakai model sederhana', e);
  }

  hp.textContent = old;
}

/* ================= Kamera orbit ================= */
/* cam = posisi sekarang, goal = posisi tujuan; keduanya di-lerp tiap frame.
   t = titik pusat putar, r = jarak kamera, yaw/pitch = arah pandang. */
let locked = false;
const PH = [0, 0, 0, 0, 0, 0];
const FLOOR = -.62;
const cam = { t: new THREE.Vector3(), r: 0, yaw: 0, pitch: 0, ox: 0, oy: 0 };
const goal = { t: new THREE.Vector3(), r: 0, yaw: 0, pitch: 0 };

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const HR = () => innerWidth / innerHeight < .8 ? 54 : 32;   // jarak awal: portrait / lanskap

/* Vektor arah pandang dari yaw dan pitch. */
function dirOf(y, p) {
  return new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
}

/* Geser titik pusat sejauh d sepanjang vektor v. */
function mv(v, d) {
  goal.t.addScaledVector(v, d);
  goal.t.y = Math.max(FLOOR, goal.t.y);
}

/* Zoom: saat terkunci mengubah jarak, saat bebas menggeser titik pusat. */
function dolly(a) {
  if (locked) goal.r = Math.min(80, Math.max(.05, goal.r - a));
  else mv(dirOf(goal.yaw, goal.pitch), a);
}

/* Skala kecepatan gerak: makin dekat kapal makin lambat. */
function sc() {
  if (locked) return Math.max(.02, goal.r * .25);
  let d = 1e9;
  sx.forEach((x, k) => d = Math.min(d, Math.hypot(goal.t.x - x, goal.t.y - 1, goal.t.z - sz[k])));
  return Math.max(.15, Math.min(6, (d - 2) * .35));
}

function snap() {
  cam.t.copy(goal.t);
  cam.r = goal.r;
  cam.yaw = goal.yaw;
  cam.pitch = goal.pitch;
}

/* Jaga titik pusat tetap di dalam ruangan dan di atas lantai. */
function clampGoal() {
  goal.t.y = Math.min(10.4, Math.max(FLOOR, goal.t.y));

  const hh = Math.hypot(goal.t.x, goal.t.z);
  if (hh > 26.5) {
    goal.t.x *= 26.5 / hh;
    goal.t.z *= 26.5 / hh;
  }

  if (goal.r > 0) {
    const m = (goal.t.y - FLOOR) / goal.r;
    if (m < 1) goal.pitch = Math.min(goal.pitch, Math.asin(Math.max(-1, m)));
  }
}

/* Kunci kamera ke kapal i; pt = titik yang diklik (opsional). */
function lockTo(i, pt) {
  let T, yaw, pitch, r;

  if (pt) {
    T = pt.clone();
    const v = T.clone().sub(C.position);
    yaw = Math.atan2(v.x, -v.z);
    pitch = Math.max(-.6, Math.min(-.12, Math.atan2(v.y, Math.hypot(v.x, v.z))));
    r = Math.max(3, Math.min(12, v.length() * .55));
  } else {
    T = new THREE.Vector3(sx[i], 1.2, sz[i]);
    yaw = ang[i] - .3;
    pitch = -.28;
    r = 11;
  }

  goal.t.copy(T);
  goal.r = r;
  goal.yaw = cam.yaw + wrap(yaw - cam.yaw);
  goal.pitch = pitch;
  locked = true;
}

/* Kembali ke posisi awal di tengah aula. */
function go() {
  goal.t.set(0, 2.2, 0);
  goal.r = 0;
  locked = false;
  goal.yaw = cam.yaw + wrap(-cam.yaw);
  goal.pitch = -.05;
}

go();
snap();

function size() {
  R.setSize(innerWidth, innerHeight);
  C.aspect = innerWidth / innerHeight;
  C.updateProjectionMatrix();
}

/* ================= Input: pointer, sentuh, roda, klik ================= */
let sel = -1;
let down = null;
const ptr = new Map();
let pd = 0;
const pdist = () => {
  const a = [...ptr.values()];
  return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
};

R.domElement.addEventListener('contextmenu', e => e.preventDefault());

R.domElement.addEventListener('pointerdown', e => {
  ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
  R.domElement.setPointerCapture(e.pointerId);

  if (ptr.size === 1) {
    down = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY };
  } else {
    down = null;
    pd = pdist();
  }
});

R.domElement.addEventListener('pointermove', e => {
  if (!ptr.has(e.pointerId)) return;
  ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });

  /* Dua jari: cubit untuk zoom. */
  if (ptr.size === 2) {
    const nd = pdist();
    if (pd > 0 && nd > 0) dolly((nd - pd) * .02 * sc());
    pd = nd;
    return;
  }

  if (!down) return;
  const dx = e.clientX - down.px;
  const dy = e.clientY - down.py;

  if (e.shiftKey || e.ctrlKey || (e.buttons & 2)) {
    /* Geser kamera ke samping / naik-turun. */
    const k = .01 * sc();
    const y = goal.yaw;
    mv(new THREE.Vector3(Math.cos(y), 0, Math.sin(y)), -dx * k);
    mv(new THREE.Vector3(0, 1, 0), dy * k);
  } else {
    /* Seret biasa: menoleh. */
    goal.yaw -= dx * .004;
    goal.pitch = Math.max(-1.5, Math.min(1.5, goal.pitch + dy * .004));
  }

  down.px = e.clientX;
  down.py = e.clientY;
});

R.domElement.addEventListener('pointercancel', e => {
  ptr.delete(e.pointerId);
  down = null;
});

R.domElement.addEventListener('pointerup', e => {
  ptr.delete(e.pointerId);
  if (!down) return;

  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  if (moved > 5) return;   // bukan klik, melainkan seret

  const rc = new THREE.Raycaster();
  rc.setFromCamera(
    new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1),
    C
  );

  const hit = rc.intersectObjects(picks, true)[0];
  if (hit) {
    let o = hit.object;
    while (o.userData.i === undefined) o = o.parent;
    show(o.userData.i, hit.point);
  }
});

R.domElement.addEventListener('wheel', e => {
  e.preventDefault();   // cegah zoom halaman saat Ctrl digulir
  dolly(-e.deltaY * .01 * sc());
}, { passive: false });

/* ================= Audio dan narasi ================= */
let ac, snd = true, nar = false;

/* Nada pendek dengan Web Audio. */
function tone(f, type, d, v = .15) {
  if (!snd) return;
  try {
    ac = ac || new AudioContext();
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(v, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d);
    o.connect(g);
    g.connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + d);
  } catch (e) {}
}

/* Narasi suara bahasa Indonesia (hanya bila diaktifkan). */
function speak(t) {
  try {
    speechSynthesis.cancel();
    if (nar) {
      const u = new SpeechSynthesisUtterance(t);
      u.lang = 'id-ID';
      speechSynthesis.speak(u);
    }
  } catch (e) {}
}

/* ================= Panel info ================= */
const P = document.getElementById('pn');

/* Sketsa profil samping kapal sebagai SVG (belum dipakai di panel). */
function profile(c) {
  const s = 300 / c.L;
  const y0 = 62;
  const k = v => (v * s).toFixed(1);
  const x = f => 160 + f * 300;

  let o = `<svg viewBox="0 0 320 90" role="img" aria-label="Sketsa profil ${c.name}"><polygon points="12,62 296,62 316,44 12,48" fill="#8d99a3"/>`;

  if (c.deck) o += `<rect x="14" y="44" width="296" height="4" fill="#4a525c"/>`;

  c.T.forEach(([tx, w, d, h, n]) => {
    for (let i = 0; i < n; i++) {
      const f = 1 - .1 * i;
      const hh = h / n;
      o += `<rect x="${(x(tx) - w * f * s / 2).toFixed(1)}" y="${(48 - (i + 1) * hh * s).toFixed(1)}" width="${k(w * f)}" height="${k(hh)}" fill="#b0bac3"/>`;
    }
  });

  c.G.forEach(([f, l, dir]) => {
    o += `<rect x="${(x(f) - 13 * s / 2 * 1.2).toFixed(1)}" y="${(48 - (l + 7) * s).toFixed(1)}" width="${k(26)}" height="${k(7)}" fill="#6a7681"/>`
      + `<rect x="${dir > 0 ? x(f) : x(f) - 30 * s}" y="${(48 - (l + 4) * s).toFixed(1)}" width="${k(30)}" height="2" fill="#2a3138"/>`;
  });

  c.F.forEach(([f, r, h]) => {
    o += `<rect x="${(x(f) - r * s).toFixed(1)}" y="${(48 - h * s).toFixed(1)}" width="${k(r * 2)}" height="${k(h)}" fill="#4a4f55"/>`;
  });

  return o + `<rect x="0" y="62" width="320" height="28" fill="#1d5a7e" opacity=".6"/></svg>`;
}

/* Tampilkan panel info kapal i. */
function show(i, pt) {
  const c = SHIPS[i];

  /* Klik ulang pada kapal yang sama saat terkunci: perbarui pusat putar saja. */
  if (pt && i === sel && locked) {
    lockTo(i, pt);
    return;
  }

  sel = i;
  lockTo(i, pt);
  tone(196 + i * 28, 'sine', 1.2);
  tone(98 + i * 11, 'sawtooth', .9, .07);

  const rows = [
    ['Panjang', c.L.toString().replace('.', ',') + ' m'],
    ['Lebar', c.B.toString().replace('.', ',') + ' m'],
    ['Bobot standar', c.disp.toLocaleString('id-ID') + ' ton'],
    ['Kecepatan', c.spd.toString().replace('.', ',') + ' knot'],
    ['Daya mesin', c.shp.toLocaleString('id-ID') + ' shp'],
    ['Meriam utama', c.gun ? c.gn + ' × ' + c.gun + ' mm' : 'Tidak ada']
  ];

  P.innerHTML = `<button class="cl" onclick="closeP()" aria-label="Tutup panel">✕</button>`
    + `<span class="tag" style="background:${NCS[c.nav]}">${NAVY[c.nav]}</span>`
    + `<h2>${c.name}</h2>`
    + `<div class="cls">${c.cls} · ${c.yr}</div>`
    + `<table>${rows.map(([l, v]) => `<tr><td>${l}</td><td>${v}</td></tr>`).join('')}</table>`
    + `<p><b>Arsitektur dan rekayasa.</b> ${c.eng}</p>`
    + `<p><b>Sejarah.</b> ${c.his}</p>`
    + `<p style="font-size:.75rem;color:var(--mu)">Angka spesifikasi merupakan ringkasan dari sumber umum dan sebagian berupa pendekatan.</p>`;

  P.className = '';
  speak(c.eng + ' ' + c.his);
}

/* Mode perbandingan: bar ternormalisasi terhadap nilai terbesar tiap metrik. */
function compare() {
  sel = -1;
  go();
  tone(440, 'triangle', .4);

  const METRICS = [
    ['Panjang (m)', 'L'],
    ['Bobot standar (ton)', 'disp'],
    ['Kecepatan (knot)', 'spd'],
    ['Daya mesin (shp)', 'shp'],
    ['Meriam utama (mm)', 'gun']
  ];

  P.innerHTML = `<button class="cl" onclick="closeP()" aria-label="Tutup panel">✕</button>`
    + `<h2>Komparasi armada</h2>`
    + `<div class="cls">${Object.keys(NAVY).map(k => `<span style="color:${NCS[k]}">■</span> ${NAVY[k]}`).join(' · ')}</div>`
    + METRICS.map(([l, k]) => {
        const mx = Math.max(...SHIPS.map(s => s[k]));
        return `<div class="row"><b>${l}</b>`
          + SHIPS.map(s => `<div>${s.name}: ${s[k] ? s[k].toLocaleString('id-ID') : 'tidak ada'}<div class="bar" style="width:${s[k] / mx * 100}%;background:${NCS[s.nav]}"></div></div>`).join('')
          + `</div>`;
      }).join('')
    + `<p><b>Kesimpulan rekayasa.</b> Setiap kapal adalah kompromi antara daya tembak, lapis baja, dan kecepatan. Yamato memaksimalkan senjata dan baja, Iowa dan Dunkerque menekankan kecepatan, Bismarck dan Roma mencari keseimbangan, sedangkan Vanguard adalah kapal perang terakhir Inggris yang selesai terlambat.</p>`;

  P.className = '';
  speak('Setiap kapal adalah kompromi antara daya tembak, lapis baja, dan kecepatan.');
}

/* Tutup panel dan kembalikan kamera ke tengah. */
function closeP() {
  P.className = 'off';
  sel = -1;
  go();
  try { speechSynthesis.cancel(); } catch (e) {}
}

/* ================= Bilah tombol ================= */
const B = document.getElementById('bar');

/* Satu tombol per kapal. */
SHIPS.forEach((c, i) => {
  const b = document.createElement('button');
  b.style.borderLeft = '4px solid ' + NCS[c.nav];
  b.textContent = c.name.split(' (')[0];
  b.onclick = () => show(i);
  B.append(b);
});

/* Tombol umum: bandingkan, reset, suara, narasi. */
[
  ['Bandingkan', compare],
  ['Reset', closeP],
  ['Suara: aktif', e => {
    snd = !snd;
    e.target.textContent = 'Suara: ' + (snd ? 'aktif' : 'mati');
  }],
  ['Narasi: mati', e => {
    nar = !nar;
    e.target.textContent = 'Narasi: ' + (nar ? 'aktif' : 'mati');
    if (!nar) try { speechSynthesis.cancel(); } catch (x) {}
  }]
].forEach(([t, f]) => {
  const b = document.createElement('button');
  b.textContent = t;
  b.onclick = f;
  B.append(b);
});

/* ================= Mode presentasi: layar penuh + kunci pintasan browser ================= */
/* Ctrl+W, Ctrl+T, Ctrl+R, dan F5 tidak bisa dicegah dari tab biasa. Halaman hanya boleh
   menahannya lewat Keyboard Lock, dan API itu hanya berlaku saat halaman dalam layar penuh
   (Chrome/Edge). Jadi mode presentasi = layar penuh + kunci tombol. */
const LOCK_KEYS = [
  'KeyW', 'KeyT', 'KeyR', 'KeyN', 'KeyP', 'KeyS', 'KeyD', 'KeyA', 'KeyF',
  'KeyG', 'KeyO', 'KeyU', 'KeyJ', 'KeyL', 'KeyI', 'F5', 'F12', 'Tab'
];
let kbLocked = false;

function unlockKeys() {
  kbLocked = false;
  if (navigator.keyboard) {
    try { navigator.keyboard.unlock(); } catch (x) {}
  }
}

async function lockKeys() {
  if (!navigator.keyboard || !document.fullscreenElement) return;
  try {
    await navigator.keyboard.lock(LOCK_KEYS);
    kbLocked = true;
  } catch (x) {
    kbLocked = false;
  }
}

async function present() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
  } catch (x) {}
  await lockKeys();
}

/* Tombol layar penuh di bilah bawah. */
const fb = document.createElement('button');
fb.textContent = 'Layar penuh';
fb.onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else present();
};
B.append(fb);

addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) lockKeys();
  else unlockKeys();
  fb.textContent = document.fullscreenElement ? 'Keluar layar penuh' : 'Layar penuh';
});

/* Interaksi pertama langsung membawa halaman ke mode presentasi. */
function autoPresent() {
  removeEventListener('pointerdown', autoPresent, true);
  removeEventListener('keydown', autoPresent, true);
  present();
}
addEventListener('pointerdown', autoPresent, true);
addEventListener('keydown', autoPresent, true);

/* ================= Loop animasi ================= */
addEventListener('resize', size);
size();

/* Muat model detail satu per satu; selama menunggu tetap tampil model sederhana. */
(async () => {
  for (let k = 0; k < SHIPS.length; k++) {
    if (window.MODELS && MODELS[SHIPS[k].id]) await loadShip(k, MODELS[SHIPS[k].id]);
  }
})();

/* Layar portrait: mulai dengan jarak lebih jauh. */
if (C.aspect < .8) {
  go();
  snap();
}

const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const K = new Set();
let LT = 0;

/* Nama tombol untuk gerak: Spacebar naik, LeftCtrl turun, sisanya huruf. */
const kbName = e => {
  if (e.code === 'Space') return 'space';
  if (e.code === 'ControlLeft') return 'ctrl';
  return e.key.toLowerCase();
};

addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeP();
    return;
  }
  /* Mode presentasi: pintasan browser yang dikunci tetap dibatalkan. */
  if (kbLocked && LOCK_KEYS.includes(e.code)) e.preventDefault();
  /* Ctrl kiri dipakai untuk turun, jadi jangan dibuang oleh cek ctrlKey. */
  if (e.code === 'ControlLeft') {
    K.add('ctrl');
    return;
  }
  /* Ctrl boleh dipakai bersama tombol lain; yang dimatikan hanya pintasan browser. */
  if (e.ctrlKey) e.preventDefault();
  if (e.metaKey || e.altKey) return;
  /* Spacebar jangan sampai ikut menggulir halaman. */
  if (e.code === 'Space') e.preventDefault();
  K.add(kbName(e));
});

addEventListener('keyup', e => K.delete(kbName(e)));
addEventListener('blur', () => K.clear());

(function loop(t) {
  requestAnimationFrame(loop);

  /* Goyangan idle tiap kapal, kecuali yang sedang dipilih. */
  spin.forEach((g, i) => {
    if (sel !== i) PH[i] += Math.min(50, t - LT);
    g.rotation.y = reduce ? 0 : .3 * Math.sin(PH[i] * .0004 + i * 1.7);
  });

  const dt = Math.min(.05, (t - LT) / 1000);
  LT = t;

  /* Gerak keyboard: W/S maju-mundur, A/D samping, Space/LeftCtrl naik-turun, Z/X zoom. */
  if (K.size) {
    const sp = sc() * 1.6 * (K.has('shift') ? 3 : 1) * dt;
    const y = goal.yaw;
    const f = (K.has('w') ? 1 : 0) - (K.has('s') ? 1 : 0);
    const r = (K.has('d') ? 1 : 0) - (K.has('a') ? 1 : 0);
    const z = (K.has('z') ? 1 : 0) - (K.has('x') ? 1 : 0);
    const u = (K.has('space') ? 1 : 0) - (K.has('ctrl') ? 1 : 0);

    goal.t.x += (Math.sin(y) * f + Math.cos(y) * r) * sp;
    goal.t.z += (-Math.cos(y) * f + Math.sin(y) * r) * sp;
    goal.t.y += u * sp;
    if (z) dolly(z * sp);
  }

  clampGoal();

  /* Pergerakan halus menuju tujuan. */
  cam.t.lerp(goal.t, .12);
  cam.r += (goal.r - cam.r) * .12;
  cam.yaw += (goal.yaw - cam.yaw) * .12;
  cam.pitch += (goal.pitch - cam.pitch) * .12;

  /* Posisi kamera = titik pusat - arah pandang x jarak. */
  const d = dirOf(cam.yaw, cam.pitch);
  C.position.copy(cam.t).addScaledVector(d, -cam.r);

  {
    const hr = Math.hypot(C.position.x, C.position.z);
    if (hr > 27.4) {
      C.position.x *= 27.4 / hr;
      C.position.z *= 27.4 / hr;
    }
    C.position.y = Math.min(10.7, Math.max(FLOOR, C.position.y));
  }

  C.lookAt(C.position.clone().add(d));

  /* Geser gambar agar kapal tidak tertutup panel saat kamera terkunci. */
  const por = C.aspect < .8;
  cam.ox += ((locked && !por ? .17 : 0) - cam.ox) * .1;
  cam.oy += ((locked && por ? .2 : 0) - cam.oy) * .1;

  if (Math.abs(cam.ox) + Math.abs(cam.oy) > .001) {
    const W = innerWidth;
    const H = innerHeight;
    C.setViewOffset(W, H, cam.ox * W, cam.oy * H, W, H);
  } else {
    C.clearViewOffset();
  }

  R.render(S, C);
})(0);
