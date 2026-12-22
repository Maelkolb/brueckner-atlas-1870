import { state, L, h, s, num, bars, stack, legend, note, segmented, ref, own, rich, steppable } from './ui.js';
import { C } from './style.js';

const DISTRICTS = ['Gera', 'Schleiz', 'Lobenstein-Ebersdorf'];
const total = (T, key) => state.places.reduce((a, p) => a + (p[key] || 0), 0);

export function landuse(el, A) {
  A.show('field', 'meadow', 'wood', 'pond', 'house'); A.hide('dot');
  A.paint('wood', { 'fill-opacity': .82, 'fill-color': '#4E7F63' });
  const T = state.data, kinds = [
    { id: 'field', name: L('Acker', 'Arable'), color: '#D9BE62', ink: '#2A2411', use: ['Ackerland'] }, { id: 'meadow', name: L('Wiese', 'Meadow'), color: '#93BC6C', ink: '#1C2B12', use: ['Wiesen', 'Wiese'] }, { id: 'wood', name: L('Wald', 'Woodland'), color: '#4E7F63', use: ['Laubwald', 'Nadelwald', 'Laubholz', 'Nadelholz'] }, { id: 'rest', name: L('Weide, Gärten, Höfe', 'Pasture, gardens, farmsteads'), color: '#A9A79B', ink: '#1F2A3A' }];
  const share = lt => { const rows = T.use.filter(u => u.lt === lt), cls = r => /Laub|Nadel/.test(r.de) ? 'wood' : /Acker|Feld/.test(r.de) ? 'field' : /^Wiese/.test(r.de) ? 'meadow' : 'rest'; return kinds.map(k => ({ ...k, value: rows.filter(r => cls(r) === k.id).reduce((a, r) => a + r.m, 0) })); };
  const lit = id => { A.paint('field', { 'fill-opacity': !id || id === 'field' ? .8 : .12 }); A.paint('meadow', { 'fill-opacity': !id || id === 'meadow' ? .85 : .12 }); A.paint('wood', { 'fill-opacity': !id || id === 'wood' ? .82 : .1 }); };
  A.tip('wood', () => L('Wald', 'Woodland')); A.tip('meadow', () => L('Wiese', 'Meadow')); A.tip('field', () => L('Acker', 'Arable land'));
  el.append(legend(kinds.map(k => ({ name: k.name, color: k.color }))), h('div', { class: 'stacks' }, DISTRICTS.map(lt => [h('div', { class: 'stack-head' }, h('b', null, lt), h('span', null, `${num(T.use.filter(u => u.lt === lt).reduce((a, r) => a + r.m, 0))} Morgen`)), stack(share(lt).map(k => ({ ...k, onenter: () => lit(k.id === 'rest' ? null : k.id), onleave: () => lit(null) })), { label: lt })])),
    h('h2', null, L('Überschuss an Getreide', 'Grain left over')), bars([['Gera', 27467], ['Schleiz', 18749], ['Lobenstein-Ebersdorf', 3500]].map(([n, v]) => ({ name: n, value: v, label: num(v), color: 'var(--c3)' }))), h('p', { class: 'hint' }, L('Zentner Roggenwert im Jahr, nach Brückners Musterrechnung. ', 'Hundredweight of rye value a year, by Brückner’s model calculation. '), ref('227#b1')),
    note(L('Zu Feld, Wiese und Wald auf der Karte', 'About field, meadow and wood on the map'),
      L('Ein kleines neuronales Netz hat die Zeichen der Messtischblätter gelesen, zwei getrennt trainierte Fassungen stimmen auf 91 bis 92 Prozent der Fläche überein. Die Schwellen sind je Landestheil so gesetzt, dass Acker, Wiese und Wald Brückners Morgen ergeben.', 'A small neural network read the symbols of the survey sheets; two separately trained versions agree on 91 to 92 percent of the area. Thresholds were set for each district so that arable, meadow and woodland add up to Brückner’s Morgen.'),
      L('Die Summen sind also angepasst, der Verlauf der Grenzen kommt aus den Blättern. Für rund 11 Quadratkilometer im äußersten Süden fehlt ein Blatt; dort ist die heutige Bodenbedeckung eingesetzt.', 'The totals are therefore fitted, while the outlines come from the sheets. For about 11 square kilometres in the far south no sheet was available, and present-day land cover fills the gap.')));
}

