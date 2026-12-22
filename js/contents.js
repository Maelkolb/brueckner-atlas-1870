import { L, h, pick, rich } from './ui.js';
import { PLATES, GROUPS } from './plates.js';

export function contents(A) {
  return [
    h('h1', { class: 'title' }, L('Das Fürstentum Reuß jüngere Linie im Jahr 1870', 'The Principality of Reuss Younger Line in 1870')),
    h('p', { class: 'lead', html: rich(L('Georg Brückner hat dieses kleine Land auf 834 Seiten beschrieben, vom Gestein bis zu den Irrlichtern. Dieser Atlas legt sein Buch auf die Karte; jede Angabe führt zurück zur Seite, auf der sie steht.', 'Georg Brückner described this small country in 834 pages, from its rocks to its will-o’-the-wisps. This atlas puts his book on the map, and every statement leads back to the page it comes from.')) }),
    h('div', { class: 'contents' }, GROUPS.map(([id, de, en]) => h('section', null, h('h2', null, L(de, en)), h('ul', null, PLATES.filter(p => p.group === id).map(p => h('li', null, h('button', { type: 'button', onclick: () => A.openPlate(p.id) }, h('img', { src: `thumbs/${p.id}.webp`, width: 56, height: 56, alt: '', decoding: 'async' }), pick(p.title)))))))),
    h('p', { class: 'foot' }, h('button', { type: 'button', class: 'text', onclick: () => A.openPlate('about') }, L('Über den Atlas', 'About the atlas'))),
  ];
}

