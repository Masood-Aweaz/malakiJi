import { supabase as db } from './supabase-client.js';

const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const sampleMemories = {
  January: [
    ['01.04.26','Our first little adventure','New year, same favorite person. The best plans are the ones that end with us laughing.','✦','a day out'],
    ['01.17.26','A slow Sunday','Coffee, cozy socks, and nowhere else we needed to be. My kind of perfect.','☕','slow morning'],
    ['01.28.26','Just because','A tiny moment that turned into one I want to remember forever.','♡','little things']
  ],
  February: [
    ['02.08.26','Our favorite corner','Some places feel like home because I’m there with you.','♡','date day'],
    ['02.14.26','Love, in the little things','You make every ordinary day feel like it has a little extra sparkle.','✿','valentine day'],
    ['02.22.26','One more for the album','A happy heart and my favorite hand to hold.','✦','together']
  ],
  March: [
    ['03.03.26','The long way home','We took the scenic route and somehow found our way into a perfect day.','☼','our walk'],
    ['03.15.26','A table for two','Good food, better company, and stories that went on all evening.','♡','dinner date'],
    ['03.27.26','Little signs of spring','Everything felt a bit brighter with you beside me.','✿','springtime']
  ]
};
const placeholderMemories = [
  { title:'A little note', caption:'This month is waiting for its favorite photos, places, and little stories.', tag:'your memory', symbol:'♡' },
  { title:'Save this moment', caption:'The best memories don’t have to be big. A laugh, a look, a day spent together — they all belong here.', tag:'together', symbol:'✦' },
  { title:'To be continued', caption:'There’s always something lovely worth keeping. This little space is ready when you are.', tag:'little joys', symbol:'✿' }
];
const player = document.getElementById('song-player');
player.loop = true;
const stage = document.getElementById('song-stage');
const monthRoot = document.getElementById('months');
let currentEntries = [];
let currentIndex = 0;
let returnFocus = null;
let slideDirection = 1;
let memoriesByMonth = {};
let currentMonth = '';
let decemberView = 'memory';
const decemberLetter = 'Your letter will appear here when you share it.';

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function publicUrl(path) {
  if (!path) return '';
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  return db ? db.storage.from('memory-assets').getPublicUrl(path).data.publicUrl : path;
}

function setSong(title, artist, path) {
  document.getElementById('song-title').textContent = title || 'Our song';
  document.getElementById('dock-name').textContent = title || 'Our song';
  document.querySelector('.song-artist').textContent = artist || '';
  if (path) player.src = publicUrl(path);
}

function showMonth(month, selected) {
  document.querySelectorAll('.month').forEach(button => button.setAttribute('aria-pressed','false'));
  selected.setAttribute('aria-pressed','true');
  document.getElementById('memory-title').textContent = month;
  currentMonth = month;
  decemberView = 'memory';
  currentEntries = memoriesByMonth[month] || placeholderMemories;
  currentIndex = 0;
  returnFocus = selected;
  renderSlide();
  document.getElementById('overlay').classList.add('open');
  document.body.classList.add('modal-open');
  document.getElementById('close').focus();
}

function renderSlide() {
  const dots = document.getElementById('dots');
  const previous = document.getElementById('previous');
  const next = document.getElementById('next');
  if (currentMonth === 'December' && decemberView !== 'memory') {
    dots.replaceChildren();
    dots.hidden = true;
    previous.disabled = false;
    previous.setAttribute('aria-label', decemberView === 'letter' ? 'Back to envelope' : 'Back to December memory');
    next.disabled = true;
    next.hidden = decemberView === 'letter';
    if (decemberView === 'envelope') {
      document.getElementById('memory-title').textContent = 'A letter for you';
      const envelope = document.createElement('button');
      envelope.type = 'button';
      envelope.className = 'letter-envelope';
      envelope.setAttribute('aria-label', 'Open your letter');
      envelope.innerHTML = '<span class="envelope-paper" aria-hidden="true"></span><span class="envelope-fold" aria-hidden="true"></span><span class="envelope-flap" aria-hidden="true"></span><span class="envelope-heart" aria-hidden="true">♡</span><span class="envelope-label">A little letter for you</span>';
      envelope.addEventListener('click', () => {
        decemberView = 'letter';
        renderSlide();
      });
      document.getElementById('slide').replaceChildren(envelope);
    } else {
      document.getElementById('memory-title').textContent = 'A letter for you';
      const letter = document.createElement('article');
      letter.className = 'december-letter';
      const heading = document.createElement('h3');
      heading.textContent = 'My love,';
      const body = document.createElement('p');
      body.textContent = decemberLetter;
      letter.append(heading, body);
      document.getElementById('slide').replaceChildren(letter);
    }
    return;
  }
  dots.hidden = false;
  next.hidden = false;
  previous.setAttribute('aria-label', 'Previous memory');
  const item = currentEntries[currentIndex];
  const date = item.memory_date ? new Date(`${item.memory_date}T12:00:00`).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}) : item.date || '';
  const label = item.tag || 'our memory';
  const photo = item.image_path ? `<img class="memory-image" src="${escapeHtml(publicUrl(item.image_path))}" alt="${escapeHtml(label)}">` : `<span class="symbol">${escapeHtml(item.symbol || '♡')}</span>`;
  const slide = document.createElement('article');
  slide.className = 'carousel-slide';
  slide.style.setProperty('--slide-from', `${slideDirection * 14}px`);
  slide.innerHTML = `<div class="photo ${item.image_path ? 'has-image' : 's1'}" role="img" aria-label="${escapeHtml(label)}">${photo}<span class="photo-label">${escapeHtml(label)}</span></div><div class="card-copy"><span class="date">${escapeHtml(date)}</span><span class="heart">♡</span><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.caption)}</p></div>`;
  document.getElementById('slide').replaceChildren(slide);
  dots.innerHTML = currentEntries.map((_, i) => `<button class="carousel-dot ${i === currentIndex ? 'active' : ''}" type="button" aria-label="Show memory ${i + 1}" aria-current="${i === currentIndex ? 'true' : 'false'}"></button>`).join('');
  document.querySelectorAll('.carousel-dot').forEach((dot, i) => dot.addEventListener('click', () => { currentIndex = i; renderSlide(); }));
  previous.disabled = currentEntries.length < 2;
  next.disabled = currentEntries.length < 2 && !(currentMonth === 'December' && currentEntries.length === 1);
}

