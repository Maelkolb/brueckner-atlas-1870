import { state, L, h, s, num, bars, stack, legend, note, segmented, dayName, monthStart, monthName, ref, own, pageLink, rich } from './ui.js';
import { C, ROCKS } from './style.js';

export const FOOT = .37662;
const GONE = 'rgba(0,0,0,0)';
const frameLoop = fn => { let id = 0; return (...a) => { cancelAnimationFrame(id); id = requestAnimationFrame(() => fn(...a)); }; };

export function land(el, A) {
  A.show('district');
  A.tip('district', p => `<b>${p.name}</b>`);
  const T = state.data, last = lt => T.census.find(c => c.lt === lt && c.y === 1867).n;
  const morgen = { Gera: 86416, Schleiz: 126302, 'Lobenstein-Ebersdorf': 110026 };
  const boxes = { Gera: [[11.89, 50.796], [12.21, 50.977]], Schleiz: [[11.705, 50.454], [12.124, 50.729]], 'Lobenstein-Ebersdorf': [[11.464, 50.374], [11.928, 50.577]] };
  const tint = { Gera: C.madder, Schleiz: C.ochre, 'Lobenstein-Ebersdorf': C.blue };
  const state_ = { 'Reuß ä. L.': ['Reuß ältere Linie', 'Reuss Elder Line'], Sachsen: ['Königreich Sachsen', 'Saxony'], Bayern: ['Königreich Bayern', 'Bavaria'], Preußen: ['Königreich Preußen', 'Prussia'], Schwarzburg: ['Schwarzburg-Rudolstadt', 'Schwarzburg-Rudolstadt'], Meiningen: ['Sachsen-Meiningen', 'Saxe-Meiningen'], Altenburg: ['Sachsen-Altenburg', 'Saxe-Altenburg'], Weimar: ['Sachsen-Weimar', 'Saxe-Weimar'] };
  const lit = r => A.paint('state', { 'text-color': r ? ['case', ['==', ['get', 'n'], state_[r.id][0]], C.madder, 'rgba(123,133,143,.45)'] : '#7B858F' });
  el.append(
    h('table', { class: 'plain' },
      h('thead', null, h('tr', null, h('th', null, L('Landestheil', 'District')), h('th', null, 'Morgen'), h('th', null, L('Einwohner 1867', 'People, 1867')))),
      h('tbody', null, Object.keys(boxes).map(n => h('tr', null, h('th', { scope: 'row' }, h('button', { type: 'button', class: 'text', onclick: () => A.frame(boxes[n]) }, h('i', { class: 'swatch', style: { background: tint[n] } }), n)), h('td', null, num(morgen[n])), h('td', null, num(last(n))))))),
    ...[[false, L('Grenze des Oberlandes, 48 Stunden', 'Border of the Oberland, 48 Stunden')], [true, L('Grenze des Unterlandes, 18 Stunden', 'Border of the Unterland, 18 Stunden')]].flatMap(([u, title]) => [h('h2', null, title), bars(T.borders.filter(b => b.u === u).map(b => ({ id: b.n, name: L(...state_[b.n]), value: b.h, label: num(b.h, b.h % 1 ? 1 : 0), color: 'var(--ink3)' })), { max: 22, onhover: lit })]),
    note(L('Stunde und Morgen', 'Stunde and Morgen'), L('Eine Stunde ist der Weg, den man in einer Stunde geht. Zwischen 166 Orten verglichen, sind es in Brückners Angaben rund 4,2 km Luftlinie. Ein preußischer Morgen misst 0,255 Hektar.', 'A Stunde is an hour’s walk. Compared across 166 places, Brückner’s Stunde comes to about 4.2 km in a straight line. A Prussian Morgen is 0.255 hectares.')));
}

