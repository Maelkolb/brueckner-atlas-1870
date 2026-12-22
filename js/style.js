export const PAPER = '#F0F2EF';
export const INK = '#1F2A3A';
export const C = { madder: '#A8323F', blue: '#3C63A6', ochre: '#B87A0A', green: '#008C78', water: '#3F7391', quiet: '#7C8794' };

export const ROCKS = {
  grauwacke: '#B9BFB4', schiefer: '#8FA5B4', kieselschiefer: '#4F5D73', gruenstein: '#5F9468', kalk: '#7FB2CF', gneis: '#D98E96',
  rotliegend: '#B4574A', zechstein: '#D7B24C', buntsandstein: '#DFA277', braunkohle: '#8A6A4A', alluvium: '#E9E2B4',
};

const box = [11.25, 50.30, 12.32, 51.06];
const abs = p => new URL(p, document.baseURI).href;
const tiles = (dir, z) => decodeURI(abs(`tiles/${dir}/{z}/{x}/{y}.webp`));
const geo = (file, extra = {}) => ({ type: 'geojson', data: abs(`data/${file}.json`), ...extra });
const byZoom = (...stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];
const halo = { 'text-halo-color': 'rgba(246,247,245,.92)', 'text-halo-width': 1.7, 'text-halo-blur': .3 };