function moveSlide(direction) {
  if (currentMonth === 'December' && decemberView === 'letter') {
    if (direction < 0) { decemberView = 'envelope'; renderSlide(); }
    return;
  }
  if (currentMonth === 'December' && decemberView === 'envelope') {
    if (direction < 0) {
      decemberView = 'memory';
      document.getElementById('memory-title').textContent = 'December';
      renderSlide();
    }
    return;
  }
  if (direction > 0 && currentMonth === 'December' && currentEntries.length === 1) {
    decemberView = 'envelope';
    renderSlide();
    return;
  }
  currentIndex = (currentIndex + direction + currentEntries.length) % currentEntries.length;
  slideDirection = direction;
  renderSlide();
}

function closeModal() {
  document.getElementById('overlay').classList.remove('open');
  document.body.classList.remove('modal-open');
  returnFocus?.focus();
}

async function startSong() {
  try {
    await player.play();
    document.getElementById('tonearm').classList.add('placed');
    window.setTimeout(() => { stage.classList.add('compact'); document.querySelector('.topbar span').style.opacity = '0'; }, 850);
  } catch {
    const error = document.getElementById('song-error');
    error.textContent = 'The song could not be played. Check the song file in the admin page.';
    error.classList.add('visible');
  }
}

async function loadContent() {
  document.getElementById('dock-name').textContent = document.getElementById('song-title').textContent;
  if (db) {
    const [memoryResult, settingResult] = await Promise.all([
      db.from('memories').select('*').order('sort_order').order('memory_date'),
      db.from('site_settings').select('*').eq('id', true).maybeSingle()
    ]);
    if (!memoryResult.error && memoryResult.data) {
      for (const row of memoryResult.data) (memoriesByMonth[months[row.month - 1]] ||= []).push(row);
    }
    if (!settingResult.error && settingResult.data) {
      const settings = settingResult.data;
      document.querySelector('.intro').textContent = settings.intro;
      setSong(settings.song_title, settings.song_artist, settings.song_path);
    }
  } else {
    for (const [month, entries] of Object.entries(sampleMemories)) {
      memoriesByMonth[month] = entries.map(([date,title,caption,symbol,tag]) => ({date,title,caption,symbol,tag}));
    }
  }

  months.forEach((month, i) => {
    const button = document.createElement('button');
    button.className = 'month';
    button.type = 'button';
    button.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    button.setAttribute('aria-label', `Open ${month} memories`);
    const count = memoriesByMonth[month]?.length;
    button.innerHTML = `<span class="month-name">${month}</span>${count ? `<span class="month-note">${count} ${count === 1 ? 'memory' : 'memories'}</span>` : ''}`;
    button.addEventListener('click', () => showMonth(month, button));
    monthRoot.append(button);
  });
}

document.getElementById('song-title').addEventListener('click', startSong);
document.getElementById('hero-record').addEventListener('click', startSong);
document.getElementById('play-pause').addEventListener('click', async () => { if (player.paused) await startSong(); else player.pause(); });
player.addEventListener('play', () => { document.getElementById('record').classList.add('spinning'); document.getElementById('hero-record').classList.add('spinning'); document.getElementById('play-pause').textContent = 'Ⅱ'; document.getElementById('play-pause').setAttribute('aria-label','Pause song'); });
player.addEventListener('pause', () => { document.getElementById('record').classList.remove('spinning'); document.getElementById('hero-record').classList.remove('spinning'); document.getElementById('play-pause').textContent = '▶'; document.getElementById('play-pause').setAttribute('aria-label','Play song'); });
player.addEventListener('ended', () => { document.getElementById('record').classList.remove('spinning'); document.getElementById('hero-record').classList.remove('spinning'); document.getElementById('play-pause').textContent = '▶'; document.getElementById('play-pause').setAttribute('aria-label','Play song'); });
document.getElementById('previous').addEventListener('click', () => moveSlide(-1));
document.getElementById('next').addEventListener('click', () => moveSlide(1));
document.getElementById('close').addEventListener('click', closeModal);
document.getElementById('overlay').addEventListener('click', event => { if (event.target.id === 'overlay') closeModal(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal(); if (document.body.classList.contains('modal-open') && event.key === 'ArrowLeft') moveSlide(-1); if (document.body.classList.contains('modal-open') && event.key === 'ArrowRight') moveSlide(1); });

loadContent();