const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
export function about(A) {
  const p = (de, en) => h('p', { html: rich(L(de, en)) }), t = (de, en) => h('h2', null, L(de, en));
  return [
    h('h1', null, L('Über den Atlas', 'About the atlas')),
    h('div', { class: 'prose' },
      p(`Grundlage ist Georg Brückner, <i>Volks- und Landeskunde des Fürstenthums Reuß j. L.</i>, Gera 1870, in der ${link('https://maelkolb.github.io/Thuringia-digital-edition/', 'digitalen Edition')}. Seitenangaben führen direkt zur Stelle.`,
        `The source is Georg Brückner, <i>Volks- und Landeskunde des Fürstenthums Reuß j. L.</i>, Gera 1870, in its ${link('https://maelkolb.github.io/Thuringia-digital-edition/', 'digital edition')}. Page references lead straight to the passage.`),
      p('Orte, Grenzen, Bahnen und Namen stehen auf dem Stand von 1870. Ortsnamen und Gewässer sind geschrieben wie bei Brückner. Höhen sind preußische Dezimalfuß (0,377 Meter), Flächen preußische Morgen (0,255 Hektar), Entfernungen Stunden zu Fuß (rund 4,2 Kilometer).',
        'Places, borders, railways and names are those of 1870, with places and rivers spelled as Brückner spells them. Heights are in Prussian decimal feet (0.377 metres), areas in Prussian Morgen (0.255 hectares), distances in Stunden, an hour’s walk of about 4.2 kilometres.'),
      t('Wie die Karte entstand', 'How the map was made'),
      p('Wald, Wiesen, Teiche und Bäche sind aus 21 Messtischblättern im Maßstab 1:25 000 gelesen. Ein Viertel des Landes liegt auf Blättern nach Aufnahmen von 1854 bis 1856, etwa die Hälfte auf solchen von 1903 bis 1907, ein Fünftel auf Ausgaben von 1929 und 1933. Zwei getrennt trainierte neuronale Netze haben die Zeichen erkannt und stimmen auf 91 bis 92 Prozent der Fläche überein. Danach wurden die Flächen in jedem Landestheil auf Brückners Morgen eingestellt.',
        'Woods, meadows, ponds and brooks were read from 21 survey sheets at 1:25,000. A quarter of the country lies on sheets surveyed in 1854 to 1856, about half on sheets surveyed in 1903 to 1907, and a fifth on editions of 1929 and 1933. Two separately trained neural networks recognised the symbols and agree on 91 to 92 percent of the area. The totals were then set to Brückner’s Morgen in each district.'),
      p('Im äußersten Süden fehlt für rund 11 Quadratkilometer ein altes Blatt. Dort ist die heutige Bodenbedeckung eingesetzt.', 'For about 11 square kilometres in the far south no old sheet was available. Present-day land cover fills that gap.'),
      p('Das Gelände ist ein modernes Höhenmodell, aus dem Talsperren, Autobahnen und Halden entfernt sind. An 170 Orten gibt Brückner die Höhe an; der Median der Abweichung liegt bei fünf Metern.', 'The relief is a modern elevation model with reservoirs, motorways and spoil heaps removed. Brückner gives the height of 170 places, with a median difference of five metres.'),
      p('Die Landesgrenze und die Fluren sind aus den amtlichen Gemarkungen zusammengesetzt. Bei 98 von 164 Gemeinden trifft die Fläche Brückners Morgen auf fünf Prozent genau, bei den übrigen haben sich Fluren seither verändert oder seine Angabe ist gerundet.', 'The border and the parish lands are pieced together from the official Gemarkungen. For 98 of 164 parishes the area is within five percent of Brückner’s Morgen; for the others the boundaries have changed since or his figure is rounded.'),
      p('Die Lage der Pflanzen, Tiere, Gruben und Sagen beruht auf Brückners Worten. Steht nur „bei“ einem Dorf, sitzt der Punkt am Dorf.', 'Plants, animals, mines and legends are placed by Brückner’s words. Where he only says “near” a village, the dot sits on the village.'),
      t('Karten und Daten', 'Maps and data'),
      h('ul', { class: 'sources' }, SOURCES.map(q => h('li', { html: L(q[0], q[1] || q[0]) }))),
      p(`Quelltext, Daten und Prüfungen: ${link('https://github.com/Maelkolb/brueckner-atlas-1870', 'GitHub')}`, `Source code, data and checks: ${link('https://github.com/Maelkolb/brueckner-atlas-1870', 'GitHub')}`)),
  ];
}
const cc = l => link(`https://creativecommons.org/licenses/${l}/4.0/`, `CC ${l.toUpperCase()} 4.0`), dl = link('https://www.govdata.de/dl-de/by-2-0', 'dl-de/by-2-0');
const SOURCES = [
  [`21 Messtischblätter 1:25 000, Ausgaben von 1873 bis 1933: ${link('https://kartenforum.slub-dresden.de/', 'SLUB Dresden, Virtuelles Kartenforum')}. Der Atlas zeigt keinen Ausschnitt der Blätter, nur das daraus Gelesene.`,
    `21 survey sheets 1:25,000, editions of 1873 to 1933: ${link('https://kartenforum.slub-dresden.de/', 'SLUB Dresden, Virtuelles Kartenforum')}. The atlas shows no part of the sheets, only what was read from them.`],
  [`Geognostische Specialcharte des Königreichs Sachsen und der angrenzenden Länderabtheilungen, Sektionen XVIII, XIX und XX, 1846: ${link('https://www.deutschefotothek.de/list/freitext/ppn323670016', 'SLUB Dresden, Deutsche Fotothek')}, ${cc('by-sa')}`,
    `Geognostic map of the Kingdom of Saxony and the adjoining lands, sections XVIII, XIX and XX, 1846: ${link('https://www.deutschefotothek.de/list/freitext/ppn323670016', 'SLUB Dresden, Deutsche Fotothek')}, ${cc('by-sa')}`],
  [`Gemarkungen: ${link('https://geoportal.thueringen.de/', '© GDI-Th')}, ${cc('by')}`, `Gemarkungen: ${link('https://geoportal.thueringen.de/', '© GDI-Th')}, ${cc('by')}`],
  [`Gelände: ${link('https://mapterhorn.com/attribution', '© Mapterhorn')} mit Daten von © GDI-Th (${dl}), GeoSN (${dl}) und der Bayerischen Vermessungsverwaltung (${cc('by')})`,
    `Terrain: ${link('https://mapterhorn.com/attribution', '© Mapterhorn')} with data from © GDI-Th (${dl}), GeoSN (${dl}) and the Bayerische Vermessungsverwaltung (${cc('by')})`],
  [`Verlauf der Bäche und Straßen, soweit die alten Blätter ihn bestätigen: ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap-Mitwirkende')}, ODbL`,
    `Courses of brooks and roads where the old sheets confirm them: ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors')}, ODbL`],
  [`Lernhilfe für die Zeichenerkennung und Lückenschluss im Süden: ${link('https://esa-worldcover.org/', '© ESA WorldCover 2021')}, ${cc('by')}`,
    `Training aid for reading the symbols, and the gap in the south: ${link('https://esa-worldcover.org/', '© ESA WorldCover 2021')}, ${cc('by')}`],
  [`Darstellung mit ${link('https://maplibre.org/', 'MapLibre GL JS')}, gesetzt aus Old Standard und Work Sans (SIL OFL)`,
    `Drawn with ${link('https://maplibre.org/', 'MapLibre GL JS')}, set in Old Standard and Work Sans (SIL OFL)`],
];
