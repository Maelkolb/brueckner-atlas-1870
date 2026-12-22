import { style, RESTORE, THEMED } from './style.js';
import { state, L, h, pick, rich, kindOf } from './ui.js';
import { PLATES, GROUPS } from './plates.js';
import { contents, about } from './contents.js';
import { placeSheet } from './sheet.js';
import { searchIndex, matches } from './search.js';

const $ = id => document.getElementById(id);
const LAND = [[11.4638, 50.3739], [12.2102, 50.9766]];
const PLACE_LAYERS = ['town', 'market', 'village', 'lost', 'dot'];
const small = matchMedia('(max-width: 760px)'), narrow = matchMedia('(max-width: 1000px)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const dark = matchMedia('(prefers-color-scheme: dark)');

const hash = () => new URLSearchParams(location.hash.slice(1));
const view = { plate: 'contents', place: null, sel: null };
let map, cleanup = null, tips = {}, clicks = {}, hovers = {}, writing = 0;

function padding() {
  if (small.matches) return { left: 12, right: 48, top: 22, bottom: Math.min($('panel').offsetHeight, innerHeight * .6) + 14 };
  return { left: $('panel').offsetWidth + 34, right: 64, top: 30, bottom: 34 };
}

function writeHash() {
  if (!map) return;
  clearTimeout(writing);
  writing = setTimeout(() => {
    const c = map.getCenter(), q = [];
    if (view.plate !== 'contents') q.push(`p=${view.plate}`);
    if (view.sel) q.push(`s=${encodeURIComponent(view.sel)}`);
    if (view.place) q.push(`o=${view.place}`);
    q.push(`m=${map.getZoom().toFixed(2)}/${c.lat.toFixed(4)}/${c.lng.toFixed(4)}`, `l=${state.lang}`);
    if (map.getPitch() > 1) q.push(`t=${Math.round(map.getPitch())}/${Math.round(map.getBearing())}`);
    history.replaceState(null, '', '#' + q.join('&'));
  }, 120);
}

const A = {
  get sel() { return view.sel; },
  get map() { return map; },
  show: (...ids) => {
    ids.flat().forEach(id => map.setLayoutProperty(id, 'visibility', 'visible'));
    if (ids.includes('pin') || ids.includes('theme')) for (const id of ['village', 'market', 'town', 'lost']) map.setLayoutProperty(id, 'text-radial-offset', .85);
  },
  hide: (...ids) => ids.flat().forEach(id => map.setLayoutProperty(id, 'visibility', 'none')),
  paint: (id, props) => Object.entries(props).forEach(([k, v]) => map.setPaintProperty(id, k, v)),
  layout: (id, props) => Object.entries(props).forEach(([k, v]) => map.setLayoutProperty(id, k, v)),
  filter: (id, f) => map.setFilter(id, f),
  clear: (near, far) => ['village', 'market', 'town'].forEach(id => map.setLayoutProperty(id, 'text-radial-offset', ['interpolate', ['exponential', 1.6], ['zoom'], 8, ['+', .4, ['/', near, 12.5]], 13, ['+', .4, ['/', far, 15]]])),
  calmBase: () => ['base', 'fine'].forEach(id => { map.setPaintProperty(id, 'raster-saturation', -.42); map.setPaintProperty(id, 'raster-opacity', .72); }),
  pins: rows => map.getSource('pins').setData({ type: 'FeatureCollection', features: rows.map(r => ({ type: 'Feature', properties: { ...r, c: undefined }, geometry: { type: 'Point', coordinates: r.c } })) }),
  tip: (layer, fn) => { tips[layer] = fn; },
  click: (layer, fn) => { clicks[layer] = fn; },
  hover: (layer, fn) => { hovers[layer] = fn; },
  select: s => { view.sel = s || null; writeHash(); },
  fly: (c, zoom = 12) => map.flyTo({ center: c, zoom: Math.max(map.getZoom(), zoom), padding: padding(), duration: calm.matches ? 0 : 900, essential: true }),
  frame: (points, maxZoom = 12) => {
    if (points.length === 1) return A.fly(points[0], maxZoom);
    const b = points.reduce((a, p) => a.extend(p), new maplibregl.LngLatBounds(points[0], points[0]));
    map.fitBounds(b, { padding: padding(), maxZoom, duration: calm.matches ? 0 : 900 });
  },
  locate: (points, zoom) => { if (view.arriving) A.frame(points, zoom); },
  whole: (now = false) => map.fitBounds(LAND, { padding: padding(), pitch: 0, bearing: 0, duration: now || calm.matches ? 0 : 900 }),
  openPlace, openPlate, calm,
};

function resetMap() {
  for (const id of [...THEMED, 'dot', 'village', 'market', 'town', 'peak', 'house', 'base', 'fine', 'brook', 'state', 'abroad', 'stream', 'pond', 'pond-edge']) {
    const was = RESTORE[id];
    map.setLayoutProperty(id, 'visibility', THEMED.includes(id) ? 'none' : 'visible');
    for (const [k, v] of Object.entries(was.layout)) if (k !== 'visibility' && JSON.stringify(map.getLayoutProperty(id, k)) !== JSON.stringify(v)) map.setLayoutProperty(id, k, v);
    for (const [k, v] of Object.entries(was.paint)) if (JSON.stringify(map.getPaintProperty(id, k)) !== JSON.stringify(v)) map.setPaintProperty(id, k, v);
    if (JSON.stringify(map.getFilter(id) ?? null) !== JSON.stringify(was.filter)) map.setFilter(id, was.filter);
  }
  tips = {}; clicks = {}; hovers = {};
  light();
}

function light() {
  const theme = document.documentElement.dataset.theme, night = theme === 'dark' || (theme !== 'light' && dark.matches);
  map.setLayoutProperty('veil', 'visibility', night ? 'visible' : 'none');
  for (const id of ['base', 'fine']) map.setPaintProperty(id, 'raster-brightness-max', night ? .93 : 1);
  for (const id of ['state', 'abroad']) { map.setPaintProperty(id, 'text-color', night ? '#93A3B2' : '#5F6C7A'); map.setPaintProperty(id, 'text-halo-color', night ? 'rgba(18,26,36,.8)' : 'rgba(246,247,245,.92)'); }
  map.setPaintProperty('brook', 'text-color', night ? '#8FC1DA' : '#2F6380'); map.setPaintProperty('brook', 'text-halo-color', night ? 'rgba(18,34,46,.72)' : 'rgba(246,247,245,.92)');
  map.setPaintProperty('rail-new', 'line-color', night ? '#8595A5' : '#1F2A3A');
  map.setPaintProperty('stream', 'line-color', night ? '#4F8FB2' : '#3F7391');
}

function turnBar() {
  const list = PLATES, i = list.findIndex(p => p.id === view.plate), nav = $('turn'), start = { id: 'contents', title: ['Inhalt', 'Contents'] };
  if (view.place || i < 0) { nav.replaceChildren(); nav.hidden = true; return; }
  const side = (p, cls, word) => p ? h('button', { type: 'button', class: cls, onclick: () => openPlate(p.id) }, h('small', null, word), pick(p.title)) : h('span');
  nav.hidden = false;
  nav.setAttribute('aria-label', L('Karten blättern', 'Browse maps'));
  nav.replaceChildren(side(list[i - 1] || start, 'prev', L('Zurück', 'Back')), side(list[i + 1] || start, 'next', L('Weiter', 'Next')));
}

function draw({ keepScroll = false } = {}) {
  if (cleanup) { cleanup(); cleanup = null; }
  const body = $('body');
  document.documentElement.lang = state.lang;
  if (!keepScroll) body.scrollTop = 0;
  resetMap();
  const plate = PLATES.find(p => p.id === view.plate);
  let heading;
  if (view.plate === 'contents') { body.replaceChildren(...contents(A)); heading = null; }
  else if (view.plate === 'about') { body.replaceChildren(...about(A)); heading = L('Über den Atlas', 'About the atlas'); }
  else {
    heading = pick(plate.title);
    const art = h('div', { class: 'plate' });
    body.replaceChildren(h('h1', null, heading), h('p', { class: 'lead', html: rich(pick(plate.text)) }), art);
    cleanup = plate.render(art, A) || null;
    if (view.arriving) requestAnimationFrame(() => art.querySelector('.items .is-picked, .said-row')?.scrollIntoView({ block: 'center' }));
    view.arriving = false;
  }
  if (view.place) { showPlace(); heading = state.byId.get(view.place).n; }
  document.title = (heading ? heading + ' – ' : '') + L('Reuß jüngere Linie 1870', 'Reuss Younger Line 1870');
  turnBar();
  chrome();
  writeHash();
}

function openPlate(id, sel = null) {
  view.plate = id; view.sel = sel; view.place = null; view.arriving = !!sel;
  chosen(); draw();
  $('body').focus({ preventScroll: true });
}

function chosen() { if (map) for (const id of ['chosen', 'lot']) map.setFilter(id, ['==', ['get', 'id'], view.place || '-']); }

async function showPlace() {
  const p = state.byId.get(view.place), body = $('body'), id = view.place;
  chosen();
  if (!state.sheets) state.sheets = await fetch('data/sheets.json').then(r => r.json());
  if (view.place !== id) return;
  const plate = PLATES.find(q => q.id === view.plate);
  const back = h('button', { type: 'button', class: 'back', onclick: closePlace }, plate ? L(`Zurück zu „${pick(plate.title)}“`, `Back to “${pick(plate.title)}”`) : L('Zurück zum Inhalt', 'Back to contents'));
  for (const kid of [...body.children]) if (!kid.classList.contains('sheet')) kid.hidden = true; else kid.remove();
  body.append(h('article', { class: 'sheet' }, back, placeSheet(p, state.sheets[id], A)));
  body.scrollTop = 0;
}

let plateScroll = 0;
function openPlace(id, { fly = false } = {}) {
  if (!state.byId.has(id)) return;
  if (!view.place) plateScroll = $('body').scrollTop;
  view.place = id;
  showPlace(); turnBar(); writeHash();
  if (small.matches && $('panel').classList.contains('is-low')) sheetSize('mid');
  const p = state.byId.get(id);
  document.title = `${p.n} – ${L('Reuß jüngere Linie 1870', 'Reuss Younger Line 1870')}`;
  if (fly) A.fly(p.c, 12.4);
}
function closePlace() {
  view.place = null; chosen();
  const body = $('body');
  for (const kid of [...body.children]) if (kid.classList.contains('sheet')) kid.remove(); else kid.hidden = false;
  body.scrollTop = plateScroll; turnBar(); writeHash();
  document.title = $('body').querySelector('h1')?.textContent + ' – ' + L('Reuß jüngere Linie 1870', 'Reuss Younger Line 1870');
  body.focus({ preventScroll: true });
}

function chrome() {
  $('home').setAttribute('aria-label', L('Reuß j. L. 1870, zum Inhalt', 'Reuss 1870, to the contents'));
  $('home').textContent = L('Reuß j. L. 1870', 'Reuss 1870');
  $('lang').textContent = L('English', 'Deutsch');
  $('lang').lang = L('en', 'de');
  $('find').setAttribute('aria-label', L('Suchen', 'Search'));
  $('q').placeholder = L('Ort, Pflanze, Tier, Karte', 'Place, plant, animal, map');
  $('q').setAttribute('aria-label', L('Suchen', 'Search')); $('hits').setAttribute('aria-label', L('Treffer', 'Results'));
  $('skip').textContent = L('Zum Text', 'Skip to text');
  $('credit').textContent = narrow.matches ? L('Kartenquellen', 'Map sources') : L('Karten: GDI-Th, SLUB Dresden, Mapterhorn, OpenStreetMap', 'Maps: GDI-Th, SLUB Dresden, Mapterhorn, OpenStreetMap');
  $('grip').setAttribute('aria-label', L('Textblatt vergrößern oder verkleinern', 'Resize the text sheet'));
  for (const [id, de, en] of [['zin', 'Vergrößern', 'Zoom in'], ['zout', 'Verkleinern', 'Zoom out'], ['whole', 'Ganzes Land', 'Whole country'], ['tilt', 'Relief schräg ansehen', 'View relief at an angle']]) { $(id).setAttribute('aria-label', L(de, en)); $(id).title = L(de, en); }
  map.setLayoutProperty('state', 'text-field', state.lang === 'de' ? ['get', 'n'] : ['get', 'e']);
  map.getCanvas().setAttribute('aria-label', L('Karte des Fürstentums Reuß jüngere Linie 1870', 'Map of the Principality of Reuss Younger Line in 1870'));
}

function pointer() {
  const tip = $('tip');
  let hot = null;
  const hit = e => {
    const near = [[e.point.x - 4, e.point.y - 4], [e.point.x + 4, e.point.y + 4]];
    for (const id of ['pin', 'theme', ...PLACE_LAYERS, ...Object.keys({ ...tips, ...clicks })]) {
      if (map.getLayoutProperty(id, 'visibility') === 'none') continue;
      const f = map.queryRenderedFeatures(['rock', 'lots', 'district', 'wood', 'meadow', 'field'].includes(id) ? e.point : near, { layers: [id] });
      if (f.length) return { id, f: f[0] };
    }
    return null;
  };
  const put = (e, text) => {
    tip.innerHTML = text; tip.classList.add('is-on');
    const w = tip.offsetWidth, x = Math.min(e.originalEvent.clientX + 14, innerWidth - w - 10), y = e.originalEvent.clientY + 18;
    tip.style.transform = `translate(${x}px,${Math.min(y, innerHeight - tip.offsetHeight - 10)}px)`;
  };
  const place = f => { const p = state.byId.get(f.properties.id); return `<b>${p.n}</b> ${kindOf(p)}`; };
  map.on('mousemove', e => {
    if (e.originalEvent.pointerType === 'touch') return;
    const got = hit(e), layer = got?.id;
    const text = got && (tips[layer] ? tips[layer](got.f.properties, got.f) : PLACE_LAYERS.includes(layer) || layer === 'theme' ? place(got.f) : null);
    if (text) put(e, text); else tip.classList.remove('is-on');
    map.getCanvas().style.cursor = got && (clicks[layer] || PLACE_LAYERS.includes(layer) || layer === 'theme') ? 'pointer' : '';
    const key = got ? layer + got.f.properties.id : null;
    if (key !== hot) { if (hot) for (const fn of Object.values(hovers)) fn(null); hot = key; if (got && hovers[layer]) hovers[layer](got.f.properties); }
  });
  map.on('mouseout', () => tip.classList.remove('is-on'));
  map.on('click', e => {
    const got = hit(e);
    if (!got) return;
    if (clicks[got.id]) clicks[got.id](got.f.properties, got.f);
    else if (PLACE_LAYERS.includes(got.id) || got.id === 'theme') openPlace(got.f.properties.id);
  });
}

function scaleBar() {
  const bar = $('scale'), c = map.getCenter(), m = 40075016.7 * Math.cos(c.lat * Math.PI / 180) / 2 ** map.getZoom() / 512;
  const steps = [[.5, L('½ Stunde', '½ Stunde')], [1, L('1 Stunde', '1 Stunde')], [2, L('2 Stunden', '2 Stunden')], [4, L('4 Stunden', '4 Stunden')]].map(([n, t]) => [n * 4220, t]);
  const [d, t] = steps.filter(q => q[0] / m < 190).pop() || [500, '500 m'];
  bar.firstElementChild.style.width = `${d / m}px`;
  bar.lastElementChild.textContent = t;
  bar.hidden = map.getPitch() > 5;
}

function sheetSize(to) {
  const panel = $('panel');
  panel.classList.toggle('is-low', to === 'low'); panel.classList.toggle('is-high', to === 'high');
  $('grip').setAttribute('aria-expanded', String(to === 'high'));
}
function grip() {
  const g = $('grip'), panel = $('panel');
  let y0 = null, h0 = 0, moved = false;
  g.addEventListener('pointerdown', e => { y0 = e.clientY; h0 = panel.offsetHeight; moved = false; g.setPointerCapture(e.pointerId); panel.style.transition = 'none'; });
  g.addEventListener('pointermove', e => { if (y0 == null) return; if (Math.abs(e.clientY - y0) > 6) moved = true; if (moved) panel.style.height = `${Math.max(96, Math.min(innerHeight * .92, h0 + y0 - e.clientY))}px`; });
  g.addEventListener('pointerup', () => {
    const now = panel.offsetHeight / innerHeight; y0 = null; panel.style.transition = ''; panel.style.height = '';
    if (moved) sheetSize(now < .3 ? 'low' : now > .68 ? 'high' : 'mid');
  });
  g.addEventListener('click', () => { if (!moved) sheetSize(panel.classList.contains('is-high') ? 'mid' : panel.classList.contains('is-low') ? 'mid' : 'high'); });
}

function search() {
  const box = $('search'), q = $('q'), hits = $('hits');
  let found = [], at = -1;
  const toggle = on => { box.hidden = !on; $('find').setAttribute('aria-expanded', String(on)); if (on) { q.focus(); if (small.matches) sheetSize('high'); } else { q.value = ''; hits.replaceChildren(); } };
  const go = i => { const it = found[i]; if (!it) return; toggle(false); it.go(A); if (small.matches) sheetSize('mid'); };
  const paint = () => { [...hits.children].forEach((li, i) => { li.setAttribute('aria-selected', String(i === at)); if (i === at) li.scrollIntoView({ block: 'nearest' }); }); q.setAttribute('aria-activedescendant', at >= 0 ? `hit${at}` : ''); };
  $('find').addEventListener('click', () => toggle(box.hidden));
  q.addEventListener('input', () => {
    found = matches(searchIndex(), q.value).slice(0, 14); at = found.length ? 0 : -1;
    q.setAttribute('aria-expanded', String(!!q.value));
    hits.replaceChildren(...(found.length ? found.map((it, i) => h('li', { role: 'option', id: `hit${i}`, onpointerdown: e => { e.preventDefault(); go(i); } }, h('span', null, it.label), h('small', null, it.sub))) : q.value ? [h('li', { class: 'none' }, L('Kein Treffer. Brückners Schreibweise probieren, etwa „Seeligenstädt“.', 'No match. Try Brückner’s spelling, for example “Seeligenstädt”.'))] : []));
    paint();
  });
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { at = Math.min(at + 1, found.length - 1); paint(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { at = Math.max(at - 1, 0); paint(); e.preventDefault(); }
    else if (e.key === 'Enter') go(at);
    else if (e.key === 'Escape') { toggle(false); $('find').focus(); }
  });
  addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); toggle(true); } });
}

