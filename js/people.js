import { state, L, h, s, num, bars, stack, legend, note, segmented, ref, own } from './ui.js';
import { C } from './style.js';

const DISTRICTS = ['Gera', 'Schleiz', 'Lobenstein-Ebersdorf'];
const TINT = { Gera: C.madder, Schleiz: C.ochre, 'Lobenstein-Ebersdorf': C.blue };
const VAR = { Gera: 'var(--c1)', Schleiz: 'var(--c3)', 'Lobenstein-Ebersdorf': 'var(--c2)' };

export function people(el, A) {
  A.show('theme'); A.hide('dot'); A.calmBase();
  const T = state.data;
  A.filter('theme', ['>', ['coalesce', ['get', 'inh'], 0], 0]);
  A.paint('theme', { 'circle-color': ['match', ['get', 'lt'], 'Gera', C.madder, 'Schleiz', C.ochre, C.blue], 'circle-opacity': .74, 'circle-stroke-width': 1, 'circle-radius': ['interpolate', ['exponential', 1.6], ['zoom'], 8, ['*', .2, ['sqrt', ['get', 'inh']]], 13, ['*', .78, ['sqrt', ['get', 'inh']]]] });
  A.layout('theme', { 'circle-sort-key': ['-', 0, ['get', 'inh']] });
  A.clear(['*', .2, ['sqrt', ['coalesce', ['get', 'inh'], 0]]], ['*', .78, ['sqrt', ['coalesce', ['get', 'inh'], 0]]]);
  A.tip('theme', p => `<b>${p.n}</b> ${num(p.inh)} ${L('Einwohner', 'people')}`);
  const W = 348, H = 208, x = y => 40 + (y - 1647) / 220 * (W - 116), y = n => 178 - n / 40000 * 160;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': L('Einwohner der drei Landestheile 1647 bis 1867', 'People in the three districts, 1647 to 1867') }), said = h('p', { class: 'said' });
  for (const v of [0, 10000, 20000, 30000]) svg.append(s('line', { x1: 40, x2: W - 74, y1: y(v), y2: y(v), class: 'grid' }), s('text', { x: 34, y: y(v) + 4, 'text-anchor': 'end', class: 'tick' }, num(v)));
  for (const v of [1647, 1700, 1750, 1800, 1833, 1867]) svg.append(s('text', { x: x(v), y: 196, 'text-anchor': 'middle', class: 'tick' }, v));
  const series = DISTRICTS.map(lt => ({ lt, v: T.census.filter(c => c.lt === lt).sort((a, b) => a.y - b.y) }));
  for (const { lt, v } of series) {
    const old = v.filter(c => c.y <= 1833), late = v.filter(c => c.y >= 1833), line = (q, dash) => s('polyline', { points: q.map(c => `${x(c.y)},${y(c.n)}`).join(' '), fill: 'none', stroke: VAR[lt], 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-dasharray': dash }), z = v[v.length - 1];
    svg.append(line(old, '3 4'), line(late), old.map(c => s('circle', { cx: x(c.y), cy: y(c.n), r: 3.5, fill: VAR[lt] })), s('circle', { cx: x(z.y), cy: y(z.n), r: 3.5, fill: VAR[lt] }), s('text', { x: x(1867) + 9, y: y(z.n) + (lt === 'Schleiz' ? -2 : lt === 'Gera' ? 4 : 8), class: 'mark' }, lt === 'Lobenstein-Ebersdorf' ? 'Lobenstein-' : lt), lt === 'Lobenstein-Ebersdorf' && s('text', { x: x(1867) + 9, y: y(z.n) + 21, class: 'mark' }, 'Ebersdorf'));
  }
  const years = [...new Set(T.census.map(c => c.y))].sort((a, b) => a - b), hair = s('line', { y1: 14, y2: 178, class: 'lead', visibility: 'hidden' });
  svg.append(hair);
  const say = yr => { hair.setAttribute('visibility', yr ? 'visible' : 'hidden'); if (yr) { hair.setAttribute('x1', x(yr)); hair.setAttribute('x2', x(yr)); } const q = yr || 1867; said.textContent = `${q}: ` + DISTRICTS.map(lt => T.census.find(c => c.lt === lt && c.y === q)).filter(Boolean).map(c => `${c.lt} ${num(c.n)}`).join(', ') + '.'; };
  svg.addEventListener('pointermove', e => { const b = svg.getBoundingClientRect(), at = 1647 + ((e.clientX - b.left) / b.width * W - 40) / (W - 116) * 220; say(years.reduce((a, q) => Math.abs(q - at) < Math.abs(a - at) ? q : a)); });
  svg.addEventListener('pointerleave', () => say(null)); say(null);
  const kinds = [['Bauern', 'Farmers', 'var(--c4)'], ['Häusler', 'Cottagers', 'var(--c3)'], ['Taglöhner', 'Day labourers', 'var(--c1)'], ['Dienstboten', 'Servants', 'var(--c2)']];
  el.append(svg, said, h('h2', null, L('Bauern, Häusler, Tagelöhner, Gesinde', 'Farmers, cottagers, labourers, servants')), legend(kinds.map(k => ({ name: L(k[0], k[1]), color: k[2] }))),
    h('div', { class: 'stacks' }, DISTRICTS.map(lt => [h('div', { class: 'stack-head' }, h('b', null, lt), h('span', null, num(T.social.filter(q => q.lt === lt).reduce((a, q) => a + q.n, 0)))), stack(kinds.map(k => ({ name: L(k[0], k[1]), value: T.social.find(q => q.lt === lt && q.de === k[0]).n, color: k[2] })), { label: lt })])),
    note(L('Zu den Zahlen', 'About the figures'), L('Die Kreise zeigen die Einwohner jedes Ortes nach der Zählung vom 3. Dezember 1867. Zwischen 1647 und 1833 gibt Brückner nur einzelne Zahlen, deshalb die gestrichelte Linie. [[92#b1]]', 'The circles show the people of each place at the census of 3 December 1867. Between 1647 and 1833 Brückner gives only scattered figures, hence the dashed line. [[92#b1]]'), L('Bauern, Häusler und Gesinde sind aus den Ortsartikeln zusammengezählt, die nicht überall alle Gruppen nennen.', 'Farmers, cottagers and servants are added up from the place articles, which do not always name every group.')));
}

export function roads(el, A) {
  A.show('road', 'lane', 'rail', 'rail-tie', 'rail-new', 'theme'); A.hide('dot'); A.calmBase();
  const list = state.places.filter(p => p.mk).sort((a, b) => b.mk - a.mk || b.inh - a.inh);
  A.filter('theme', ['>', ['coalesce', ['get', 'mk'], 0], 0]);
  A.paint('theme', { 'circle-color': C.ochre, 'circle-radius': ['interpolate', ['exponential', 1.6], ['zoom'], 8, ['*', 2.1, ['sqrt', ['get', 'mk']]], 13, ['*', 5.5, ['sqrt', ['get', 'mk']]]] });
  A.clear(['*', 2.1, ['sqrt', ['coalesce', ['get', 'mk'], 0]]], ['*', 5.5, ['sqrt', ['coalesce', ['get', 'mk'], 0]]]);
  A.tip('theme', p => `<b>${p.n}</b> ${num(p.mk)} ${L(p.mk === 1 ? 'Jahrmarkt' : 'Jahrmärkte', p.mk === 1 ? 'fair a year' : 'fairs a year')}`);
  A.tip('road', () => L('Kunststraße', 'Metalled road')); A.tip('lane', () => L('Gemeindeweg', 'Parish road')); A.tip('rail', p => `<b>${p.k === 'wg' ? 'Weißenfels–Gera' : 'Gößnitz–Gera'}</b> ${L('seit', 'since')} ${p.year}`); A.tip('rail-new', () => L('Gera–Eichicht, im Bau', 'Gera–Eichicht, under construction'));
  const row = (cls, text) => h('li', null, h('i', { class: `line ${cls}` }), text);
  el.append(h('ul', { class: 'legend' }, row('road', L('Kunststraße', 'Metalled road')), row('rail', L('Eisenbahn', 'Railway')), row('rail new', L('Bahn im Bau', 'Railway being built')), h('li', null, h('i', { class: 'swatch round', style: { background: C.ochre } }), L('Jahrmarkt', 'Fair'))),
    h('dl', { class: 'dates' }, [['19. März 1859', '19 March 1859', L('Weißenfels–Gera eröffnet', 'Weißenfels–Gera opened')], ['27. Dezember 1865', '27 December 1865', L('Gößnitz–Gera über Ronneburg eröffnet', 'Gößnitz–Gera via Ronneburg opened')], ['4. Dezember 1867', '4 December 1867', L('Vertrag über die Bahn von Gera nach Eichicht', 'Treaty for the railway from Gera to Eichicht')]].map(([de, en, t]) => [h('dt', null, L(de, en)), h('dd', null, t)]), h('dd', null, ref('262#b4'))),
    h('h2', null, L('Jahrmärkte im Jahr', 'Fairs in a year')), bars(list.map(p => ({ id: p.id, name: p.n, value: p.mk, color: 'var(--c3)' })), { onpick: r => A.openPlace(r.id, { fly: true }) }),
    note(L('Zu Straßen und Bahnen', 'About roads and railways'), L('Die Straßen sind von den Messtischblättern übertragen und auf die Kunststraßen eingestellt, die Brückner in den Ortsartikeln nennt. Der Verlauf der Bahnen folgt den Blättern.', 'The roads were taken from the survey sheets and reduced to the metalled roads Brückner names in his articles. The railway lines follow the sheets.')));
}

export function parish(el, A) {
  A.show('way', 'theme'); A.hide('dot'); A.calmBase();
  const T = state.data, all = state.places.filter(p => p.k !== 'lost');
  A.filter('theme', ['any', ['has', 'ch'], ['==', ['get', 'sc'], 'own']]);
  A.paint('theme', { 'circle-color': ['case', ['==', ['get', 'sc'], 'own'], C.blue, '#F6F7F5'], 'circle-stroke-color': ['case', ['has', 'ch'], C.madder, '#F6F7F5'], 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 8, ['case', ['has', 'ch'], 1.6, .8], 13, ['case', ['has', 'ch'], 4, 1.5]], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 3, 13, 9] });
  A.tip('theme', p => `<b>${p.n}</b> ${[p.ch && L('Kirche', 'church'), p.sc === 'own' && L('Schule', 'school')].filter(Boolean).join(L(' und ', ' and '))}${p.pu ? `, ${num(p.pu)} ${L('Schüler', 'pupils')}` : ''}`);
  A.tip('way', p => { const a = state.byId.get(p.a), b = state.byId.get(p.b); return `${a?.n || p.a} ${L('geht zur Schule nach', 'goes to school at')} <b>${b?.n || p.b}</b>`; });
  const share = lt => { const v = all.filter(p => p.lt === lt && p.sc); return [v.filter(p => p.sc === 'own').length, v.length]; };
  const rows = T.schools.filter(r => r.pupils_per_teacher).sort((a, b) => b.pupils_per_teacher - a.pupils_per_teacher);
  const short = r => own(r, 'name_').replace('Volksschulen ', '').replace('Elementary schools, ', '').replace('Lobenstein-Ebersdorf', 'Lobenstein-Eb.');
  el.append(h('ul', { class: 'legend' }, h('li', null, h('i', { class: 'swatch round school' }), L('Schule', 'School')), h('li', null, h('i', { class: 'swatch round church' }), L('Kirche', 'Church')), h('li', null, h('i', { class: 'swatch round both' }), L('beides', 'Both')), h('li', null, h('i', { class: 'line way' }), L('Schulweg', 'Way to school'))),
    h('h2', null, L('Orte mit eigener Schule', 'Places with a school of their own')), bars(DISTRICTS.map(lt => { const [a, b] = share(lt); return { name: lt, value: a / b * 100, label: L(`${a} von ${b}`, `${a} of ${b}`), color: 'var(--c2)' }; }), { max: 100 }),
    h('h2', null, L('Schüler auf einen Lehrer', 'Pupils per teacher')), bars(rows.map(r => ({ name: short(r), value: r.pupils_per_teacher, label: num(r.pupils_per_teacher), color: 'var(--ink3)' }))), h('p', { class: 'hint' }, ref('298'), ' ', ref('300#b6')),
    note(L('Zu Kirchen und Schulwegen', 'About churches and ways to school'), L('Eine Linie verbindet jeden Ort ohne Schule mit dem Schulort, den sein Artikel nennt; sie zeigt die Richtung, nicht den Weg. Einige Kinder gingen über die Grenze.', 'A line joins every place without a school to the one its article names. It shows the direction, not the path. Some children crossed the border.'), L('Kirchen stehen auf der Karte, wo der Ortsartikel eine beschreibt, das sind 96. Brückners Gesamtzahl ist 102. [[294#b6]]', 'Churches appear where the place article describes one, 96 in all. Brückner’s total is 102. [[294#b6]]')));
}

