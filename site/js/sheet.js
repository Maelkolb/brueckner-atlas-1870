import { state, L, h, num, ref, own, kindOf, bars, frac } from './ui.js';

const near = (a, b) => Math.hypot((a[0] - b[0]) * 70.4, (a[1] - b[1]) * 111.2);
const fold = (title, ...kids) => { const list = kids.flat().filter(Boolean); return list.length ? h('section', null, h('h2', null, title), list) : null; };
const fair = v => num(v, v % 1 ? 1 : 0);

export function placeSheet(p, q, A) {
  const T = state.data, fact = (name, value) => value == null || value === '' || value === false ? null : [h('dt', null, name), h('dd', null, value)];
  const rent = p.rm == null ? null : (p.rl === p.rh ? fair(p.rl) : `${fair(p.rl)}–${fair(p.rh)}`) + L(' Taler je Morgen', ' thalers a Morgen');
  const height = p.ft ? `${num(p.fl && p.fl !== p.fh ? p.fl : p.ft)}${p.fl && p.fl !== p.fh ? `–${num(p.fh)}` : ''} ${L('Fuß', 'feet')}` : null;
  const school = p.sc === 'own' ? L('im Ort', 'in the village') + (p.pu ? `, ${num(p.pu)} ${L('Schüler', 'pupils')}` : '') : p.sp && state.byId.has(p.sp) ? h('button', { type: 'button', class: 'text', onclick: () => A.openPlace(p.sp, { fly: true }) }, state.byId.get(p.sp).n) : null;
  const crafts = (q.cr || []).filter(c => c[2]).concat(p.wv && !(q.cr || []).some(c => /^Weber/.test(c[0])) ? [['Weber', 'weavers', p.wv]] : []).sort((a, b) => b[2] - a[2]);
  const beasts = [['Rinder', 'Cattle', p.ca], ['Schafe', 'Sheep', p.sh], ['Schweine', 'Pigs', q.pig], ['Ziegen', 'Goats', p.go], ['Pferde', 'Horses', p.ho], ['Bienenstöcke', 'Beehives', q.bee]].filter(b => b[2]);
  const here = Object.entries(T.localities).filter(([, l]) => l.id === p.id || near(l.c, p.c) < 1.6).map(([k]) => k);
  const flora = T.flora.map((f, i) => ({ f, i })).filter(({ f }) => f.at.some(k => here.includes(k)));
  const fauna = T.fauna.filter(f => f.at.some(k => here.includes(k)));
  const works = T.works.map((w, i) => ({ w, i })).filter(({ w }) => near(w.c, p.c) < 1.8);
  const tales = T.legends.map((g, i) => ({ g, i })).filter(({ g }) => g.id === p.id);
  const go = (plate, sel, text) => h('li', null, h('button', { type: 'button', class: 'text', onclick: () => A.openPlate(plate, String(sel)) }, text));
  const spoken = q.dia && h('p', { class: 'spoken' }, L('gesprochen ', 'spoken '), h('i', { lang: 'de' }, q.dia));
  return h('div', null,
    h('h1', null, p.n), h('p', { class: 'where' }, L(`${kindOf(p)} im Landestheil ${p.lt}`, `${kindOf(p)}, district of ${p.lt}`)), spoken,
    q.loc && h('p', { class: 'loc', lang: 'de' }, h('q', null, frac(q.loc))),
    h('dl', { class: 'facts' },
      fact(L('Einwohner 1867', 'People in 1867'), p.inh && num(p.inh)), fact(L('Häuser', 'Houses'), p.hs && num(p.hs)), fact(L('Höhe', 'Height'), height), fact(L('Zuerst genannt', 'First named'), p.y),
      fact(L('Flur', 'Land'), p.fm && `${num(p.fm)} Morgen`), fact(L('Boden', 'Soil'), q.soil && h('span', { lang: 'de', class: 'word' }, frac(q.soil))), fact(L('Pacht', 'Rent'), rent), fact(L('Schule', 'School'), school), fact(L('Pfarrei', 'Parish'), q.par), fact(L('Jahrmärkte', 'Fairs'), p.mk && num(p.mk))),
    h('p', { class: 'summary' }, frac(own(q)), ' ', ref(p.pg)),
    fold(L('Vieh', 'Livestock'), beasts.length && bars(beasts.map(b => ({ name: L(b[0], b[1]), value: b[2], color: 'var(--ink3)' })))),
    fold(L('Handwerk', 'Crafts'), crafts.length && h('p', { class: 'run' }, crafts.map((c, i) => [i ? ', ' : '', h('b', null, num(c[2])), ` ${L(c[0], c[1])}`]))),
    fold(L('Bauten und Einrichtungen', 'Buildings and institutions'), q.fac?.length && h('p', { class: 'run', lang: 'de' }, q.fac.join(', '))),
    fold(L('Pflanzen und Tiere', 'Plants and animals'), (flora.length + fauna.length) > 0 && h('ul', { class: 'inline' }, flora.map(({ f, i }) => go('plants', i, L(f.de, f.en) || f.la)), fauna.map(f => go('animals', f.id, L(f.de, f.en))))),
    fold(L('Gruben und Werke', 'Mines and works'), works.length > 0 && h('ul', { class: 'inline' }, works.map(({ w, i }) => go('works', i, w.n)))),
    fold(L('Sagen', 'Legends'), tales.length > 0 && h('ul', { class: 'inline' }, tales.map(({ g, i }) => go('legends', i, L(g.de, g.en))))),
    fold(L('Jahre', 'Years'), q.ev?.length && h('dl', { class: 'years' }, q.ev.filter(e => e[1]).map(e => [h('dt', null, e[0] ?? ''), h('dd', null, frac(L(e[1], e[2] || e[1])))]))),
    fold(L('Der Name in den Urkunden', 'The name in the records'), q.hf?.length && h('p', { class: 'run', lang: 'de' }, q.hf.filter(f => f[0]).map((f, i) => [i ? ', ' : '', h('i', null, f[0]), f[1] ? ` ${f[1]}` : '']))),
    fold(L('Gemeindekasse', 'Parish purse'), q.fin && h('p', { class: 'run', lang: 'de' }, h('q', null, frac(q.fin)))));
}
