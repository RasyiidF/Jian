const screens = [...document.querySelectorAll('.screen')];
const audio = document.getElementById('bgm');
const playBtn = document.getElementById('playBtn');

function show(el) {
  screens.forEach(s => s.classList.toggle('active', s === el));
  window.scrollTo(0, 0);
}

document.querySelectorAll('[data-next]').forEach(b => b.addEventListener('click', () =>
  show(screens[screens.indexOf(b.closest('.screen')) + 1])));
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () =>
  show(document.getElementById(b.dataset.go))));

// Pemutar lagu bergaya liquid glass
const player = document.getElementById('player');
const likeBtn = document.getElementById('likeBtn');
const toggle = () => audio.paused ? audio.play().catch(() => {}) : audio.pause();
playBtn.addEventListener('click', toggle);
['play', 'pause'].forEach(ev => audio.addEventListener(ev, () => {
  player.classList.toggle('playing', !audio.paused);
  playBtn.setAttribute('aria-label', audio.paused ? 'Putar lagu' : 'Jeda lagu');
}));
likeBtn.addEventListener('click', () =>
  likeBtn.setAttribute('aria-pressed', likeBtn.getAttribute('aria-pressed') !== 'true'));
document.getElementById('skipBtn').addEventListener('click', () => {
  if (audio.duration) audio.currentTime = (audio.currentTime + 10) % audio.duration;
});
audio.addEventListener('timeupdate', () => {
  document.getElementById('progress').style.width = (audio.currentTime / audio.duration * 100 || 0) + '%';
});

// Galeri berbingkai: photos/01.jpeg sampai photos/32.jpeg, diselingi kutipan dari surat
const grid = document.getElementById('grid');
const quotes = [...document.querySelectorAll('#letter article p')]
  .map(p => p.textContent).filter(t => t.length < 130).slice(1, 4);
for (let n = 1; n <= 32; n++) {
  const fig = document.createElement('figure');
  fig.className = 'frame';
  const no = String(n).padStart(2, '0');
  fig.innerHTML = `<img src="photos/${no}.jpeg" alt="Foto ${n}" loading="lazy"><figcaption>kenangan ${no}</figcaption>`;
  if (n % 3 === 1) fig.insertAdjacentHTML('beforeend', `<img class="deco${n % 2 ? '' : ' low'}" src="bunga.png" alt="">`);
  grid.appendChild(fig);
  if (n % 8 === 0 && quotes[n / 8 - 1]) {
    const q = document.createElement('blockquote');
    q.className = 'quote';
    q.textContent = quotes[n / 8 - 1];
    grid.appendChild(q);
  }
}

// Animasi buka surat: amplop terbuka, bunga menyembur memenuhi layar, lalu surat muncul
const envelope = document.getElementById('envelope');
const canvas = document.getElementById('bloom');
const ctx = canvas.getContext('2d');
const flower = new Image();
flower.src = 'bunga.png';
let opening = false;

// tiga nuansa bunga (file terpisah agar tampil sama di iPhone)
const variants = ['bunga', 'bunga-pucat', 'bunga-gelap'].map(n => {
  const img = new Image();
  img.src = n + '.png';
  return img;
});

function finish() {
  canvas.style.display = 'none';
  envelope.classList.remove('opening');
  opening = false;
}

function bloom() {
  const next = document.getElementById('letter');
  const box = envelope.getBoundingClientRect();
  const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  canvas.style.opacity = 1;
  canvas.style.display = 'block';

  const sx = box.left + box.width / 2, sy = box.top + box.height * 0.35;
  const d = Math.max(70, Math.min(W, H) / 7);
  const items = [];
  for (let y = 0; y <= H + d; y += d) {
    for (let x = 0; x <= W + d; x += d) {
      for (let k = 0; k < 2; k++) {
        const tx = x + (Math.random() - .5) * d, ty = y + (Math.random() - .5) * d;
        items.push({
          tx, ty,
          size: d * (1.6 + Math.random()),
          rot: Math.random() * 6.28,
          img: variants[Math.floor(Math.random() * 3)],
          delay: Math.hypot(tx - sx, ty - sy) / Math.hypot(W, H) * 1100 + Math.random() * 350
        });
      }
    }
  }
  items.sort((a, b) => a.delay - b.delay);

  const t0 = performance.now();
  let switched = false;
  (function frame(now) {
    const t = now - t0;
    ctx.clearRect(0, 0, W, H);
    // lapisan dasar menutup celah di antara bunga
    ctx.globalAlpha = Math.min(1, Math.max(0, (t - 1700) / 800));
    ctx.fillStyle = '#4a6598';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    for (const f of items) {
      const p = Math.min(1, Math.max(0, (t - f.delay) / 1300));
      if (!p) continue;
      const e = 1 - Math.pow(1 - p, 3);
      const s = f.size * (.12 + .88 * e);
      ctx.save();
      ctx.translate(sx + (f.tx - sx) * e, sy + (f.ty - sy) * e);
      ctx.rotate(f.rot + (1 - e) * 2 + t / 9000);
      ctx.drawImage(f.img, -s / 2, -s / 2, s, s * f.img.height / f.img.width);
      ctx.restore();
    }
    if (t > 3400 && !switched) { switched = true; show(next); }
    if (t > 3400) canvas.style.opacity = Math.max(0, 1 - (t - 3400) / 1300);
    if (t < 4700) requestAnimationFrame(frame); else finish();
  })(t0);
}