const AGE = [[1072, 1200, '#5C2A20', 'vor 1200', 'before 1200'], [1200, 1300, '#A8323F', '1200–1299', '1200–1299'], [1300, 1400, '#C98A2B', '1300–1399', '1300–1399'], [1400, 1600, '#7FA08B', '1400–1599', '1400–1599'], [1600, 1871, '#5F86A6', 'ab 1600', '1600 and later']];
export function names(el, A) {
  A.show('theme', 'lost'); A.hide('dot'); A.calmBase();
  const dated = state.places.filter(p => p.y && p.k !== 'lost'), gone = state.data.lostlist, W = 348, x = v => 4 + (v - 1050) / 820 * (W - 8), tint = v => AGE.find(a => v < a[1])[2];
  let year = Number(A.sel) || 1870;
  const cols = new Map(), dots = [];
  for (const p of [...dated].sort((a, b) => a.y - b.y)) { const c = Math.floor((p.y - 1050) / 14); const k = cols.get(c) || 0; cols.set(c, k + 1); dots.push([p, c, k]); }
  const deep = Math.max(...cols.values()), H = deep * 6.4 + 56, base = H - 24;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart drag', role: 'img', 'aria-label': L('Erste Nennung der Orte', 'First mention of places') });
  svg.append(s('line', { x1: 0, x2: W, y1: base + 4, y2: base + 4, class: 'grid' }));
  for (const v of [1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800]) svg.append(s('text', { x: x(v), y: H - 5, 'text-anchor': 'middle', class: 'tick' }, v));
  const marks = dots.map(([p, c, k]) => { const m = s('circle', { cx: x(1050 + c * 14 + 7), cy: base - k * 6.4, r: 2.8, fill: tint(p.y), class: 'dot' }, s('title', null, `${p.n}, ${p.y}`)); svg.append(m); return [p, m]; });
  for (const [v, text, a, dx] of [[1348, L('1333, 1364 Langenberg gekauft', '1333, 1364 Langenberg bought'), 'middle', -40], [1533, L('1533 Kirchenvisitation', '1533 church visitation'), 'start', -14]]) { const c = Math.floor((v - 1050) / 14), top = base - Math.max(cols.get(c) || 0, cols.get(c - 1) || 0, cols.get(c + 1) || 0) * 6.4; svg.append(s('text', { x: x(v) + dx, y: top - 5, 'text-anchor': a, class: 'mark' }, text)); }
  const now = s('g', { class: 'now' }, s('line', { y1: 2, y2: base + 4 })); svg.append(now);
  const slider = h('input', { type: 'range', min: 1072, max: 1870, class: 'time', value: year, 'aria-label': L('Jahr', 'Year') }), said = h('p', { class: 'said' }), box = h('div');
  const draw = () => {
    now.setAttribute('transform', `translate(${x(year)} 0)`);
    marks.forEach(([p, m]) => m.classList.toggle('is-off', p.y > year));
    const n = dated.filter(p => p.y <= year), last = [...n].sort((a, b) => b.y - a.y)[0];
    said.textContent = L(`Bis ${year} nennen die Urkunden ${num(n.length)} der heutigen Orte, zuletzt ${last.n} (${last.y}).`, `By ${year} the records name ${num(n.length)} of today’s places, most recently ${last.n} (${last.y}).`);
    A.filter('theme', ['any', ['==', ['get', 'k'], 'lost'], ['<=', ['coalesce', ['get', 'y'], 9999], year]]);
  };
  A.paint('theme', { 'circle-color': ['case', ['==', ['get', 'k'], 'lost'], 'rgba(243,245,242,.75)', ['step', ['coalesce', ['get', 'y'], 1870], AGE[0][2], 1200, AGE[1][2], 1300, AGE[2][2], 1400, AGE[3][2], 1600, AGE[4][2]]], 'circle-stroke-color': ['case', ['==', ['get', 'k'], 'lost'], C.madder, '#F6F7F5'], 'circle-stroke-width': ['case', ['==', ['get', 'k'], 'lost'], 1.8, 1.2], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 3.6, 13, 10] });
  A.tip('theme', p => p.k === 'lost' ? `<b>${p.n}</b> ${L('wüst', 'deserted')}` : `<b>${p.n}</b> ${L('zuerst genannt', 'first named')} ${p.y}`);
  slider.oninput = () => { year = Number(slider.value); draw(); };
  slider.onchange = () => A.select(year === 1870 ? null : String(year));
  box.append(h('h2', null, L('Wüstungen', 'Deserted villages')), h('ul', { class: 'items dated' }, [...gone].sort((a, b) => a.n.localeCompare(b.n)).map(g => h('li', null, g.id && state.byId.has(g.id) ? h('button', { type: 'button', onclick: () => A.openPlace(g.id, { fly: true }) }, g.n, g.y && h('small', null, g.y)) : h('span', { class: 'still' }, g.n, g.y && h('small', null, g.y), ref(g.pg))))));
  draw();
  el.append(legend(AGE.map(a => ({ name: L(a[3], a[4]), color: a[2] })).concat([{ name: L('Wüstung', 'Deserted'), color: C.madder, shape: 'ring' }])), slider, svg, said, box,
    note(L('Zu den Jahreszahlen', 'About the dates'), L('Es zählt das früheste Jahr, das Brückner im Ortsartikel mit einer Urkunde verbindet. Ein Ort kann also viel älter sein als sein Punkt. Vier Wüstungen ohne Lageangabe fehlen auf der Karte.', 'What counts is the earliest year Brückner ties to a document in his article, so a place may be far older than its dot. Four deserted villages without a stated position are not on the map.')));
}