const HEAT = ['#F3E6C4', '#E8C98A', '#D79F55', '#B9713A', '#8C4629', '#5C2A20'];
export function rent(el, A) {
  A.show('lots', 'lots-line'); A.hide('dot');
  const gera = state.byId.get('gera').c, far = p => Math.hypot((p.c[0] - gera[0]) * 70.4, (p.c[1] - gera[1]) * 111.2) / 4.22, rows = state.places.filter(p => p.rm != null).map(p => ({ ...p, far: far(p) }));
  const cls = v => v < 2 ? 0 : v < 4 ? 1 : v < 6 ? 2 : v < 8 ? 3 : v < 10 ? 4 : 5;
  A.paint('lots', { 'fill-color': ['match', ['get', 'id'], ...rows.flatMap(p => [p.id, HEAT[cls(p.rm)]]), '#C9CFCD'], 'fill-opacity': .84 });
  const W = 348, H = 220, x = v => 30 + v / 17 * (W - 40), y = v => 186 - v / 12.5 * 172, svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': L('Pacht je Morgen nach Entfernung von Gera', 'Rent per Morgen by distance from Gera') });
  const say = p => p.rl === p.rh ? num(p.rl, p.rl % 1 ? 1 : 0) : `${num(p.rl, p.rl % 1 ? 1 : 0)}–${num(p.rh, p.rh % 1 ? 1 : 0)}`;
  for (const v of [0, 4, 8, 12]) svg.append(s('line', { x1: 30, x2: W, y1: y(v), y2: y(v), class: 'grid' }), s('text', { x: 24, y: y(v) + 4, 'text-anchor': 'end', class: 'tick' }, num(v)));
  for (const v of [0, 4, 8, 12, 16]) svg.append(s('text', { x: x(v), y: 203, 'text-anchor': 'middle', class: 'tick' }, num(v)));
  svg.append(s('text', { x: W, y: 218, 'text-anchor': 'end', class: 'axis' }, L('Stunden von Gera (Luftlinie)', 'Stunden from Gera (straight line)')));
  const said = h('p', { class: 'said', 'aria-live': 'polite' }), rest = L('Taler Pacht für einen Morgen Feld im Jahr. Jeder Punkt ist eine Gemeinde.', 'Thalers of rent for one Morgen of field a year. Each dot is a parish.');
  said.textContent = rest;
  const marks = new Map(), on = id => { marks.forEach((m, k) => m.classList.toggle('is-on', k === id)); A.paint('lots-line', { 'line-width': id ? ['case', ['==', ['get', 'id'], id], 3, .5] : .5, 'line-color': id ? ['case', ['==', ['get', 'id'], id], '#1F2A3A', '#5B6470'] : '#5B6470', 'line-opacity': id ? ['case', ['==', ['get', 'id'], id], 1, .5] : .55 }); const p = id && rows.find(r => r.id === id); said.innerHTML = p ? `<b>${p.n}</b>: ${say(p)} ${L('Taler', 'thalers')}` : rest; };
  for (const p of rows) { const m = s('circle', { cx: x(p.far), cy: y(p.rm), r: 4, fill: HEAT[cls(p.rm)], class: 'plot dot', onpointerenter: () => on(p.id), onpointerleave: () => on(null), onclick: () => A.openPlace(p.id, { fly: true }) }); marks.set(p.id, m); svg.append(m); }
  steppable(svg, [...rows].sort((a, b) => a.far - b.far).map(p => p.id), on, id => A.openPlace(id, { fly: true })); svg.addEventListener('blur', () => on(null));
  for (const [id, dx, dy, a] of [['tinz', 8, -5, 'start'], ['blintendorf', -7, 12, 'end']]) { const p = rows.find(r => r.id === id); if (p) svg.append(s('text', { x: x(p.far) + dx, y: y(p.rm) + dy, 'text-anchor': a, class: 'mark' }, p.n)); }
  A.tip('lots', p => { const r = rows.find(q => q.id === p.id); return `<b>${p.name}</b> ${r ? `${say(r)} ${L('Taler', 'thalers')}` : L('keine Angabe', 'no figure')}`; });
  A.hover('lots', p => on(p?.id || null)); A.click('lots', p => state.byId.has(p.id) && A.openPlace(p.id));
  el.append(legend([['unter 2', 'under 2'], ['2–4', '2–4'], ['4–6', '4–6'], ['6–8', '6–8'], ['8–10', '8–10'], ['10–12', '10–12']].map((t, i) => ({ name: L(...t), color: HEAT[i] })).concat([{ name: L('ohne Angabe', 'no figure'), color: '#C9CFCD' }])), svg, said,
    note(L('Zu den Flurgrenzen', 'About the parish boundaries'), L('Die Fluren sind die amtlichen Gemarkungen, auf den Stand der Ortsartikel zusammengesetzt. Bei 98 von 164 Gemeinden weicht ihre Fläche weniger als fünf Prozent von Brückners Morgen ab.', 'The parish lands are the official Gemarkungen, pieced together to match Brückner’s articles. For 98 of 164 parishes their area is within five percent of his Morgen.')));
  return () => on(null);
}

