/* =========================================================
   ⚙️  PENGATURAN — edit bagian ini saja
   ========================================================= */
const CONFIG = {
  // Lagu: taruh file di folder "music" lalu sesuaikan nama file & teks di bawah
  song: {
    src:    'music/lagu.mp3',
    title:  'Photograph',
    artist: 'Ed Sheeran'
  },

  // Foto: taruh di folder "photos" dengan nama 01.jpg, 02.jpg, ... 32.jpg
  // (format .jpg / .jpeg / .png / .webp otomatis dikenali)
  photoFolder: 'photos/',
  photoCount:  32,

  // Caption polaroid. Nomor = urutan foto. Yang tidak diisi memakai "kenangan #NN".
  captions: {
    1: 'kopi pagi & rencana kita',
    2: 'piknik kecil, tawa besar',
    3: 'senja favorit berdua',
    4: 'surat pertama, rasa yang sama',
    5: 'rumah adalah kamu',
    6: 'sampai nanti, sampai selalu'
  }
};

/* =========================================================
   Hati dekoratif
   ========================================================= */
const heartSVG = `<svg viewBox="0 0 32 30" xmlns="http://www.w3.org/2000/svg">
  <path d="M16 28S2 18 2 9a7 7 0 0113-3 7 7 0 0113 3c0 9-14 19-14 19z" fill="#b91d2c"/>
  <path d="M16 6 L16 24" stroke="rgba(0,0,0,.12)" stroke-width="1"/>
</svg>`;
document.querySelectorAll('.heart').forEach(el => el.innerHTML = heartSVG);

/* =========================================================
   Pemutar lagu
   ========================================================= */
const audio     = document.getElementById('bgm');
const player    = document.getElementById('player');
const playBtn   = document.getElementById('playBtn');
const hint      = document.getElementById('hint');
const titleEl   = document.getElementById('songTitle');
const artistEl  = document.getElementById('songArtist');
const progress  = document.getElementById('songProgress');

titleEl.textContent  = CONFIG.song.title;
artistEl.textContent = CONFIG.song.artist;
audio.src = CONFIG.song.src;
audio.volume = 0.85;

let userPaused = false;
let broken = false;

audio.addEventListener('play',  () => {
  player.classList.add('playing');
  playBtn.setAttribute('aria-label', 'Jeda lagu');
  hint.classList.add('hide');
});
audio.addEventListener('pause', () => {
  player.classList.remove('playing');
  playBtn.setAttribute('aria-label', 'Putar lagu');
});
audio.addEventListener('timeupdate', () => {
  if (isFinite(audio.duration) && audio.duration > 0) {
    progress.style.width = (audio.currentTime / audio.duration * 100) + '%';
  }
});
audio.addEventListener('error', () => {
  broken = true;
  titleEl.textContent  = 'Lagu belum ditambahkan';
  artistEl.textContent = 'taruh di ' + CONFIG.song.src;
  hint.classList.add('hide');
  stopGestureListen();
});

playBtn.addEventListener('click', () => {
  if (audio.paused) { userPaused = false; audio.play().catch(() => {}); }
  else              { userPaused = true;  audio.pause(); }
});

// Browser memblokir autoplay, jadi lagu dimulai pada sentuhan/klik pertama.
const gestureEvents = ['click', 'touchend', 'keydown'];
function onGesture(e) {
  if (player.contains(e.target)) { stopGestureListen(); return; }
  if (broken || userPaused)      { stopGestureListen(); return; }
  audio.play().then(stopGestureListen).catch(() => {});
}
function stopGestureListen() {
  gestureEvents.forEach(ev => document.removeEventListener(ev, onGesture, true));
}
gestureEvents.forEach(ev => document.addEventListener(ev, onGesture, true));
audio.play().catch(() => {});   // coba langsung (berhasil di sebagian browser)

/* =========================================================
   Navigasi halaman
   ========================================================= */
const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
document.getElementById('jumpDown').addEventListener('click', () =>
  document.getElementById('pageTwo').scrollIntoView({ behavior: 'smooth' }));
document.getElementById('jumpUp').addEventListener('click', toTop);
document.getElementById('jumpUp2').addEventListener('click', toTop);

/* =========================================================
   Galeri polaroid (32 slot)
   ========================================================= */
const EXTS = ['jpg', 'jpeg', 'png', 'webp'];
const rotations = [-5, 3, -2, 5, -4, 2, 4, -3];
const grid = document.getElementById('polaroidGrid');
const pad = n => String(n).padStart(2, '0');