const TALES = { hunt: ['Das wilde Heer', 'The Wild Hunt'], rider: ['Reiter und Männer ohne Kopf', 'Headless riders and men'], witch: ['Hexentiere', 'Witches’ animals'], gold: ['Vergrabene Schätze', 'Buried treasure'], abbey: ['Klöster, die es nie gab', 'Monasteries that never were'], lady: ['Weiße Frauen', 'White ladies'], sorcerer: ['Zauberer', 'Sorcerers'], wisp: ['Irrlichter', 'Will-o’-the-wisps'] };
export function legends(el, A) {
  A.show('theme', 'pin'); A.hide('dot'); A.calmBase();
  const T = state.data, box = h('div'), at = i => state.byId.get(T.legends[i].id).c;
  let kind = TALES[A.sel] ? A.sel : null, on = A.sel != null && T.legends[A.sel] ? Number(A.sel) : null;
  A.paint('theme', { 'circle-color': '#5B4B7A', 'circle-opacity': .5, 'circle-stroke-width': .8, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 3, 13, 9] });
  const told = () => T.legends.map((q, i) => i).filter(i => !kind || T.legends[i].k === kind);
  const draw = () => {
    A.filter('theme', kind ? ['in', kind, ['coalesce', ['get', 'lg'], ['literal', []]]] : ['has', 'lg']);
    A.paint('theme', { 'circle-opacity': kind ? .85 : .45 });
    A.pins(told().map(i => ({ id: i, n: L(T.legends[i].de, T.legends[i].en), c: at(i), pick: i === on })));
    A.paint('pin', { 'circle-color': C.madder, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, ['case', ['get', 'pick'], 7, 4.5], 13, ['case', ['get', 'pick'], 14, 10]], 'circle-stroke-color': ['case', ['get', 'pick'], '#1F2A3A', '#F6F7F5'], 'circle-stroke-width': ['case', ['get', 'pick'], 2.5, 1.3] });
    box.replaceChildren(h('h2', null, L('Was wo umgeht', 'What haunts where')), bars(Object.entries(TALES).map(([k, t]) => ({ id: k, name: L(...t), value: state.places.filter(p => (p.lg || []).includes(k)).length, color: '#7B6AA0' })).sort((a, b) => b.value - a.value), { onpick: r => { kind = kind === r.id ? null : r.id; on = null; A.select(kind); draw(); }, picked: r => r.id === kind }),
      h('h2', null, kind ? L(...TALES[kind]) : L('Erzählt wird', 'The stories')), h('ul', { class: 'items tales' }, told().map(i => { const q = T.legends[i]; return h('li', { 'data-i': i, class: i === on ? 'is-picked' : null }, h('button', { type: 'button', 'aria-expanded': String(i === on), onclick: () => choose(i) }, L(q.de, q.en), h('small', null, state.byId.get(q.id).n)), i === on && h('blockquote', null, h('p', { lang: 'de' }, q.q), state.lang === 'en' && h('p', { class: 'said' }, q.t), ref(q.pg))); })));
  };
  const choose = i => { on = on === i ? null : i; A.select(on == null ? kind : String(on)); draw(); if (on != null) A.fly(at(on), 11.8); };
  A.tip('pin', p => `<b>${p.n}</b>`);
  A.click('pin', p => { if (on !== p.id) { on = p.id; A.select(String(on)); draw(); } box.querySelector(`[data-i="${p.id}"]`)?.scrollIntoView({ block: 'center', behavior: A.calm.matches ? 'auto' : 'smooth' }); });
  A.tip('theme', p => { const lg = typeof p.lg === 'string' ? JSON.parse(p.lg) : p.lg; return `<b>${p.n}</b> ${lg.map(k => L(...TALES[k])).join(', ')}`; });
  draw();
  el.append(box, note(L('Zu den Sagen', 'About the legends'), L('Violett sind die Orte, die Brückner in seinen acht Aufzählungen nennt. Rot sind Sagen, die er mit ein paar Worten erzählt; der Punkt sitzt beim Dorf, nicht an der Spukstelle selbst. [[202#b2]]', 'Violet marks the places Brückner lists under eight kinds of legend. Red marks stories he tells in a few words; the dot sits on the village, not on the haunted spot itself. [[202#b2]]')));
  if (on != null) A.locate([at(on)], 11.8);
}

