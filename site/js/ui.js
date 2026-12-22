export const EDITION = 'https://maelkolb.github.io/Thuringia-digital-edition/seite/';
export const state = { lang: 'de', data: null, places: null, byId: new Map(), sheets: null };
export const L = (de, en) => state.lang === 'de' ? de : en;
export const pick = pair => Array.isArray(pair) ? pair[state.lang === 'de' ? 0 : 1] : pair;
export const own = (row, key = '') => row[key + state.lang] ?? row[key + state.lang[0]] ?? row[key + 'de'] ?? row[key + 'd'];

const NS = 'http://www.w3.org/2000/svg';
function build(node, attrs, kids) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') for (const [a, b] of Object.entries(v)) node.style.setProperty(a, b);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(3)) if (kid != null && kid !== false) node.append(kid);
  return node;
}
export const h = (tag, attrs, ...kids) => build(document.createElement(tag), attrs, kids);
export const s = (tag, attrs, ...kids) => build(document.createElementNS(NS, tag), attrs, kids);

export const num = (v, d = 0) => Number(v).toLocaleString(state.lang === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
export const pageUrl = ref => { const [p, b] = String(ref).split('#'); return `${EDITION}${p}.html${b ? '#' + b : ''}`; };
export const pageLink = ref => `<a class="ref" href="${pageUrl(ref)}" target="_blank" rel="noopener">${L('S.', 'p.')}&nbsp;${String(ref).split('#')[0]}</a>`;
export const rich = text => text.replace(/\[\[([^\]]+)\]\]/g, (_, r) => pageLink(r)).replace(/\*([^*]+)\*/g, '<i>$1</i>');
export const ref = r => h('a', { class: 'ref', href: pageUrl(r), target: '_blank', rel: 'noopener' }, `${L('S.', 'p.')} ${String(r).split('#')[0]}`);

const MONTHS = [['Januar', 'January'], ['Februar', 'February'], ['März', 'March'], ['April', 'April'], ['Mai', 'May'], ['Juni', 'June'], ['Juli', 'July'], ['August', 'August'], ['September', 'September'], ['Oktober', 'October'], ['November', 'November'], ['Dezember', 'December']];
export function dayName(doy) {
  const d = new Date(Date.UTC(1870, 0, 1) + (Math.round(doy) - 1) * 864e5);
  const m = pick(MONTHS[d.getUTCMonth()]);
  return L(`${d.getUTCDate()}. ${m}`, `${d.getUTCDate()} ${m}`);
}
export const monthStart = m => (Date.UTC(1870, m, 1) - Date.UTC(1870, 0, 1)) / 864e5 + 1;
export const monthName = m => pick(MONTHS[m]);

export const KIND = { town: ['Stadt', 'Town'], market: ['Marktflecken', 'Market town'], village: ['Dorf', 'Village'], hamlet: ['Weiler', 'Hamlet'], site: ['Einzelort', 'Single site'], lost: ['Wüstung', 'Deserted village'] };
export const kindOf = p => pick(KIND[p.k]);

export function bars(rows, { max, unit = '', digits = 0, onpick, onhover, picked } = {}) {
  const top = max || Math.max(...rows.map(r => r.value));
  return h('ol', { class: 'bars' }, rows.map(r => {
    const inner = [h('span', { class: 'bar-name' }, r.swatch && h('i', { class: 'swatch', style: { background: r.swatch } }), r.name), h('span', { class: 'bar-track' }, h('i', { style: { width: `${Math.max(r.value / top * 100, .6)}%`, background: r.color || 'var(--c1)' } })), h('span', { class: 'bar-value' }, r.label ?? num(r.value, digits) + unit)];
    const on = onhover ? { onpointerenter: () => onhover(r), onpointerleave: () => onhover(null) } : {};
    return h('li', { class: picked && picked(r) ? 'is-picked' : null }, onpick ? h('button', { type: 'button', 'aria-pressed': picked ? String(!!picked(r)) : null, onclick: () => onpick(r), ...on }, inner) : h('div', on, inner));
  }));
}

export function stack(parts, { label } = {}) {
  const sum = parts.reduce((a, p) => a + p.value, 0);
  return h('div', { class: 'stack', role: 'img', 'aria-label': (label ? label + ': ' : '') + parts.map(p => `${p.name} ${num(p.value / sum * 100)} %`).join(', ') }, parts.map(p => {
    const w = p.value / sum * 100;
    return h('span', { style: { 'flex-grow': w, background: p.color }, title: `${p.name}: ${num(w, 1)} %`, onpointerenter: p.onenter, onpointerleave: p.onleave }, w > 11 ? h('b', { style: { color: p.ink || '#fff' } }, num(w) + ' %') : null);
  }));
}
export const legend = items => h('ul', { class: 'legend' }, items.map(i => h('li', null, h('i', { class: 'swatch ' + (i.shape || ''), style: { '--sw': i.color, background: i.shape === 'ring' ? 'transparent' : i.color } }), i.name)));
export const note = (title, ...paras) => h('details', { class: 'note' }, h('summary', null, title), paras.map(p => h('p', { html: rich(p) })));

export function segmented(options, value, onchange, label) {
  const box = h('div', { class: 'seg', role: 'group', 'aria-label': label });
  const draw = v => box.replaceChildren(...options.map(o => h('button', { type: 'button', 'aria-pressed': String(o.id === v), onclick: () => { draw(o.id); onchange(o.id); } }, o.swatch && h('i', { class: 'swatch', style: { background: o.swatch } }), o.name)));
  draw(value);
  return box;
}

const FRACTION = { '1/2': '½', '1/4': '¼', '3/4': '¾', '1/3': '⅓', '2/3': '⅔', '1/5': '⅕', '2/5': '⅖', '3/5': '⅗', '4/5': '⅘', '1/6': '⅙', '5/6': '⅚', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞' };
export function steppable(svg, ids, move, open) {
  let at = -1; svg.setAttribute('tabindex', '0'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-roledescription', L('Diagramm, mit Pfeiltasten zu durchlaufen', 'chart, step through with the arrow keys'));
  svg.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); at = at < 0 ? (d > 0 ? 0 : ids.length - 1) : (at + d + ids.length) % ids.length; move(ids[at]); }
    else if (e.key === 'Enter' && at >= 0 && open) { e.preventDefault(); open(ids[at]); }
  });
}
export const frac = text => text && text.replace(/(\d )?(?<![\d/])(\d\/\d)(?![\d/])/g, (all, whole, f) => FRACTION[f] ? (whole ? whole.trim() : '') + FRACTION[f] : all);