export function heights(el, A) {
  A.show('tint', 'peak');
  A.tip('peak', p => `<b>${p.n}</b> ${num(p.f)} ${L('Fuß', 'feet')}`);
  A.hide('village', 'market');
  const T = state.data, W = 348, H = 340, top = 16, y = f => H - 14 - (f - 400) / 1600 * (H - 14 - top), foot = py => Math.max(420, Math.min(1920, 400 + (H - 14 - py) / (H - 14 - top) * 1600));
  let cut = Number(A.sel) || 1360;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart drag', role: 'img', 'aria-label': L('Höhe von 268 Orten in preußischen Fuß', 'Height of 268 places in Prussian feet') });
  for (const f of [500, 1000, 1500, 2000]) svg.append(s('line', { x1: 34, x2: W, y1: y(f), y2: y(f), class: 'grid' }), s('text', { x: 28, y: y(f) + 4, 'text-anchor': 'end', class: 'tick' }, num(f)));
  const dots = [];
  for (const [u, cx] of [[true, 104], [false, 236]]) {
    const placed = [];
    for (const q of T.spots.filter(r => r.u === u).sort((a, b) => a.f - b.f)) {
      const py = y(q.f); let k = 0, px;
      do { px = cx + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 5.6; k++; } while (placed.some(o => (o[0] - px) ** 2 + (o[1] - py) ** 2 < 31));
      placed.push([px, py]);
      const dot = s('circle', { cx: px, cy: py, r: 2.5 }, s('title', null, `${q.n}, ${num(q.f)} ${L('Fuß', 'feet')}`));
      dots.push([q, dot]); svg.append(dot);
    }
    svg.append(s('text', { x: cx, y: H - 1, 'text-anchor': 'middle', class: 'axis' }, u ? 'Unterland' : 'Oberland'));
  }
  svg.append(s('line', { x1: 292, x2: 300, y1: y(1925), y2: y(1925), class: 'lead' }), s('text', { x: W, y: y(1925) - 5, 'text-anchor': 'end', class: 'mark' }, 'Fichteberg 1925'), s('text', { x: 40, y: y(459) + 4, class: 'mark' }, 'Elster 459'));
  const line = s('g', { class: 'cut', tabindex: 0, role: 'slider', 'aria-valuemin': 420, 'aria-valuemax': 1920, 'aria-label': L('Höhenlinie in Fuß', 'Height line in feet') }, s('rect', { x: 34, width: W - 34, y: -13, height: 26, fill: 'transparent' }), s('line', { x1: 34, x2: W, y1: 0, y2: 0 }), s('rect', { class: 'flag', x: W - 58, y: -11, width: 58, height: 22, rx: 3 }), s('text', { x: W - 29, y: 4.500, 'text-anchor': 'middle' }));
  svg.append(line);
  const said = h('p', { class: 'said', 'aria-live': 'polite' });
  const tint = frameLoop(() => {
    const m = cut * FOOT, warm = ['#EAD9AE', '#D9B27A', '#B97F4C', '#8E5333', '#6B3A28'], stops = [];
    warm.forEach((c, i) => stops.push(m + 1 + i * Math.max((730 - m) / 4, 4), c + 'D9'));
    A.paint('tint', { 'color-relief-color': ['interpolate', ['linear'], ['elevation'], 0, GONE, 100, 'rgba(240,242,239,.5)', Math.max(m - 1, 101), 'rgba(240,242,239,.5)', ...stops] });
  });
  const set = f => {
    cut = Math.round(f / 10) * 10; line.setAttribute('transform', `translate(0 ${y(cut)})`); line.lastElementChild.textContent = num(cut); line.setAttribute('aria-valuenow', cut);
    for (const [q, dot] of dots) dot.setAttribute('class', q.f >= cut ? 'over' : 'under');
    const up = state.places.filter(p => p.ft >= cut), n = up.reduce((a, p) => a + (p.inh || 0), 0), all = state.places.reduce((a, p) => a + (p.inh || 0), 0);
    said.textContent = up.length ? L(`${num(up.length)} Gemeinden mit ${num(n)} Einwohnern liegen höher als ${num(cut)} Fuß, ${num(n / all * 100)} Prozent des Landes.`, `${num(up.length)} parishes with ${num(n)} people lie above ${num(cut)} feet, ${num(n / all * 100)} percent of the population.`) : L(`Keine Gemeinde liegt höher als ${num(cut)} Fuß.`, `No parish lies above ${num(cut)} feet.`);
    tint();
  };
  const at = e => { const b = svg.getBoundingClientRect(); set(foot((e.clientY - b.top) / b.height * H)); };
  svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); at(e); svg.dataset.on = 1; });
  svg.addEventListener('pointermove', e => { if (svg.dataset.on) at(e); });
  svg.addEventListener('pointerup', () => { delete svg.dataset.on; A.select(String(cut)); });
  line.addEventListener('keydown', e => { const d = { ArrowUp: 10, ArrowDown: -10, PageUp: 100, PageDown: -100 }[e.key]; if (d) { e.preventDefault(); set(Math.max(420, Math.min(1920, cut + d))); A.select(String(cut)); } });
  set(cut);
  el.append(svg, said, note(L('Zu den Höhen', 'About the heights'),
    L('Ein preußischer Dezimalfuß misst 0,377 Meter; der Fichteberg kommt damit auf 725 Meter. Das Geländemodell der Karte ist neu vermessen, Talsperren, Autobahnen und Halden sind daraus entfernt.', 'A Prussian decimal foot is 0.377 metres, which puts the Fichteberg at 725 metres. The terrain model is a recent survey with reservoirs, motorways and spoil heaps taken out.'),
    L('Die Gipfel auf der Karte tragen Brückners Zahlen. 31 seiner 264 Höhen ließen sich nach Name und Höhe sicher wiederfinden.', 'The summits on the map carry Brückner’s figures. 31 of his 264 heights could be found again with certainty by name and height.')));
}