export function speech(el, A) {
  A.show('pin'); A.hide('dot');
  const T = state.data, spots = T.sower.map(v => ({ ...v, c: state.byId.get(v.id).c })), box = h('div', { class: 'speech' });
  let on = spots.some(v => v.id === A.sel) ? A.sel : 'gera';
  const letter = said => { for (const id of ['village', 'market', 'town']) A.layout(id, { 'text-field': said ? ['coalesce', ['get', 'di'], ['get', 'n']] : ['get', 'n'] }); };
  letter(true); A.layout('village', { 'text-font': ['Serif Italic'] });
  const standard = L('Der Herr sprach im Gleichnis: Es ging ein Sämann aus, zu säen. Und als er säte, fiel etliches an den Weg …', 'A sower went out to sow, and as he sowed, some fell by the wayside …');
  const draw = () => {
    A.pins(spots.map(v => ({ id: v.id, n: own(v), c: v.c, pick: v.id === on })));
    A.paint('pin', { 'circle-color': ['case', ['get', 'pick'], C.madder, '#F6F7F5'], 'circle-stroke-color': C.madder, 'circle-stroke-width': 2.5, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, ['case', ['get', 'pick'], 8, 6], 13, ['case', ['get', 'pick'], 14, 10]] });
    const v = spots.find(q => q.id === on);
    box.replaceChildren(h('div', { class: 'voices', role: 'group', 'aria-label': L('Mundarten', 'Dialects') }, spots.map(q => h('button', { type: 'button', 'aria-pressed': String(q.id === on), onclick: () => choose(q.id) }, own(q)))), h('blockquote', { class: 'voice', lang: 'de' }, v.t), h('p', { class: 'hint' }, standard, ' ', ref(v.pg)));
  };
  const choose = id => { on = id; A.select(id); draw(); };
  A.tip('pin', p => `<b>${p.n}</b>`); A.click('pin', p => choose(p.id));
  draw(); el.append(segmented([{ id: 1, name: L('Ortsnamen, wie man sie spricht', 'Names as spoken') }, { id: 0, name: L('wie man sie schreibt', 'as written') }], 1, v => { letter(v); A.layout('village', { 'text-font': [v ? 'Serif Italic' : 'Serif'] }); }, L('Schreibung der Ortsnamen', 'Lettering of place names')), h('h2', null, L('Das Gleichnis vom Sämann', 'The parable of the sower')), box);
}