for (let n = 1; n <= CONFIG.photoCount; n++) {
  const base    = CONFIG.photoFolder + pad(n);
  const caption = CONFIG.captions[n] || ('kenangan #' + pad(n));

  const card = document.createElement('figure');
  card.className = 'polaroid';
  card.style.margin = '0';
  card.style.setProperty('--rot', rotations[(n - 1) % rotations.length] + 'deg');
  card.innerHTML = `
    <div class="tape"></div>
    <div class="frame">
      <div class="ph">
        <svg viewBox="0 0 32 30"><path d="M16 28S2 18 2 9a7 7 0 0113-3 7 7 0 0113 3c0 9-14 19-14 19z" fill="currentColor" opacity=".55"/></svg>
        <span>FOTO ${pad(n)}</span>
        <small>${base}.jpg</small>
      </div>
      <img alt="${caption}" loading="lazy" decoding="async" />
    </div>
    <figcaption class="caption">${caption}</figcaption>`;
  grid.appendChild(card);

  // coba beberapa ekstensi berurutan; jika semua gagal, tampil placeholder
  const img = card.querySelector('img');
  let k = 0;
  img.addEventListener('load', () => img.classList.add('loaded'));
  img.addEventListener('error', () => {
    k++;
    if (k < EXTS.length) img.src = `${base}.${EXTS[k]}`;
  });
  img.src = `${base}.${EXTS[0]}`;
}

// animasi muncul saat di-scroll
const cards = document.querySelectorAll('.polaroid');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { threshold: 0.12 });
  cards.forEach(c => io.observe(c));
} else {
  cards.forEach(c => c.classList.add('in'));
}

/* =========================================================
   Halaman ucapan (layar terpisah, bukan bagian dari scroll)
   ========================================================= */
const openCard  = document.getElementById('openCard');
const pageOne   = document.getElementById('pageOne');
const pageTwo3  = document.getElementById('pageTwo');
const pageThree = document.getElementById('pageThree');
const fadeEl    = document.getElementById('fade');
const reveal    = pageThree.querySelectorAll('.rv, .letter-body > *');

let letterOpen = false;   // sedang di halaman ucapan?
let pushed     = false;   // sudah menambah riwayat browser?
let returnY    = 0;       // posisi scroll sebelum ucapan dibuka
let pendingTarget = null;

pageThree.classList.add('armed');

function withFade(fn) {
  fadeEl.classList.add('on');
  setTimeout(() => {
    fn();
    setTimeout(() => fadeEl.classList.remove('on'), 150);
  }, 460);
}

// ucapan muncul satu per satu (diulang setiap dibuka)
let ioLetter = null;
function playReveal() {
  reveal.forEach(el => el.classList.remove('show'));
  if (ioLetter) ioLetter.disconnect();
  if (!('IntersectionObserver' in window)) { reveal.forEach(el => el.classList.add('show')); return; }
  ioLetter = new IntersectionObserver((entries) => {
    let delay = 0;
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      setTimeout(() => el.classList.add('show'), delay);
      delay += 350;
      ioLetter.unobserve(el);
    });
  }, { root: pageThree, threshold: 0.2 });
  reveal.forEach(el => ioLetter.observe(el));
}

function showLetter() {
  returnY = window.scrollY;
  letterOpen = true;
  document.documentElement.classList.add('lock');
  pageThree.scrollTop = 0;
  pageThree.classList.add('open');
  pageThree.removeAttribute('aria-hidden');
  playReveal();
}
function hideLetter(target) {
  letterOpen = false;
  pageThree.classList.remove('open');
  pageThree.setAttribute('aria-hidden', 'true');
  document.documentElement.classList.remove('lock');
  const y = target ? target.getBoundingClientRect().top + window.scrollY : returnY;
  window.scrollTo({ top: y, behavior: 'instant' });
}

function openLetter() {
  if (letterOpen) return;
  openCard.classList.add('opening');
  withFade(() => { showLetter(); openCard.classList.remove('opening'); });
  try { history.pushState({ letter: true }, '', '#ucapan'); pushed = true; } catch (e) { pushed = false; }
}
function runClose() {
  const t = pendingTarget; pendingTarget = null;
  withFade(() => hideLetter(t));
}
function closeLetter(target) {
  if (!letterOpen) return;
  pendingTarget = target || null;
  if (pushed) { pushed = false; history.back(); }   // popstate -> runClose()
  else        { runClose(); }
}

// tombol "back" browser / HP ikut menutup halaman ucapan
window.addEventListener('popstate', () => {
  if (letterOpen && location.hash !== '#ucapan') { pushed = false; runClose(); }
  else if (!letterOpen && location.hash === '#ucapan') { pushed = true; withFade(showLetter); }
});

openCard.addEventListener('click', openLetter);
openCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLetter(); }
});
document.getElementById('toLetter').addEventListener('click', openLetter);

document.getElementById('jumpUp3').addEventListener('click',  () => closeLetter());          // balik ke posisi semula
document.getElementById('toCard').addEventListener('click',    () => closeLetter(pageOne));
document.getElementById('toGallery').addEventListener('click', () => closeLetter(pageTwo3));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLetter(); });

// kalau link dibuka langsung dengan #ucapan, tampilkan halaman ucapan
if (location.hash === '#ucapan') showLetter();