const word = (id, filter, size, extra = {}, paint = {}) => ({
  id, type: 'symbol', source: 'places', filter,
  layout: { 'text-field': ['get', 'n'], 'text-font': ['Serif'], 'text-size': size, 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': .45, 'text-justify': 'auto', 'symbol-sort-key': ['get', 'r'], 'text-padding': 3, ...extra },
  paint: { 'text-color': INK, ...halo, ...paint },
});

export const style = {
  version: 8,
  glyphs: decodeURI(abs('glyphs/{fontstack}/{range}.pbf')),
  sources: {
    base: { type: 'raster', tiles: [tiles('base')], tileSize: 512, minzoom: 8, maxzoom: 13, bounds: box },
    fine: { type: 'raster', tiles: [tiles('base')], tileSize: 512, minzoom: 14, maxzoom: 14, bounds: [11.40, 50.355, 12.285, 51.005] },
    alt: { type: 'raster-dem', tiles: [tiles('alt')], tileSize: 512, minzoom: 8, maxzoom: 12, encoding: 'terrarium', bounds: [11.46, 50.37, 12.22, 50.98] },
    land: geo('land'), veil: geo('veil', { tolerance: .2 }), parishes: geo('parishes', { promoteId: 'id' }), waters: geo('waters'), ponds: geo('ponds'), woods: geo('woods'), meadows: geo('meadows'),
    roads: geo('roads'), rails: geo('rails'), geology: geo('geology', { promoteId: 'k' }), houses: geo('houses'), names: geo('names'), places: geo('places', { promoteId: 'id' }), ways: geo('ways'), dots: geo('dots'),
    pins: { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, promoteId: 'id' },
  },
  layers: [
    { id: 'paper', type: 'background', paint: { 'background-color': PAPER } },
    { id: 'base', type: 'raster', source: 'base', paint: { 'raster-fade-duration': 150 } },
    { id: 'fine', type: 'raster', source: 'fine', minzoom: 13, paint: { 'raster-fade-duration': 150 } },
    { id: 'veil', type: 'fill', source: 'veil', layout: { visibility: 'none' }, paint: { 'fill-color': '#121A24', 'fill-opacity': .87, 'fill-antialias': false } },
    { id: 'tint', type: 'color-relief', source: 'alt', layout: { visibility: 'none' }, paint: { 'color-relief-color': ['interpolate', ['linear'], ['elevation'], 0, 'rgba(0,0,0,0)', 800, 'rgba(0,0,0,0)'] } },
    { id: 'rock', type: 'fill', source: 'geology', layout: { visibility: 'none' }, paint: { 'fill-color': ['match', ['get', 'k'], ...Object.entries(ROCKS).flat(), '#ccc'], 'fill-opacity': .72 } },
    { id: 'rock-line', type: 'line', source: 'geology', layout: { visibility: 'none' }, paint: { 'line-color': '#4A5260', 'line-width': byZoom(9, .25, 13, .9), 'line-opacity': .6 } },
    { id: 'district', type: 'fill', source: 'land', filter: ['==', ['get', 'k'], 'lt'], layout: { visibility: 'none' }, paint: { 'fill-color': ['match', ['get', 'name'], 'Gera', C.madder, 'Schleiz', C.ochre, C.blue], 'fill-opacity': .22 } },
    { id: 'field', type: 'fill', source: 'land', filter: ['==', ['get', 'k'], 'land'], layout: { visibility: 'none' }, paint: { 'fill-color': '#EBDDA6', 'fill-opacity': .8 } },
    { id: 'lots', type: 'fill', source: 'parishes', layout: { visibility: 'none' }, paint: { 'fill-color': 'rgba(0,0,0,0)', 'fill-opacity': .78 } },
    { id: 'meadow', type: 'fill', source: 'meadows', layout: { visibility: 'none' }, paint: { 'fill-color': '#A9CC86', 'fill-opacity': .85 } },
    { id: 'wood', type: 'fill', source: 'woods', layout: { visibility: 'none' }, paint: { 'fill-color': '#3F6E54', 'fill-opacity': .7 } },
    { id: 'lots-line', type: 'line', source: 'parishes', layout: { visibility: 'none' }, paint: { 'line-color': '#5B6470', 'line-width': byZoom(9, .3, 13, 1), 'line-opacity': .55 } },
    { id: 'lot', type: 'line', source: 'parishes', filter: ['==', ['get', 'id'], '-'], layout: { 'line-join': 'round' }, paint: { 'line-color': INK, 'line-width': byZoom(8, 1.4, 13, 2.6) } },
    { id: 'house', type: 'fill', source: 'houses', minzoom: 13.2, paint: { 'fill-color': ['match', ['get', 'k'], 'block', '#C98872', '#8E4A3E'], 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13.2, 0, 14, .85] } },
    { id: 'pond', type: 'fill', source: 'ponds', paint: { 'fill-color': C.water, 'fill-opacity': .95 } },
    { id: 'pond-edge', type: 'line', source: 'ponds', paint: { 'line-color': C.water, 'line-width': byZoom(8, .4, 12, 1), 'line-opacity': .9 } },
    { id: 'stream', type: 'line', source: 'waters', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.water, 'line-width': byZoom(8, ['*', .42, ['get', 'w']], 13, ['+', .3, ['*', 1.7, ['get', 'w']]]), 'line-opacity': ['interpolate', ['linear'], ['zoom'], 9.4, ['match', ['get', 'w'], 1, 0, 2, .6, .85], 11, ['match', ['get', 'w'], 1, .75, .9]] } },
    { id: 'edge-glow', type: 'line', source: 'land', filter: ['==', ['get', 'k'], 'land'], layout: { 'line-join': 'round' }, paint: { 'line-color': C.madder, 'line-width': byZoom(8, 4, 13, 16), 'line-offset': byZoom(8, -2, 13, -8), 'line-blur': byZoom(8, 2.5, 13, 9), 'line-opacity': .33 } },
    { id: 'edge', type: 'line', source: 'land', filter: ['==', ['get', 'k'], 'land'], layout: { 'line-join': 'round' }, paint: { 'line-color': C.madder, 'line-width': byZoom(8, .8, 13, 2) } },
    { id: 'inner', type: 'line', source: 'land', filter: ['==', ['get', 'k'], 'inner'], layout: { 'line-join': 'round' }, paint: { 'line-color': C.madder, 'line-width': byZoom(8, .7, 13, 1.6), 'line-dasharray': [4, 2.5], 'line-opacity': .7 } },
    { id: 'road', type: 'line', source: 'roads', filter: ['==', ['get', 'k'], 'main'], layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#7A3F22', 'line-width': byZoom(8, 1, 13, 3.6) } },
    { id: 'lane', type: 'line', source: 'roads', filter: ['==', ['get', 'k'], 'minor'], minzoom: 10, layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#7A3F22', 'line-width': byZoom(10, .4, 13, 1.2), 'line-opacity': .7 } },
    { id: 'rail', type: 'line', source: 'rails', filter: ['==', ['get', 'open'], true], layout: { visibility: 'none' }, paint: { 'line-color': INK, 'line-width': byZoom(8, 2.4, 13, 5.5) } },
    { id: 'rail-tie', type: 'line', source: 'rails', filter: ['==', ['get', 'open'], true], layout: { visibility: 'none' }, paint: { 'line-color': '#F6F7F5', 'line-width': byZoom(8, 1.1, 13, 3), 'line-dasharray': [4, 4] } },
    { id: 'rail-new', type: 'line', source: 'rails', filter: ['!=', ['get', 'open'], true], layout: { visibility: 'none' }, paint: { 'line-color': INK, 'line-width': byZoom(8, 1.4, 13, 3.4), 'line-dasharray': [2.2, 1.8] } },
    { id: 'way', type: 'line', source: 'ways', layout: { visibility: 'none', 'line-cap': 'round' }, paint: { 'line-color': C.blue, 'line-width': byZoom(8, 1.1, 13, 3) } },
    { id: 'beast', type: 'circle', source: 'dots', layout: { visibility: 'none' }, paint: { 'circle-radius': byZoom(8, 1, 10, 1.8, 13, 5), 'circle-color': ['match', ['get', 'k'], 'ca', C.madder, 'sh', C.blue, 'go', C.ochre, C.green], 'circle-opacity': .9 } },
    { id: 'dot', type: 'circle', source: 'places', filter: ['!=', ['get', 'k'], 'lost'], minzoom: 9.6, maxzoom: 13.6, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 9.6, 1.3, 13, 2.8], 'circle-color': INK, 'circle-stroke-color': 'rgba(243,245,242,.9)', 'circle-stroke-width': 1 } },
    { id: 'theme', type: 'circle', source: 'places', layout: { visibility: 'none' }, paint: { 'circle-radius': 5, 'circle-color': C.madder, 'circle-stroke-color': '#F6F7F5', 'circle-stroke-width': 1.2 } },
    { id: 'pin', type: 'circle', source: 'pins', layout: { visibility: 'none' }, paint: { 'circle-radius': 6, 'circle-color': C.madder, 'circle-stroke-color': '#F6F7F5', 'circle-stroke-width': 1.5 } },
    { id: 'chosen', type: 'circle', source: 'places', filter: ['==', ['get', 'id'], '-'], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 9, 13, 16], 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': INK, 'circle-stroke-width': 2 } },
    { id: 'brook', type: 'symbol', source: 'waters', filter: ['has', 'name'], minzoom: 9, layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['Serif Italic'], 'text-size': byZoom(9, ['match', ['get', 'w'], 3, 13, 2, 11.5, 0], 11, ['match', ['get', 'w'], 3, 16, 2, 14, 1, 12, 0], 14, ['match', ['get', 'w'], 3, 21, 2, 18, 15]), 'text-letter-spacing': .06, 'text-offset': [0, -.55], 'text-max-angle': 32, 'symbol-spacing': 420 }, paint: { 'text-color': '#2F6380', ...halo } },
    { id: 'state', type: 'symbol', source: 'names', filter: ['==', ['get', 'k'], 'state'], maxzoom: 12, layout: { 'text-field': ['get', 'n'], 'text-font': ['Serif Italic'], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 13, 11, 20], 'text-letter-spacing': .08, 'text-max-width': 8, 'text-padding': 6 }, paint: { 'text-color': '#5F6C7A', ...halo, 'text-halo-width': 1.2 } },
    { id: 'abroad', type: 'symbol', source: 'names', filter: ['==', ['get', 'k'], 'town'], minzoom: 9.3, layout: { 'text-field': ['get', 'n'], 'text-font': ['Serif'], 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 11, 13, 15], 'text-padding': 4 }, paint: { 'text-color': '#5F6C7A', ...halo, 'text-halo-width': 1.2 } },
    { id: 'peak', type: 'symbol', source: 'names', filter: ['==', ['get', 'k'], 'peak'], layout: { visibility: 'none', 'icon-image': 'summit', 'icon-size': .5, 'icon-padding': 0, 'text-anchor': 'top', 'text-offset': [0, .35], 'text-field': ['concat', ['get', 'n'], '\n', ['to-string', ['get', 'f']], '′'], 'text-font': ['Serif Italic'], 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 11, 13, 15], 'symbol-sort-key': ['-', 0, ['get', 'f']], 'text-line-height': 1.05, 'text-padding': 2 }, paint: { 'text-color': '#5A3A22', ...halo } },
    word('lost', ['==', ['get', 'k'], 'lost'], ['interpolate', ['linear'], ['zoom'], 10, 11.5, 14, 16], { visibility: 'none', 'text-font': ['Serif Italic'] }, { 'text-color': C.madder }),
    { ...word('village', ['in', ['get', 'k'], ['literal', ['village', 'hamlet', 'site']]], ['interpolate', ['linear'], ['zoom'], 10, 11.5, 12, 14, 15, 19]), minzoom: 10.35 },
    { ...word('market', ['==', ['get', 'k'], 'market'], ['interpolate', ['linear'], ['zoom'], 9, 12, 12, 16, 15, 22]), minzoom: 9.1 },
    word('town', ['==', ['get', 'k'], 'town'], ['interpolate', ['linear'], ['zoom'], 8, 14, 12, 21, 15, 28], { 'text-radial-offset': .55, 'text-font': ['Serif Bold'] }),
  ],
};

export const THEMED = ['tint', 'rock', 'rock-line', 'district', 'field', 'lots', 'lots-line', 'meadow', 'wood', 'road', 'lane', 'rail', 'rail-tie', 'rail-new', 'way', 'beast', 'theme', 'pin', 'peak', 'lost'];
export const RESTORE = Object.fromEntries(style.layers.map(l => [l.id, { paint: l.paint || {}, layout: l.layout || {}, filter: l.filter || null }]));