const ROCK = {
  grauwacke: ['Grauwacke', 'Greywacke', ['8', '1a']], schiefer: ['Thonschiefer', 'Slate', ['2a', '3b', '4a', '5a', '7a']], buntsandstein: ['Buntsandstein', 'Bunter sandstone', ['11a']], gruenstein: ['Grünstein', 'Greenstone', ['4b', '6a', '2b', '7c', '3c', '6b']],
  alluvium: ['Alluvium', 'Alluvium', ['13c']], zechstein: ['Zechstein', 'Zechstein', ['10a']], kieselschiefer: ['Kieselschiefer', 'Siliceous slate', ['3a']], rotliegend: ['Rothliegendes', 'Rotliegend', ['9']], kalk: ['Kalkstein', 'Limestone', ['7b']], braunkohle: ['Braunkohle und Sande', 'Lignite and sands', ['12c']], gneis: ['Gneis', 'Gneiss', ['1b', '1c', '2d']],
};
const GRADE = [null, ['unfruchtbar', 'barren'], ['gering', 'poor'], ['mittel', 'middling'], ['gut', 'good'], ['sehr gut', 'very good']];
const AREA = { grauwacke: 357.2, schiefer: 179.5, buntsandstein: 163.3, gruenstein: 55.7, alluvium: 27.3, zechstein: 24, kieselschiefer: 11.1, rotliegend: 5.9, kalk: 4.3, braunkohle: 2.6, gneis: 1.6 };

export function rock(el, A) {
  A.show('rock', 'rock-line'); A.calmBase();
  const T = state.data, list = h('div'), words = h('div', { class: 'words', 'aria-live': 'polite' }), sum = Object.values(AREA).reduce((a, b) => a + b);
  const mean = k => { const v = T.soils.filter(q => ROCK[k][2].includes(q.s)).map(q => q.v); return v.reduce((a, b) => a + b, 0) / v.length; };
  let on = ROCK[A.sel] ? A.sel : null;
  const draw = () => {
    A.paint('rock', { 'fill-opacity': on ? ['case', ['==', ['get', 'k'], on], .9, .13] : .72 });
    list.replaceChildren(bars(Object.keys(ROCK).map(k => ({ id: k, name: L(...ROCK[k]), swatch: ROCKS[k], value: AREA[k], label: `${num(AREA[k] / sum * 100, AREA[k] / sum < .01 ? 1 : 0)} %`, color: 'var(--ink3)' })), { onpick: r => pick(r.id), picked: r => r.id === on }));
    const soils = on ? T.soils.filter(q => ROCK[on][2].includes(q.s)) : [];
    words.replaceChildren(...(on ? [h('h2', null, L(`Boden aus ${ROCK[on][0]}`, `Soil from ${ROCK[on][1].toLowerCase()}`)), h('ul', { class: 'quotes' }, soils.map(q => h('li', null, h('q', { lang: 'de' }, q.q), h('small', null, `${own(q)}, ${L('Boden', 'soil')} ${L(...GRADE[q.v])} `, ref(q.pg)))))] : [h('p', { class: 'hint' }, L('Ein Gestein wählen, um Liebes Urteil über seinen Boden zu lesen.', 'Choose a rock to read what Liebe says about its soil.'))]));
  };
  const pick = k => { on = on === k ? null : k; A.select(on); draw(); };
  A.tip('rock', p => `<b>${L(...ROCK[p.k])}</b> ${L('Boden', 'soil')} ${L(...GRADE[Math.round(mean(p.k))])}`);
  A.click('rock', p => { if (on !== p.k) pick(p.k); });
  draw();
  el.append(list, words, note(L('Zur Gesteinskarte', 'About the rock map'),
    L('Die Flächen stammen von den Farben der Geognostischen Karte des Königreichs Sachsen, Sektionen XVIII bis XX (1846). Am westlichen Rand, bei Oßla und Röttersdorf, endet das Blatt; rund zwei Prozent des Landes bleiben leer. Östlich von Lobenstein trennt eine gerade Linie Grauwacke und Thonschiefer: Dort stoßen zwei Blätter aneinander, die sich nicht einig sind.', 'The areas were read from the colours of the geognostic map of Saxony, sections XVIII to XX (1846). The sheet ends short of the western edge near Oßla and Röttersdorf, so about two percent of the country stays blank. East of Lobenstein a straight line divides greywacke from slate, because the two sheets that meet there disagree.'),
    L('Liebe ordnet die Gesteine feiner als die Karte. Seine Urteile sind den elf Farben zugeordnet, die Stufen von „unfruchtbar“ bis „sehr gut“ fassen seine Worte zusammen.', 'Liebe divides the rocks more finely than the map. His judgements are assigned to its eleven colours; the grades from “barren” to “very good” sum up his wording.')));
}

