import * as nature from './nature.js';
import * as work from './work.js';
import * as folk from './people.js';

export const GROUPS = [['nature', 'Natur', 'Nature'], ['work', 'Land und Arbeit', 'Land and work'], ['people', 'Leute', 'People']];

const plate = (group, id, render, title, text) => ({ id, group, render, title, text });
export const PLATES = [
  plate('nature', 'land', nature.land, ['Das Land in zwei Stücken', 'A country in two pieces'], [
    'Das Unterland um Gera und das Oberland um Schleiz, Lobenstein und Ebersdorf berühren sich nicht: Dazwischen liegen vier Stunden weimarisches Gebiet. [[4#b2]] Um das Oberland herum sind es 48 Stunden, 22 davon entlang der Grenze zu Reuß ältere Linie. [[5#b1]]',
    'The Unterland around Gera and the Oberland around Schleiz, Lobenstein and Ebersdorf do not touch. Four hours’ walk of Weimar territory lies between them. [[4#b2]] The border of the Oberland is 48 Stunden long, 22 of them shared with Reuss Elder Line. [[5#b1]]']),
  plate('nature', 'heights', nature.heights, ['Höhen', 'Heights'], [
    'Im Mittel liegt das Oberland 1360 Fuß hoch, das Unterland 730. [[4#b2]] Der Fichteberg erreicht 1925 Fuß [[4#b3]], die Elster verlässt das Land bei 459. [[5#b2]] Die Linie im Bild lässt sich verschieben.',
    'The Oberland averages 1,360 feet, the Unterland 730. [[4#b2]] The Fichteberg reaches 1,925 feet [[4#b3]] and the Elster leaves the country at 459. [[5#b2]] The line in the chart can be moved.']),
  plate('nature', 'rock', nature.rock, ['Gestein und Boden', 'Rock and soil'], [
    'Karl Theodor Liebe schrieb für Brückner das Kapitel über die Gesteine [[24#fn1]] und beurteilte dabei fast jedes nach dem Acker, der daraus wird. Am besten schneidet der Grünstein ab, am schlechtesten der Kieselschiefer.',
    'Karl Theodor Liebe wrote the chapter on rocks for Brückner [[24#fn1]] and judged almost every one by the farmland it makes. Greenstone comes off best, siliceous slate worst.']),
  plate('nature', 'waters', nature.waters, ['Flüsse, Teiche, Fische', 'Rivers, ponds, fish'], [
    '1647 waren noch alle Bäche im Land Forellenbäche, 1870 sind die meisten arm an Forellen und an anderen Fischen. [[87#b1]] Die Tabelle zeigt 34 Fischarten und die Gewässer, in denen sie lebten. [[87#b2]]',
    'In 1647 every brook in the country was still a trout stream; by 1870 most have few trout or other fish left. [[87#b1]] The table lists 34 kinds of fish and the waters they lived in. [[87#b2]]']),
  plate('nature', 'spring', nature.spring, ['Der Frühling steigt bergauf', 'Spring climbs the hills'], [
    'Tausend Fuß höher blüht es acht Tage später, so rechnete man damals nach Schübler. Brückner fand, dass im Land Reuß oft schon 500 Fuß acht Tage ausmachen. [[61#b3]]',
    'A thousand feet higher, plants flower eight days later: that was Schübler’s rule at the time. Brückner found that in Reuss 500 feet often made the same difference. [[61#b3]]']),
  plate('nature', 'forest', nature.forest, ['Wald', 'Woodland'], [
    'Zwei Fünftel des Landes sind Wald, und 95 von 100 Morgen davon tragen Nadelholz. [[240#b2]] Um Gera gehört er meist Privatleuten, im Oberland mehr als zur Hälfte der fürstlichen Kammer.',
    'Two fifths of the country is woodland, and 95 of every 100 Morgen of it are conifers. [[240#b2]] Around Gera most belongs to private owners, in the Oberland more than half to the princely chamber.']),
  plate('nature', 'plants', nature.plants, ['Seltene Pflanzen', 'Rare plants'], [
    'Von 1093 Blütenpflanzen wachsen 96 nur im Unterland und 113 nur im Oberland. [[72#b3]] Für die seltenen nennt Brückner den Fundort, manchmal die einzelne Wiese.',
    'Of 1,093 flowering plants, 96 grow only in the Unterland and 113 only in the Oberland. [[72#b3]] For the rare ones Brückner names the site, sometimes a single meadow.']),
  plate('nature', 'animals', nature.animals, ['Tiere, die gehen und kommen', 'Animals coming and going'], [
    'Die letzten drei Bären fielen um 1730 in der Hart. [[82#b2]] Brückner notiert, was verschwunden ist, was selten wird und was in den Jahren vor 1870 neu einwanderte.',
    'The last three bears were killed in the Hart about 1730. [[82#b2]] Brückner records what has vanished, what is growing rare and what arrived in the years before 1870.']),
  plate('work', 'use', work.landuse, ['Acker, Wiese, Wald', 'Arable, meadow, woodland'], [
    'Um Gera sind 58 von 100 Morgen Acker, bei Schleiz 32, um Lobenstein und Ebersdorf 27. [[217#b1]] Was dort an Feld fehlt, ist Wald und Wiese.',
    'Around Gera 58 of every 100 Morgen are arable, near Schleiz 32, around Lobenstein and Ebersdorf 27. [[217#b1]] Woodland and meadow take the place of the missing fields.']),
  plate('work', 'rent', work.rent, ['Was ein Morgen Feld kostet', 'The rent of a field'], [
    'Zwölf Taler Pacht zahlt man für den besten Morgen in Tinz und Langenberg, ein bis zwei in Blintendorf. Je weiter von Gera, desto billiger wird das Feld. Brückner nennt die Pacht in den Ortsartikeln.',
    'The best Morgen at Tinz and Langenberg rents for twelve thalers, one at Blintendorf for one or two. The farther from Gera, the cheaper the field. Brückner gives the rents in his place articles.']),
  plate('work', 'livestock', work.livestock, ['Das Vieh', 'Livestock'], [
    '„Gehören Pferde, Ochsen und Schafe dem Reichen und die Kuh dem Kleingütler, so die Ziege den Armen.“ [[233#b2]] Seit 1843 ist die Zahl der Schafe um ein Viertel gefallen, die der Ziegen hat sich fast verdoppelt. [[233#b4]]',
    'Horses, oxen and sheep belong to the rich, the cow to the smallholder, the goat to the poor, writes Brückner. [[233#b2]] Since 1843 the number of sheep has fallen by a quarter, while goats have almost doubled. [[233#b4]]']),
  plate('work', 'works', work.works, ['Gruben und Hütten', 'Mines and works'], [
    'Vor dem Dreißigjährigen Krieg zählte das Oberland 349 Gruben, 319 davon auf Eisen. [[243#b4]] Der Regler zeigt, was in welchem Jahr in Betrieb war.',
    'Before the Thirty Years’ War the Oberland counted 349 mines, 319 of them for iron. [[243#b4]] The slider shows what was running in any year.']),
  plate('work', 'weavers', work.weavers, ['Weber', 'Weavers'], [
    'Zwei von drei Webern leben auf dem Land, 1479 gegen 766 in den Städten. [[257#fn2]] Die meisten zählen Hohenleuben, Gera, Langenwetzendorf und Triebes.',
    'Two weavers in three live in the country, 1,479 against 766 in the towns. [[257#fn2]] Hohenleuben, Gera, Langenwetzendorf and Triebes have the most.']),
  plate('people', 'people', folk.people, ['Einwohner', 'People'], [
    'Am Ende des Dreißigjährigen Krieges lebten hier 23.913 Menschen, 1867 sind es 87.974. [[92#b1]] Gera ist in dieser Zeit von 2371 auf 16.283 Einwohner gewachsen. [[96#b3]]',
    'At the end of the Thirty Years’ War 23,913 people lived here; in 1867 there are 87,974. [[92#b1]] In that time Gera has grown from 2,371 to 16,283. [[96#b3]]']),
  plate('people', 'roads', folk.roads, ['Straßen, Bahnen, Märkte', 'Roads, railways, fairs'], [
    'Zwei Bahnen erreichen Gera, eine dritte ist im Bau. [[262#b4]] Im Oberland fährt noch keine; dafür hält man dort die meisten Jahrmärkte ab, in Wurzbach vierzehn. [[262#b2]]',
    'Two railways reach Gera and a third is being built. [[262#b4]] None runs in the Oberland yet, but it holds most of the fairs, fourteen a year at Wurzbach. [[262#b2]]']),
  plate('people', 'parish', folk.parish, ['Kirche und Schule', 'Church and school'], [
    '45 Pfarreien und 102 Kirchen hat das Land. [[294#b6]] Im Unterland gehen die Kinder aus mehr als der Hälfte der Orte in ein Nachbardorf zur Schule.',
    'The country has 45 parishes and 102 churches. [[294#b6]] In the Unterland children from more than half the places walk to school in a neighbouring village.']),
  plate('people', 'names', folk.names, ['Zuerst genannt, wieder verlassen', 'First named, later abandoned'], [
    'Die Hälfte der Ortsnamen klingt sorbisch, die andere deutsch. [[119#b3]] Viele Dörfer kommen erst in die Akten, wenn jemand sie kauft wie 1333 [[344#b1]] und 1364 [[344#b2]] die Pflege Langenberg oder prüft wie die Kirchenvisitation von 1533. [[295#b2]] 34 Orte sind wieder verschwunden.',
    'Half the place names sound Sorbian, half German. [[119#b3]] Many villages enter the records only when someone buys them, as with the Langenberg estates in 1333 [[344#b1]] and 1364 [[344#b2]], or inspects them, as in the church visitation of 1533. [[295#b2]] 34 places have disappeared again.']),
  plate('people', 'legends', folk.legends, ['Sagen', 'Legends'], [
    '„Fast kein Ort im Lande wird gefunden, dessen Fluren das ‚Wiedenheer‘ nicht durchtobte.“ [[202#b2]] 86 Orte haben ihren Spuk, 55 davon im Unterland.',
    'Hardly a place in the country, says Brückner, whose fields the Wild Hunt has not stormed across. [[202#b2]] 86 places have a haunting of their own, 55 of them in the Unterland.']),
  plate('people', 'speech', folk.speech, ['Mundart', 'Dialect'], [
    'Gera heißt Gêre, Söllmnitz heißt Selmz, Seeligenstädt Saalschz. Zu 175 Orten schreibt Brückner auf, wie die Leute sie nennen, und druckt dasselbe Gleichnis in neun Mundarten. [[145#b1]]',
    'People call Gera Gêre, Söllmnitz Selmz and Seeligenstädt Saalschz. For 175 places Brückner notes the spoken name, and he prints one parable in nine dialects. [[145#b1]]']),
];
