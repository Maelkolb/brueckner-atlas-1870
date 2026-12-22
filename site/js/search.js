import { state, L, pick, kindOf } from './ui.js';
import { PLATES } from './plates.js';
const fold = t => t.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let cache = null, lang = null;
export function searchIndex() {
  if (cache && lang === state.lang) return cache;
  const T = state.data, out = [], title = id => pick(PLATES.find(p => p.id === id).title);
  for (const p of state.places) out.push({ label: p.n, sub: `${kindOf(p)}, ${p.lt}`, keys: [p.n], w: p.r / 1000, go: A => A.openPlace(p.id, { fly: true }) });
  for (const p of PLATES) out.push({ label: pick(p.title), sub: L('Karte', 'Map'), keys: p.title, w: -.5, go: A => A.openPlate(p.id) });
  T.flora.forEach((f, i) => out.push({ label: L(f.de || f.la, f.en || f.la), sub: `${f.la}, ${title('plants')}`, keys: [f.de, f.en, f.la], w: 1, go: A => A.openPlate('plants', String(i)) }));
  T.fauna.forEach(f => out.push({ label: L(f.de, f.en), sub: title('animals'), keys: [f.de, f.en, f.la], w: 1, go: A => A.openPlate('animals', f.id) }));
  T.fish.forEach(f => out.push({ label: L(f.de, f.en), sub: title('waters'), keys: [f.de, f.en, f.la, ...f.w.map(c => c[1])], w: 1, go: A => A.openPlate('waters', String(f.no)) }));
  T.works.forEach((w, i) => out.push({ label: w.n, sub: title('works'), keys: [w.n], w: 1.2, go: A => A.openPlate('works', String(i)) }));
  out.forEach(o => { o.f = o.keys.filter(Boolean).map(fold); });
  lang = state.lang;
  return cache = out;
}
export function matches(index, text) {
  const q = fold(text.trim());
  if (!q) return [];
  return index.map(o => { const best = Math.min(...o.f.map(k => k === q ? 0 : k.startsWith(q) ? 1 : new RegExp(`(^|[^a-z])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(k) ? 2 : k.includes(q) ? 3 : 9)); return { o, s: best + o.w * .5 }; }).filter(m => m.s < 8).sort((a, b) => a.s - b.s).map(m => m.o);
}