const WATERS = ['Saale', 'Elster', 'Wiesenthal', 'Teiche'];
const FISHED = [null, ['früher', 'formerly'], ['selten', 'rare'], ['kommt vor', 'present'], ['aus Teichen oder eingesetzt', 'stocked or strayed from ponds'], ['fraglich', 'doubtful']];
export function waters(el, A) {
  A.paint('pond-edge', { 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 8, 1.6, 12, 2.4] });
  const T = state.data;
  let fish = T.fish.find(f => String(f.no) === A.sel) || null, water = null;
  const table = h('table', { class: 'matrix' }), words = h('div', { class: 'words', 'aria-live': 'polite' });
  const mark = st => { const g = s('svg', { viewBox: '0 0 14 14', 'aria-hidden': 'true' }); if (st === 3) g.append(s('circle', { cx: 7, cy: 7, r: 4.6, class: 'full' })); if (st === 2) g.append(s('circle', { cx: 7, cy: 7, r: 2.4, class: 'full' })); if (st === 1) g.append(s('circle', { cx: 7, cy: 7, r: 4, class: 'ring' }), s('path', { d: 'M3 11 11 3', class: 'ring' })); if (st === 4) g.append(s('circle', { cx: 7, cy: 7, r: 4, class: 'ring' })); if (st === 5) { const t = s('text', { x: 7, y: 11.500, 'text-anchor': 'middle' }); t.textContent = '?'; g.append(t); } return g; };
  const lives = i => fish ? (fish.w[i]?.[0] || 0) : water == null ? 3 : water === i ? 3 : 0;
  const paint = () => {
    const op = st => st === 0 ? .12 : st === 1 ? .35 : st === 5 || st === 2 ? .6 : 1, [a, b, c, d] = WATERS.map((_, i) => op(lives(i))), some = fish || water != null;
    A.paint('stream', { 'line-opacity': some ? ['match', ['get', 'name'], 'Saale', a, 'Elster', b, 'Wiesenthal', c, .12] : 1, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 8, some ? ['match', ['get', 'name'], ['Saale', 'Elster', 'Wiesenthal'], 3.2, .5] : ['+', .35, ['*', .55, ['get', 'w']]], 13, some ? ['match', ['get', 'name'], ['Saale', 'Elster', 'Wiesenthal'], 9, 1.5] : ['+', 1.1, ['*', 1.9, ['get', 'w']]]] });
    A.paint('pond', { 'fill-opacity': d }); A.paint('pond-edge', { 'line-opacity': d });
  };
  const draw = () => {
    paint();
    table.replaceChildren(
      h('thead', null, h('tr', null, h('th', null), WATERS.map((w, i) => h('th', null, h('button', { type: 'button', 'aria-pressed': String(water === i), onclick: () => { water = water === i ? null : i; fish = null; A.select(null); draw(); } }, i === 3 ? L('Teiche', 'Ponds') : w))))),
      h('tbody', null, T.fish.map(f => h('tr', { class: [fish === f && 'is-picked', water != null && !f.w[water]?.[0] && 'is-off'].filter(Boolean).join(' ') || null },
        h('th', { scope: 'row' }, h('button', { type: 'button', 'aria-pressed': String(fish === f), onclick: () => { fish = fish === f ? null : f; water = null; A.select(fish && String(fish.no)); draw(); if (fish) table.querySelector('.is-picked button')?.focus({ preventScroll: true }); } }, L(f.de, f.en))),
        f.w.map((c, i) => h('td', { title: c[0] ? `${WATERS[i]}: ${c[1]}` : null }, h('span', { class: 'sr' }, c[0] ? L(...FISHED[c[0]]) : '–'), mark(c[0])))))));
    if (fish) {
      const row = table.querySelector('tr.is-picked');
      row.after(h('tr', { class: 'said-row' }, h('td', { colspan: 5 }, h('i', null, fish.la), h('dl', null, fish.w.map((c, i) => c[0] ? [h('dt', null, i === 3 ? L('Teiche', 'Ponds') : WATERS[i]), h('dd', { lang: 'de' }, c[1])] : null)), ref(fish.pg))));
    }
  };
  A.tip('stream', p => p.name ? `<b>${p.name}</b>` : null);
  A.tip('pond', () => L('Teich', 'Pond'));
  draw();
  el.append(h('ul', { class: 'legend marks' }, [[3, L('kommt vor', 'present')], [2, L('selten', 'rare')], [4, L('aus Teichen, eingesetzt', 'stocked')], [1, L('früher', 'formerly')], [5, L('fraglich', 'doubtful')]].map(([st, t]) => h('li', null, mark(st), t))), table, words, note(L('Zu den Gewässern', 'About the waters'),
    L('Brückners Tabelle unterscheidet Saale, Elster, Wiesenthal und Teiche. Beim Anklicken stehen seine örtlichen Fischnamen: Der Döbel heißt an der Saale Elte, an der Elster Dickkopf.', 'Brückner’s table distinguishes the Saale, Elster, Wiesenthal and the ponds. Selecting a fish shows its local names: the chub is an Elte on the Saale and a Dickkopf on the Elster.'),
    L('Flussläufe und Teiche folgen den Messtischblättern von 1867 bis 1912. Die Stauseen der Saale und der Weida fehlen, weil es sie 1870 nicht gab.', 'Rivers and ponds follow the survey sheets of 1867 to 1912. The reservoirs on the Saale and Weida are missing because they did not exist in 1870.')));
}