function summitIcon() {
  const c = document.createElement('canvas'); c.width = c.height = 24;
  const x = c.getContext('2d'); x.fillStyle = '#5A3A22'; x.beginPath(); x.moveTo(12, 3); x.lineTo(22, 21); x.lineTo(2, 21); x.closePath(); x.fill();
  map.addImage('summit', x.getImageData(0, 0, 24, 24));
}

async function start() {
  const q = hash();
  state.lang = q.get('l') || ((navigator.language || 'de').startsWith('de') ? 'de' : 'en');
  view.plate = PLATES.some(p => p.id === q.get('p')) || q.get('p') === 'about' ? q.get('p') : 'contents';
  view.place = q.get('o'); view.sel = q.get('s');
  const [data, places] = await Promise.all(['themes', 'places'].map(f => fetch(`data/${f}.json`).then(r => r.json())));
  state.data = data;
  state.places = places.features.map(f => ({ ...f.properties, c: f.geometry.coordinates }));
  state.byId = new Map(state.places.map(p => [p.id, p]));
  if (view.place && !state.byId.has(view.place)) view.place = null;
  const m = q.get('m')?.split('/').map(Number), t = q.get('t')?.split('/').map(Number);
  map = new maplibregl.Map({ container: 'map', style, center: m ? [m[2], m[1]] : [11.83, 50.67], zoom: m ? m[0] : 9, minZoom: 7.6, maxZoom: 14.8, maxPitch: 68, pitch: t?.[0] || 0, bearing: t?.[1] || 0, attributionControl: false, fadeDuration: 150, maxBounds: [[9.4, 49.0], [14.2, 52.3]], dragRotate: true, canvasContextAttributes: { antialias: true, preserveDrawingBuffer: q.has('shot') } });
  view.arriving = !m && !!view.sel;
  if (!m) view.place ? map.jumpTo({ center: state.byId.get(view.place).c, zoom: 11.8, padding: padding() }) : A.whole(true);
  map.touchZoomRotate.enableRotation(); map.keyboard.enable();
  await new Promise(r => map.once('style.load', r));
  summitIcon();
  map.addSource('dem', { type: 'raster-dem', tiles: [decodeURI(new URL('tiles/dem/{z}/{x}/{y}.webp', document.baseURI).href)], tileSize: 512, minzoom: 8, maxzoom: 11, encoding: 'terrarium', bounds: style.sources.base.bounds });
  const relief = on => { map.setTerrain(on ? { source: 'dem', exaggeration: 2 } : null); $('tilt').setAttribute('aria-pressed', String(on)); };
  if (t?.[0] > 5) relief(true);
  $('zin').onclick = () => map.zoomIn(); $('zout').onclick = () => map.zoomOut(); $('whole').onclick = () => { relief(false); A.whole(); };
  $('tilt').onclick = () => { const on = $('tilt').getAttribute('aria-pressed') !== 'true'; if (on) relief(true); map.easeTo({ pitch: on ? 58 : 0, bearing: on ? -18 : 0, duration: calm.matches ? 0 : 1100 }); if (!on) map.once('moveend', () => relief(false)); };
  $('credit').onclick = e => { e.preventDefault(); openPlate('about'); };
  $('home').onclick = () => openPlate('contents');
  $('lang').onclick = () => { state.lang = L('en', 'de'); draw({ keepScroll: true }); scaleBar(); };
  dark.addEventListener('change', light);
  map.on('move', scaleBar); map.on('moveend', writeHash);
  addEventListener('hashchange', () => location.reload());
  pointer(); grip(); search(); draw(); scaleBar();
  document.body.classList.add('is-ready');
  window.atlas = { A, map, view };
}
start();
