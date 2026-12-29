// Paste the real booking page address here. Every "Check dates" button will use it.
const BOOKING_URL = '';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

if (BOOKING_URL) {
  $$('[data-book]').forEach(a => { a.href = BOOKING_URL; });
  const live = $('[data-book-live]');
  live.href = BOOKING_URL;
  live.hidden = false;
  $('[data-needed]').hidden = true;
}

// Menu on small screens
const top_ = $('.top');
const menuButton = $('.menu-button');
const setMenu = open => {
  top_.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', open);
  menuButton.textContent = open ? 'Close' : 'Menu';
};
menuButton.addEventListener('click', () => setMenu(!top_.classList.contains('is-open')));
$('#menu').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.top')) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && top_.classList.contains('is-open')) { setMenu(false); menuButton.focus(); }
});

// Floor tabs
const picker = $('.floors');
const tabList = $('.tabs');
const tabs = $$('[role=tab]');
const placeLine = () => {
  const tab = tabs.find(t => t.getAttribute('aria-selected') === 'true');
  tabList.style.setProperty('--line-x', `${tab.offsetLeft}px`);
  tabList.style.setProperty('--line-w', tab.offsetWidth / 100);
};
// Makes a change without animation: for keyboard use, first paint and resizing
const instantly = change => {
  picker.classList.add('is-instant');
  change();
  picker.offsetWidth;
  requestAnimationFrame(() => requestAnimationFrame(() => picker.classList.remove('is-instant')));
};
const pickFloor = tab => {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  placeLine();
};
new ResizeObserver(() => instantly(placeLine)).observe(tabList);
document.fonts.ready.then(() => instantly(placeLine));
instantly(placeLine);
tabList.classList.add('has-line');
tabs.forEach((tab, i) => {
  tab.addEventListener('click', e => (e.detail ? pickFloor(tab) : instantly(() => pickFloor(tab))));
  tab.addEventListener('keydown', e => {
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const target = tabs[(next + tabs.length) % tabs.length];
    instantly(() => pickFloor(target));
    target.focus();
  });
});

// Rooms on a floor: the buttons and the plan markers show the same photo
$$('.floor').forEach(floor => {
  floor.addEventListener('click', e => {
    const hit = e.target.closest('button[data-room], .pin');
    if (!hit) return;
    const room = hit.dataset.room;
    const show = () => {
      $$('button[data-room]', floor).forEach(b => b.setAttribute('aria-pressed', b.dataset.room === room));
      $$('.pin, figure', floor).forEach(el => el.classList.toggle('is-on', el.dataset.room === room));
    };
    e.detail ? show() : instantly(show);
  });
});

// Guest slider: one way to share out the real beds, king suites first
const crew = $('#crew');
const roomRows = $$('.beds tbody tr').map(row => $$('.bed i', row));
const fillBeds = () => {
  const guests = +crew.value;
  let left = guests;
  roomRows.forEach(spots => {
    const here = Math.min(left, spots.length);
    left -= here;
    spots.forEach((s, i) => s.classList.toggle('is-on', i < here));
  });
  const bunks = guests - 6;
  $('output[for=crew]').textContent = guests;
  crew.style.setProperty('--fill', `${(guests - 1) / 11 * 100}%`);
  $('#crew-note').textContent =
    guests === 12 ? 'Pairs in the three king suites, six in the bunk room.'
    : bunks > 0 ? `Pairs in the three king suites, ${bunks} in the bunk room.`
    : guests > 4 ? 'The three king suites are enough. The bunk room stays free.'
    : guests > 2 ? 'Two king suites are enough, with two bedrooms to spare.'
    : 'One king suite is enough. Take your pick of three.';
};
crew.addEventListener('input', fillBeds);
fillBeds();

// Photo viewer
const viewer = $('.viewer');
const photos = $$('.strip img');
let current = 0;
const largeWidth = innerWidth * devicePixelRatio > 1200 ? 1440 : 1200;
const large = i => photos[(i + photos.length) % photos.length].src.replace(/im_w=\d+/, `im_w=${largeWidth}`);
const load = src => { const img = new Image(); img.src = src; return img.decode().then(() => true, () => false); };
// Shows the small photo already on the page at once, then swaps in the large one when it is ready
const showPhoto = i => {
  current = (i + photos.length) % photos.length;
  const from = photos[current];
  const img = $('img', viewer);
  const shown = current;
  const src = large(current);
  const ready = from.complete && from.currentSrc;
  if (ready) img.src = from.currentSrc;
  viewer.classList.toggle('is-loading', !ready);
  load(src).then(ok => {
    if (shown !== current) return;
    if (ok || !ready) img.src = src;
    viewer.classList.remove('is-loading');
    if (viewer.open) load(large(current + 1));
  });
  img.alt = from.alt;
  $('p', viewer).textContent = `${from.alt} (${current + 1} of ${photos.length})`;
};
document.addEventListener('click', e => {
  const open = e.target.closest('[data-photo]');
  if (open) { showPhoto(+open.dataset.photo); viewer.showModal(); }
});
viewer.addEventListener('click', e => {
  const step = e.target.closest('[data-step]');
  if (step) showPhoto(current + +step.dataset.step);
  if (e.target === viewer || e.target.closest('[data-close]')) viewer.close();
});
viewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') showPhoto(current + 1);
  if (e.key === 'ArrowLeft') showPhoto(current - 1);
});

// Phone booking bar: shown between the opening and the booking section
const bar = $('.phone-bar');
const covered = new Set();
const watch = new IntersectionObserver(entries => {
  entries.forEach(e => covered[e.isIntersecting ? 'add' : 'delete'](e.target));
  bar.classList.toggle('is-on', covered.size === 0);
}, { rootMargin: '-140px 0px 0px' });
[$('.opening'), $('.book'), $('.foot')].forEach(el => watch.observe(el));