const BLOOM = { 'Viola odorata': '#9B86CF', 'Anemone nemorosa': '#FBF4FA', 'Ranunculus ficaria': '#F1D84E', 'Primula veris': '#F0D25A', 'Ribes uva-crispa': '#C5D77E', 'Saxifraga granulata': '#FBF8F0', 'Pyrus communis': '#FFF3F0', 'Prunus domestica': '#FDF6F2', 'Prunus cerasus': '#FFEFF2', 'Malus domestica': '#F6C6CC', Crataegus: '#FAE3E4', 'Sambucus nigra': '#F6EECB' };
export function spring(el, A) {
  A.show('tint', 'theme'); A.hide('dot', 'pond', 'pond-edge');
  const T = state.data, GERA = 552.5, HOH = 1012.5, W = 348, H = 190, x0 = 40, yT = 12, yB = 160;
  let kind = T.bloom.find(b => b.la === A.sel) || T.bloom.find(b => b.la === 'Pyrus communis'), rule = 500, day, timer = 0;
  const date = f => kind.gm + (f - GERA) / rule * 8, front = d => GERA + (d - kind.gm) / 8 * rule;
  const first = () => Math.floor(kind.gm - 5), last = () => Math.ceil(kind.gm + 25), y = f => yB - (f - 400) / 1600 * (yB - yT), x = d => x0 + (d - first()) / (last() - first()) * (W - x0 - 8);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img' }), said = h('p', { class: 'said' }), slider = h('input', { type: 'range', step: .25, class: 'time', 'aria-label': L('Tag', 'Day') }), play = h('button', { type: 'button', class: 'do' });
  const known = state.places.filter(p => p.ft && p.k !== 'lost');
  A.paint('theme', { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 2.6, 12, 6], 'circle-stroke-width': 1 });
  A.filter('theme', ['has', 'ft']);
  const paint = frameLoop(() => {
    const m = front(day) * FOOT, c = BLOOM[kind.la], lo = Math.max(m - 7, 2), hi = Math.max(m + 7, 3);
    A.paint('tint', { 'color-relief-color': ['interpolate', ['linear'], ['elevation'], 0, GONE, 1, c + '8C', lo, c + 'C4', hi, 'rgba(126,143,168,.62)', hi + 500, 'rgba(126,143,168,.62)'] });
    A.paint('theme', { 'circle-color': ['case', ['<=', ['get', 'ft'], front(day)], c, '#5E6F88'], 'circle-stroke-color': ['case', ['<=', ['get', 'ft'], front(day)], '#4B5563', '#F0F2EF'] });
  });
  const step = d => {
    day = Math.max(first(), Math.min(last(), d)); slider.value = day; slider.setAttribute('aria-valuetext', dayName(day));
    const n = known.filter(p => p.ft <= front(day)).length, now = svg.querySelector('.now'), px = x(day);
    now.setAttribute('transform', `translate(${px} 0)`); now.querySelector('text').textContent = dayName(day); now.querySelector('text').setAttribute('text-anchor', px > W - 60 ? 'end' : px < x0 + 40 ? 'start' : 'middle');
    const f = Math.max(400, Math.min(2000, front(day))); now.querySelector('circle').setAttribute('cy', y(f));
    said.textContent = L(`${dayName(day)}: ${n === 0 ? 'Noch blüht es nirgends.' : n === known.length ? 'Es blüht im ganzen Land.' : `Es blüht bis ${num(Math.round(front(day) / 10) * 10)} Fuß Höhe, in ${num(n)} von ${num(known.length)} Orten.`}`, `${dayName(day)}: ${n === 0 ? 'nothing in bloom yet.' : n === known.length ? 'in bloom everywhere.' : `in bloom up to ${num(Math.round(front(day) / 10) * 10)} feet, in ${num(n)} of ${num(known.length)} places.`}`);
    paint();
  };
  const stop = () => { cancelAnimationFrame(timer); timer = 0; play.textContent = L('Abspielen', 'Play'); };
  const run = () => { if (day >= last() - .5) day = first(); let t0 = null; const d0 = day, tick = t => { t0 ??= t; const d = d0 + (t - t0) / 330; step(d); if (d >= last()) stop(); else timer = requestAnimationFrame(tick); }; play.textContent = L('Anhalten', 'Pause'); timer = requestAnimationFrame(tick); };
  play.onclick = () => timer ? stop() : run();
  slider.oninput = () => { stop(); step(Number(slider.value)); };
  const draw = () => {
    slider.min = first(); slider.max = last();
    svg.setAttribute('aria-label', L(`Blühbeginn ${kind.de} nach Höhe`, `First flowering of ${kind.en} by height`));
    svg.replaceChildren(...[500, 1000, 1500, 2000].flatMap(f => [s('line', { x1: x0, x2: W, y1: y(f), y2: y(f), class: 'grid' }), s('text', { x: x0 - 6, y: y(f) + 4, 'text-anchor': 'end', class: 'tick' }, num(f))]));
    for (let d = first(); d <= last(); d++) { const n = new Date(Date.UTC(1870, 0, d)); if (n.getUTCDate() % 10 === 1 && n.getUTCDate() < 31) svg.append(s('line', { x1: x(d), x2: x(d), y1: yB, y2: yB + 4, class: 'lead' }), s('text', { x: x(d), y: yB + 17, 'text-anchor': 'middle', class: 'tick' }, n.getUTCDate() === 1 ? dayName(d) : `${n.getUTCDate()}${L('.', '')}`)); }
    svg.append(s('line', { x1: x(date(400)), y1: y(400), x2: x(Math.min(last(), date(2000))), y2: y(Math.min(2000, front(last()))), class: 'rule' }));
    const see = [[kind.gm, GERA, 'Gera'], [kind.gm + kind.d, HOH, 'Hohenleuben']];
    svg.append(s('g', { class: 'now' }, s('line', { y1: yT, y2: yB }), s('circle', { r: 4 }), s('text', { y: yT - 2 })));
    for (const [d, f, n] of see) svg.append(s('circle', { cx: x(d), cy: y(f), r: 4.5, class: 'seen' }), s('text', { x: x(d) + (n === 'Gera' ? 9 : -9), y: y(f) + (n === 'Gera' ? 5 : -7), 'text-anchor': n === 'Gera' ? 'start' : 'end', class: 'mark' }, n));
    step(day ?? kind.gm + 6);
  };
  const choose = h('select', { 'aria-label': L('Pflanze', 'Plant'), onchange: e => { stop(); kind = T.bloom.find(b => b.la === e.target.value); A.select(kind.la); day = kind.gm + 6; draw(); } }, T.bloom.map(b => h('option', { value: b.la, selected: b === kind }, L(b.de, b.en))));
  stop();
  el.append(h('div', { class: 'row' }, choose, play), svg, slider, said, segmented([{ id: 500, name: L('8 Tage auf 500 Fuß', '8 days per 500 feet') }, { id: 1000, name: L('auf 1000 Fuß', 'per 1,000 feet') }], rule, v => { rule = v; draw(); }, L('Wie schnell der Frühling steigt', 'How fast spring climbs')),
    note(L('Was beobachtet ist und was gerechnet', 'What was observed and what is calculated'),
      L('Beobachtet sind die Tage des ersten Aufblühens in Gera (1851 bis 1856) und Hohenleuben (1853 bis 1861); der Punkt für Hohenleuben zeigt den Abstand zu Gera in den gemeinsamen Jahren 1853 bis 1856. [[60#b5]]', 'First flowering was observed at Gera (1851 to 1856) and Hohenleuben (1853 to 1861); the Hohenleuben dot shows the lag behind Gera in the shared years 1853 to 1856. [[60#b5]]'),
      L('Alles andere auf der Karte ist gerechnet: Brückners Regel, angewandt auf die Höhe des Geländes. Hanglage und Feuchtigkeit, die er ausdrücklich nennt, fehlen darin.', 'Everything else on the map is calculated: Brückner’s rule applied to the height of the ground. It leaves out slope and moisture, which he expressly mentions.')));
  draw();
  return stop;
}