const BEASTS = [['ca', 'Rinder', 'Cattle', C.madder, 'Rinder'], ['sh', 'Schafe', 'Sheep', C.blue, 'Schafe'], ['go', 'Ziegen', 'Goats', C.ochre, 'Ziegen'], ['ho', 'Pferde', 'Horses', C.green, 'Pferde']];
export function livestock(el, A) {
  A.show('beast'); A.hide('dot'); A.calmBase();
  const T = state.data, on = new Set(A.sel ? A.sel.split(',') : ['ca', 'sh', 'go', 'ho']), box = h('div', { class: 'toggles', role: 'group', 'aria-label': L('Tierarten', 'Animals') });
  const draw = () => {
    A.filter('beast', ['in', ['get', 'k'], ['literal', [...on]]]);
    box.replaceChildren(...BEASTS.map(([k, de, en, color]) => h('button', { type: 'button', 'aria-pressed': String(on.has(k)), onclick: () => { on.has(k) && on.size > 1 ? on.delete(k) : on.add(k); A.select(on.size === 4 ? null : [...on].join()); draw(); } }, h('i', { class: 'swatch round', style: { background: color } }), L(de, en), h('span', null, num(T.stock.find(r => r.lt === 'Fürstentum' && r.y === 1867 && r.de === de).n)))));
  };
  const small = (k, de, en) => {
    const v = T.stock.filter(r => r.lt === 'Fürstentum' && r.de === de).sort((a, b) => a.y - b.y), W = 164, H = 74, hi = Math.max(...v.map(r => r.n)), x = q => 8 + (q - 1843) / 24 * (W - 16), y = n => 54 - n / hi * 38, a = v[0], z = v[v.length - 1], c = `var(--c${{ ca: 1, sh: 2, go: 3, ho: 4, pg: 5 }[k]})`, pct = Math.round((z.n / a.n - 1) * 100);
    return h('figure', null, h('figcaption', null, h('b', null, L(de, en)), ` ${pct > 0 ? '+' : '−'}${Math.abs(pct)} %`), s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': `${L(de, en)}: ${v.map(r => `${r.y} ${num(r.n)}`).join(', ')}` }, s('line', { x1: 8, x2: W - 8, y1: 54, y2: 54, class: 'grid' }), s('polyline', { points: v.map(r => `${x(r.y)},${y(r.n)}`).join(' '), fill: 'none', stroke: c, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }), v.map(r => s('circle', { cx: x(r.y), cy: y(r.n), r: r === a || r === z ? 3.5 : 7, fill: r === a || r === z ? c : 'transparent' }, s('title', null, `${r.y}: ${num(r.n)}`))), s('text', { x: 4, y: y(a.n) - 7, class: 'mark' }, num(a.n)), s('text', { x: W - 4, y: y(z.n) - 7, 'text-anchor': 'end', class: 'mark' }, num(z.n)), s('text', { x: 8, y: 69, class: 'tick' }, '1843'), s('text', { x: W - 8, y: 69, 'text-anchor': 'end', class: 'tick' }, '1867')));
  };
  A.tip('beast', p => L({ ca: 'Zehn Rinder', sh: 'Zehn Schafe', go: 'Zehn Ziegen', ho: 'Zehn Pferde' }[p.k], { ca: 'Ten cattle', sh: 'Ten sheep', go: 'Ten goats', ho: 'Ten horses' }[p.k]));
  draw();
  el.append(h('p', { class: 'hint' }, L('Ein Punkt steht für zehn Tiere.', 'One dot stands for ten animals.')), box, h('h2', null, L('1843 bis 1867', '1843 to 1867')), h('div', { class: 'multiples' }, small('ca', 'Rinder', 'Cattle'), small('sh', 'Schafe', 'Sheep'), small('go', 'Ziegen', 'Goats'), small('ho', 'Pferde', 'Horses')),
    note(L('Zu den Punkten', 'About the dots'), L('Die Zahlen stehen bei jedem Ort im Ortsartikel. Wo die Tiere standen, weiß das Buch nicht: Die Punkte sind innerhalb der Flur verstreut, Rinder eher auf Wiesen, Schafe eher auf Feldern, Ziegen beim Dorf.', 'The numbers come from the article on each place. The book does not say where the animals stood: the dots are scattered within each parish, cattle mostly on meadows, sheep mostly on fields, goats close to the village.')));
}

const CLASS = { iron: ['Eisen', 'Iron', C.madder, 'var(--c1)'], metal: ['Kupfer, Silber, Gold, Antimon', 'Copper, silver, gold, antimony', C.blue, 'var(--c2)'], stone: ['Alaun, Schiefer', 'Alum, slate', C.ochre, 'var(--c3)'], salt: ['Kohle, Salz', 'Coal, salt', C.green, 'var(--c4)'] };
export function works(el, A) {
  A.show('pin'); A.hide('dot'); A.calmBase();
  const T = state.data, Y0 = 1550, Y1 = 1870, W = 348, all = T.works.map((w, i) => ({ ...w, i, from: w.iv?.[0][0] ?? Y1 }));
  const groups = Object.keys(CLASS).map(g => ({ g, rows: all.filter(w => w.g === g).sort((a, b) => a.from - b.from) }));
  let year = 1870, on = A.sel != null && all[A.sel] ? Number(A.sel) : null;
  const x = y => 2 + (y - Y0) / (Y1 - Y0) * (W - 4), runs = w => (w.iv || []).some(([a, b]) => a <= year && (b ?? 9999) >= year) && !(year === 1870 && w.s === 'cold'), past = w => (w.iv || []).some(([a]) => a <= year) || (year === 1870 && w.s === 'cold');
  let top = 22; const svg = s('svg', { class: 'chart drag', role: 'img', 'aria-label': L('Laufzeit der Gruben und Werke von 1550 bis 1870', 'Working life of mines and works, 1550 to 1870') }), marks = new Map(), grid = s('g'), lines = s('g');
  for (const { g, rows } of groups) {
    lines.append(s('text', { x: 2, y: top + 9, class: 'axis' }, L(CLASS[g][0], CLASS[g][1]))); top += 17;
    for (const w of rows) {
      const m = s('g', { class: 'work', style: `--k:${CLASS[g][3]}` }, s('title', null, w.n), s('rect', { x: 0, y: top - 1, width: W, height: 7, fill: 'transparent' }), (w.iv || [[Y1 - 3, null]]).map(([a, b]) => s('rect', { x: x(a), y: top, width: Math.max(x(b ?? Y1) - x(a), 3), height: 4.500, rx: 1.500 })));
      marks.set(w.i, m); lines.append(m); top += 7;
    }
    top += 7;
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${top}`);
  for (const y of [1600, 1650, 1700, 1750, 1800, 1850]) grid.append(s('line', { x1: x(y), x2: x(y), y1: 16, y2: top - 6, class: 'grid' }), s('text', { x: x(y), y: 10, 'text-anchor': 'middle', class: 'tick' }, y));
  const now = s('g', { class: 'now' }, s('line', { y1: 2, y2: top - 6 })); svg.append(grid, lines, now);
  const slider = h('input', { type: 'range', min: Y0, max: Y1, class: 'time', 'aria-label': L('Jahr', 'Year'), value: year }), said = h('p', { class: 'said' }), words = h('div', { class: 'words', 'aria-live': 'polite' });
  const draw = () => {
    const live = all.filter(runs);
    A.pins(all.filter(w => past(w)).map(w => ({ id: w.i, n: w.n, c: w.c, g: w.g, on: runs(w), pick: w.i === on })));
    now.setAttribute('transform', `translate(${x(year)} 0)`); slider.value = year;
    marks.forEach((m, i) => m.setAttribute('class', `work${runs(all[i]) ? '' : ' is-still'}${i === on ? ' is-on' : ''}`));
    const n = g => live.filter(w => w.g === g).length;
    said.textContent = L(`${year}: ${num(live.length)} Werke und Gruben in Betrieb, davon ${num(n('iron'))} auf Eisen.`, `${year}: ${num(live.length)} works and mines running, ${num(n('iron'))} of them for iron.`);
    const w = on != null ? all[on] : null;
    words.replaceChildren(...(w ? [h('h2', null, w.n), h('p', null, h('span', { html: rich(own(w)) }), [w.pg, ...(w.px || [])].map(r => [' ', ref(r)]))] : []));
  };
  const pick = i => { on = on === i ? null : i; A.select(on == null ? null : String(on)); if (on != null && all[on].iv && !past(all[on])) year = all[on].iv[0][0]; draw(); if (on != null) A.fly(all[on].c, 12.2); };
  marks.forEach((m, i) => m.addEventListener('click', () => pick(i)));
  steppable(svg, [...marks.keys()], i => { if (on !== i) pick(i); });
  slider.oninput = () => { year = Number(slider.value); draw(); };
  A.paint('pin', { 'circle-color': ['match', ['get', 'g'], ...Object.entries(CLASS).flatMap(([k, v]) => [k, v[2]]), C.madder], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, ['case', ['get', 'on'], 5, 3], 13, ['case', ['get', 'on'], 10, 6]], 'circle-opacity': ['case', ['get', 'on'], .95, 0], 'circle-stroke-color': ['case', ['get', 'pick'], '#1F2A3A', ['get', 'on'], '#F6F7F5', ['match', ['get', 'g'], ...Object.entries(CLASS).flatMap(([k, v]) => [k, v[2]]), C.madder]], 'circle-stroke-width': ['case', ['get', 'pick'], 3, 1.5], 'circle-stroke-opacity': ['case', ['get', 'on'], 1, .75] });
  A.tip('pin', p => `<b>${p.n}</b> ${p.on ? L('in Betrieb', 'running') : L('erloschen', 'closed')}`);
  A.click('pin', p => { if (on !== p.id) pick(p.id); });
  el.append(legend(Object.values(CLASS).map(v => ({ name: L(v[0], v[1]), color: v[2] })).concat([{ name: L('erloschen', 'closed'), color: 'var(--ink2)', shape: 'ring' }])), slider, said, words, svg,
    note(L('Zu den Werken', 'About the works'), L('Jeder Strich ist ein Werk oder ein Grubenfeld; kurze Striche sind Jahre, in denen die Akten nur einmal davon reden. Genannt sind die einzeln beschriebenen Werke. Für die Zeit vor dem Dreißigjährigen Krieg zählt Brückner allein im Oberland 349 Gruben. [[243#b4]]', 'Each line is a works or a mining field; short strokes are years in which the records mention it only once. Only works described individually are shown. For the time before the Thirty Years’ War Brückner counts 349 mines in the Oberland alone. [[243#b4]]')));
  draw();
  if (on != null) A.locate([all[on].c], 12.2);
}

const BLUES = ['#D5DFE8', '#A9BFD6', '#7596C1', '#466FA8', '#27488A', '#152A5C'];
export function weavers(el, A) {
  A.show('theme'); A.hide('dot'); A.calmBase();
  const top = state.places.filter(p => p.wv).sort((a, b) => b.wv - a.wv), sum = total(state.data, 'wv');
  A.filter('theme', ['>', ['coalesce', ['get', 'wv'], 0], 0]);
  A.paint('theme', { 'circle-radius': ['interpolate', ['exponential', 1.6], ['zoom'], 8, ['+', 1.5, ['*', .85, ['sqrt', ['get', 'wv']]]], 13, ['+', 4, ['*', 2.8, ['sqrt', ['get', 'wv']]]]], 'circle-color': ['step', ['get', 'wp'], BLUES[0], 1, BLUES[1], 3, BLUES[2], 6, BLUES[3], 10, BLUES[4], 15, BLUES[5]], 'circle-opacity': .88 });
  A.layout('theme', { 'circle-sort-key': ['-', 0, ['get', 'wv']] });
  A.clear(['+', 1.5, ['*', .85, ['sqrt', ['coalesce', ['get', 'wv'], 0]]]], ['+', 4, ['*', 2.8, ['sqrt', ['coalesce', ['get', 'wv'], 0]]]]);
  A.tip('theme', p => `<b>${p.n}</b> ${num(p.wv)} ${L('Weber', 'weavers')}, ${num(p.wp, 1)} ${L('auf 100 Einwohner', 'per 100 people')}`);
  el.append(h('p', { class: 'hint' }, L('Kreisgröße: Webermeister. Farbe: Weber auf 100 Einwohner.', 'Circle size: master weavers. Colour: weavers per 100 people.')), legend([['unter 1', 'under 1'], ['1–3', '1–3'], ['3–6', '3–6'], ['6–10', '6–10'], ['10–15', '10–15'], ['über 15', 'over 15']].map((t, i) => ({ name: L(...t), color: BLUES[i] }))),
    h('h2', null, L('Die größten Weberorte', 'The largest weaving places')), bars(top.slice(0, 12).map(p => ({ id: p.id, name: p.n, value: p.wv, color: 'var(--c2)' })), { onpick: r => A.openPlace(r.id, { fly: true }) }),
    note(L('Zu den Zahlen', 'About the figures'), L(`Die Ortsartikel nennen zusammen ${num(sum)} Webermeister in ${top.length} Orten. Brückners Landestabelle kommt auf 2245 Weber. [[257#fn2]]`, `The place articles name ${num(sum)} master weavers in ${top.length} places in all. Brückner’s national table gives 2,245 weavers. [[257#fn2]]`)));
}