envelope.addEventListener('click', () => {
  if (opening) return;
  opening = true;
  audio.play().catch(() => {}); // langsung saat diketuk, agar diizinkan browser
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !flower.naturalWidth) {
    show(document.getElementById('letter'));
    finish();
    return;
  }
  envelope.classList.add('opening');
  setTimeout(bloom, 1000);
});

// Sebelum galeri: hujan piksel, buket bunga tumbuh, lalu buyar
const pix = document.getElementById('pixel');
const pctx = pix.getContext('2d');
let pixRun = 0;

function buildBouquet() {
  const cells = new Map(); // satu piksel per kotak
  const N = 90;
  const put = (x, y, color, at) => {
    const gx = Math.round(x * N), gy = Math.round(y * N);
    cells.set(gx + ',' + gy, { x: gx / N, y: gy / N, color, at, vx: Math.random() - .5, vy: Math.random() - .7 });
  };
  const heads = [[0,-.55,.2],[-.34,-.38,.18],[.34,-.4,.18],[-.17,-.16,.19],[.2,-.14,.19],[-.52,-.1,.13],[.54,-.12,.13]];
  const buds = [[-.3,-.75],[.27,-.78],[-.58,-.45],[.6,-.48],[.04,-.9],[-.7,-.22],[.72,-.25]];
  [...heads, ...buds].forEach(([hx, hy]) => {
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const x = 2 * (1 - t) * t * hx * .15 + t * t * hx;
      const y = (1 - t) * (1 - t) * .85 + 2 * (1 - t) * t * .35 + t * t * hy;
      const green = Math.random() < .5 ? '#5fae8a' : '#83cfa4';
      put(x, y, green, .4 + t * 1.8);
      put(x + 1 / N, y, green, .4 + t * 1.8);
      if (i % 9 === 0 && t > .15 && t < .8) {
        const side = i % 18 ? 1 : -1;
        for (let k = 1; k < 9; k++) put(x + side * k / N, y - k * .6 / N, '#4f9678', .6 + t * 1.8 + k * .03);
      }
    }
  });
  buds.forEach(([bx, by]) => {
    for (let x = -.035; x <= .035; x += 1 / N)
      for (let y = -.075; y <= .075; y += 1 / N)
        if ((x / .035) ** 2 + (y / .075) ** 2 <= 1) put(bx + x, by + y, y < 0 ? '#c3ccf8' : '#8ea4dd', 2.1 + Math.random() * .5);
  });
  heads.forEach(([hx, hy, r], n) => {
    for (let x = -r; x <= r; x += 1 / N)
      for (let y = -r; y <= r; y += 1 / N) {
        const d = Math.hypot(x, y);
        const edge = r * (.5 + .5 * Math.sqrt(Math.abs(Math.cos(2.5 * (Math.atan2(y, x) + n)))));
        if (d > edge) continue;
        const k = d / r;
        const color = k < .14 ? '#fff3c4' : k < .34 ? '#eef0ff' : k < .56 ? '#a9bcef' : d > edge - 1.5 / N ? '#3c5599' : Math.random() < .2 ? '#8aa3e0' : '#6c89cf';
        put(hx + x, hy + y, color, 2.5 + n * .12 + k * .9);
      }
  });
  return [...cells.values()];
}

function playPixel() {
  const gallery = document.getElementById('gallery');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return show(gallery);
  const run = ++pixRun;
  const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  pix.width = W * dpr; pix.height = H * dpr;
  pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  pix.style.display = 'block';
  pix.style.opacity = 1;
  const scale = Math.min(W * .46, H * .36), cx = W / 2, cy = H * .44, size = scale / 90;
  const cells = buildBouquet();
  const rain = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: -Math.random() * H, v: H * (.5 + Math.random() * .5) }));
  const t0 = performance.now();
  let switched = false;
  pix.onclick = () => { pixRun++; pix.style.display = 'none'; show(gallery); };

  (function frame(now) {
    if (run !== pixRun) return;
    const t = (now - t0) / 1000;
    pctx.fillStyle = '#000520';
    pctx.fillRect(0, 0, W, H);
    if (t < 2.6) {
      pctx.fillStyle = '#8ea4dd';
      rain.forEach(d => {
        for (let k = 0; k < 6; k++) {
          pctx.globalAlpha = Math.max(0, (1 - k / 6) * (1 - t / 2.6));
          pctx.fillRect(d.x, d.y + d.v * t * 1.6 - k * 6, 3, 3);
        }
      });
    }
    const out = Math.max(0, t - 6.2); // waktu buyar
    cells.forEach(c => {
      if (t < c.at) return;
      pctx.globalAlpha = Math.max(0, Math.min(1, (t - c.at) * 3) - out / 1.3);
      pctx.fillStyle = c.color;
      pctx.fillRect(cx + (c.x + c.vx * out * out * .7) * scale, cy + (c.y + c.vy * out * out * .7) * scale, size * .85, size * .85);
    });
    pctx.globalAlpha = Math.min(1, Math.max(0, t - 4.2));
    pctx.fillStyle = '#eef0ff';
    pctx.textAlign = 'center';
    const ty = cy + scale * .85 + 36;
    pctx.font = 'italic 18px Alice, Georgia, serif';
    pctx.fillText('untuk', cx, ty);
    pctx.font = '30px Alice, Georgia, serif';
    pctx.fillText('kamu', cx, ty + 34);
    pctx.globalAlpha = 1;
    if (t > 7.6 && !switched) { switched = true; show(gallery); }
    if (t > 7.6) pix.style.opacity = Math.max(0, 1 - (t - 7.6));
    if (t < 8.6) requestAnimationFrame(frame); else pix.style.display = 'none';
  })(t0);
}
document.getElementById('openGallery').addEventListener('click', playPixel);