export function forest(el, A) {
  A.show('wood', 'pin'); A.hide('dot');
  const T = state.data, owners = [['ch', L('Fürstliche Kammer', 'Princely chamber'), 'var(--c4)'], ['co', L('Gemeinden, Stiftungen', 'Parishes, foundations'), 'var(--c3)'], ['pr', L('Private', 'Private owners'), 'var(--c2)']];
  A.pins(T.trees.map((t, i) => ({ id: i, n: L(t.de, t.en), c: T.localities[t.at[0]].c })));
  A.paint('pin', { 'circle-color': C.ochre, 'circle-radius': 6 });
  const rows = h('ul', { class: 'items' });
  let on = A.sel == null ? null : Number(A.sel);
  const draw = () => {
    A.paint('pin', { 'circle-stroke-color': ['case', ['==', ['get', 'id'], on ?? -1], '#1F2A3A', '#F6F7F5'], 'circle-stroke-width': ['case', ['==', ['get', 'id'], on ?? -1], 3, 1.5] });
    rows.replaceChildren(...T.trees.map((t, i) => h('li', { class: on === i ? 'is-picked' : null }, h('button', { type: 'button', 'aria-expanded': String(on === i), onclick: () => { on = on === i ? null : i; A.select(on == null ? null : String(on)); draw(); if (on != null) A.fly(T.localities[t.at[0]].c, 12.6); } }, L(t.de, t.en), h('small', null, T.localities[t.at[0]].n)), on === i && h('p', null, own(t, 't'), ' ', ref(t.pg)))));
  };
  A.tip('pin', p => `<b>${p.n}</b>`);
  A.tip('wood', () => L('Wald', 'Woodland'));
  A.click('pin', p => { on = p.id; A.select(String(on)); draw(); rows.children[on].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  el.append(h('h2', null, L('Wem der Wald gehört', 'Who owns the woods')),
    legend(owners.map(o => ({ name: o[1], color: o[2] }))),
    h('div', { class: 'stacks' }, T.wood.filter(w => w.lt !== 'Fürstentum').map(w => [h('div', { class: 'stack-head' }, h('b', null, w.lt), h('span', null, L(`${num(w.w)} Morgen, ${num(w.p)} % der Fläche`, `${num(w.w)} Morgen, ${num(w.p)}% of the land`))), stack(owners.map(o => ({ name: o[1], value: w[o[0]], color: o[2] })), { label: w.lt })])),
    h('h2', null, L('Bäume, die Brückner nennt', 'Trees Brückner singles out')), rows,
    note(L('Zum Wald auf der Karte', 'About the woods on the map'), L('Die Waldränder sind von den alten Messtischblättern abgelesen. Ihre Gesamtfläche ist in jedem Landestheil auf Brückners Morgen eingestellt, die Summen stimmen also mit Absicht überein. Ohne diesen Schritt las das Verfahren bei Gera 3 Prozent zu wenig, im Oberland 10 bis 12 Prozent zu viel Wald.', 'The forest edges were read from the old survey sheets. In each district their total was set to Brückner’s Morgen, so the sums match by design. Without that step the reading came out 3 percent low around Gera and 10 to 12 percent high in the Oberland.')));
  draw();
  if (on != null) A.locate([T.localities[T.trees[on].at[0]].c], 12.6);
}

const GROUP = { flower: ['Blütenpflanzen', 'Flowering plants'], orchid: ['Orchideen', 'Orchids'], moss: ['Moose', 'Mosses'], lichen: ['Flechten', 'Lichens'], alga: ['Algen', 'Algae'] };
const GROUPTINT = { flower: C.madder, orchid: C.madder, moss: C.green, lichen: C.ochre, alga: C.blue };
export function plants(el, A) {
  A.show('pin'); A.hide('dot');
  const T = state.data, box = h('div'), tally = {};
  T.flora.forEach((f, i) => f.at.forEach(k => (tally[k] ||= []).push(i)));
  const sites = Object.entries(tally).map(([k, v]) => ({ k, v, ...T.localities[k] })).sort((a, b) => b.v.length - a.v.length || a.n.localeCompare(b.n));
  let one = A.sel != null && T.flora[A.sel] ? Number(A.sel) : null, spot = tally[A.sel] ? A.sel : null, group = 'flower';
  const name = f => L(f.de, f.en) || f.la;
  const lead = v => { const n = {}; v.forEach(i => { n[T.flora[i].g] = (n[T.flora[i].g] || 0) + 1; }); return Object.entries(n).sort((a, b) => b[1] - a[1])[0][0]; };
  const row = i => { const f = T.flora[i]; return h('li', { class: one === i ? 'is-picked' : null }, h('button', { type: 'button', 'aria-expanded': String(one === i), onclick: () => { one = one === i ? null : i; A.select(one == null ? spot : String(one)); draw(); if (one != null) A.frame(f.at.map(k => T.localities[k].c), 12.2); } }, name(f), h('small', null, h('i', null, f.la))), one === i && h('p', null, f.at.map(k => T.localities[k].n).join(', '), '. ', own(f, 'n') || '', ' ', ref(f.pg))); };
  const draw = () => {
    const near = one != null ? T.flora[one].at : spot ? [spot] : null;
    A.pins(sites.map(q => ({ id: q.k, n: q.n, c: q.c, m: q.v.length, p: q.p, g: lead(q.v), on: near ? near.includes(q.k) : true })));
    A.paint('pin', { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, ['+', 2.6, ['*', 1.35, ['sqrt', ['get', 'm']]]], 13, ['+', 6, ['*', 3.4, ['sqrt', ['get', 'm']]]]], 'circle-color': ['match', ['get', 'g'], ...Object.entries(GROUPTINT).flat(), C.madder], 'circle-opacity': ['case', ['get', 'on'], .92, .16], 'circle-stroke-opacity': ['case', ['get', 'on'], 1, .2] });
    const list = spot ? tally[spot] : T.flora.map((_, i) => i).filter(i => T.flora[i].g === group || (group === 'flower' && T.flora[i].g === 'orchid'));
    box.replaceChildren(...(spot ? [h('div', { class: 'row head' }, h('h2', null, T.localities[spot].n), h('button', { type: 'button', class: 'text', onclick: () => { spot = null; one = null; A.select(null); draw(); } }, L('Alle Fundorte', 'All sites')))] : [segmented(['flower', 'moss', 'lichen', 'alga'].map(g => ({ id: g, name: L(...GROUP[g]), swatch: GROUPTINT[g] })), group, v => { group = v; one = null; draw(); }, L('Pflanzengruppe', 'Plant group'))]), h('ul', { class: 'items' }, list.sort((a, b) => name(T.flora[a]).localeCompare(name(T.flora[b]), state.lang)).map(row)));
  };
  if (one != null) group = T.flora[one].g === 'orchid' ? 'flower' : T.flora[one].g;
  A.tip('pin', p => `<b>${p.n}</b> ${num(p.m)} ${L(p.m === 1 ? 'Art' : 'Arten', p.m === 1 ? 'species' : 'species')}`);
  A.click('pin', p => { spot = p.id; one = null; A.select(spot); draw(); el.parentElement.scrollTo?.({ top: 0 }); });
  el.append(box, note(L('Zu den Fundorten', 'About the sites'), L(`Die Karte zeigt die ${T.flora.length} Arten, für die Brückner einen bestimmten Ort nennt. Berge und Gründe, die auf den alten Blättern stehen, liegen genau; steht nur „bei“ einem Dorf, sitzt der Punkt am Dorf.`, `The map shows the ${T.flora.length} species for which Brückner names a particular place. Hills and valleys named on the old sheets are placed exactly; where he only says “near” a village, the dot sits on the village.`)));
  draw();
  if (one != null) A.locate(T.flora[one].at.map(k => T.localities[k].c), 12.2); else if (spot) A.locate([T.localities[spot].c], 12.2);
}

const FATE = { gone: ['Verschwunden', 'Gone', C.madder], going: ['Werden selten', 'Growing rare', C.ochre], new: ['Neu oder häufiger', 'New or more common', C.green], stays: ['Heimisch', 'At home', C.blue] };
const WHEN = { baer: ['um 1730', 'about 1730'], luchs: ['um 1730', 'about 1730'], wolf: ['1750–69', '1750–69'], edelhirsch: ['1848', '1848'], krammetsvogel: ['seit 1859', 'since 1859'], grauammer: ['seit 1864', 'since 1864'], kreuzschnabel: ['1867/68', '1867/68'] };
export function animals(el, A) {
  A.show('pin'); A.hide('dot');
  const T = state.data, box = h('div'), fate = f => f.s === 'kept' ? 'stays' : f.s;
  let on = T.fauna.some(f => f.id === A.sel) ? A.sel : null;
  const spots = T.fauna.flatMap(f => f.at.map((k, i) => ({ id: `${f.id}|${i}`, f: f.id, n: L(f.de, f.en), w: T.localities[k].n, c: T.localities[k].c, s: fate(f) })));
  const seen = {}; spots.forEach(p => { const k = p.c.join(); const i = seen[k] = (seen[k] ?? -1) + 1; if (i) p.c = [p.c[0] + .0065 * Math.cos(i * 2.4), p.c[1] + .0042 * Math.sin(i * 2.4)]; });
  A.pins(spots);
  const draw = () => {
    A.paint('pin', { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 5, 13, 10], 'circle-color': ['match', ['get', 's'], ...Object.entries(FATE).flatMap(([k, v]) => [k, v[2]]), C.blue], 'circle-opacity': on ? ['case', ['==', ['get', 'f'], on], 1, .18] : .92, 'circle-stroke-opacity': on ? ['case', ['==', ['get', 'f'], on], 1, .25] : 1 });
    box.replaceChildren(...Object.entries(FATE).flatMap(([k, v]) => { const list = T.fauna.filter(f => fate(f) === k); return list.length ? [h('h2', null, h('i', { class: 'swatch', style: { background: v[2] } }), L(v[0], v[1])), h('ul', { class: 'items' }, list.map(f => h('li', { 'data-id': f.id, class: on === f.id ? 'is-picked' : null }, h('button', { type: 'button', 'aria-expanded': String(on === f.id), onclick: () => choose(f.id) }, L(f.de, f.en), WHEN[f.id] && h('small', null, L(...WHEN[f.id]))), on === f.id && h('p', null, h('span', { html: rich(own(f, 't')) }), ' ', ref(f.pg)))))] : []; }));
  };
  const choose = id => { on = on === id ? null : id; A.select(on); draw(); const f = T.fauna.find(q => q.id === on); if (f?.at.length) A.frame(f.at.map(k => T.localities[k].c), 11.6); };
  A.tip('pin', p => `<b>${p.n}</b> ${p.w}`);
  A.click('pin', p => { if (on !== p.f) { on = p.f; A.select(on); draw(); } box.querySelector(`[data-id="${p.f}"]`)?.scrollIntoView({ block: 'nearest', behavior: A.calm.matches ? 'auto' : 'smooth' }); });
  draw();
  el.append(box);
  const first = T.fauna.find(q => q.id === on); if (first?.at.length) A.locate(first.at.map(k => T.localities[k].c), 11.6);
}
