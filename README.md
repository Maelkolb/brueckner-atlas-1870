# Reuß jüngere Linie 1870

An interactive atlas of the Principality of Reuß Younger Line in 1870, made from Georg Brückner's *Volks- und Landeskunde des Fürstenthums Reuß j. L.* (Gera, 1870).

**[Open the atlas](https://maelkolb.github.io/brueckner-atlas-1870/)** (German and English)

![The atlas with the plate on rare plants](docs/atlas.webp)

It has nineteen plates in three groups:

- Nature: the country in two pieces, heights, rock and soil, rivers and fish, the climb of spring, woodland, rare plants, animals coming and going
- Land and work: arable, meadow and woodland, the rent of a field, livestock, mines and works, weavers
- People: population, roads and railways, church and school, first mentions and deserted villages, legends, dialect

Every place opens a sheet with its figures. References lead to the page of the [digital edition](https://maelkolb.github.io/Thuringia-digital-edition/) that a statement comes from.

## The base map

- **Borders and parishes** are present-day Gemarkungen, regrouped to match the parishes that Brückner describes.
- **Woods, meadows, settlements and streams** were read from 21 survey sheets at 1:25,000 by two small neural networks. Each network was trained on one half of the area and applied to the other. The class thresholds were then set so that each of the three districts has the number of Morgen that Brückner prints.
- **The relief** is present-day lidar terrain with reservoirs, motorways, quarries, spoil heaps and the platforms of modern housing taken out.
- **Rock** was traced from the colours of the geognostic map of Saxony of 1846, sections XVIII to XX.
- **Railways** are the two lines open in 1870 and the one that was being built.

Places, plants, animals, mines and legends were placed from Brückner's wording and located on the old sheets where they appear there. Where he gives only a bearing and a distance, the position was calculated from them.

## Checks

| Check | Result |
|---|---|
| Page references | 344 references to 259 pages, all found in the edition |
| Quoted legends | 32 of 32 match the edition word for word |
| Parish areas | 98 of 164 within 5 % of Brückner's Morgen |
| Relief against Brückner's heights | 170 places, median difference 5 m, 94 % within 20 m |
| Land cover | the two networks agree on 91–92 % of the area |
| Woodland before the fit to Brückner's totals | Gera −3 %, Schleiz +11 %, Lobenstein-Ebersdorf +10 % |

## Limits

- The survey sheets are not from 1870. About 25 % of the country lies on sheets surveyed in 1854–56, 54 % on sheets surveyed in 1903–07 and 20 % on editions of 1929 and 1933.
- The land-cover totals were fitted to Brückner, so they cannot be used to test his figures.
- About 11 km² in the far south have no old sheet and use present-day land cover.
- The geognostic map ends short of the western edge, so about 2 % of the country has no rock.
- Brückner counts 102 churches. The atlas shows the 96 that his place articles describe.
- Sums over the place articles differ slightly from Brückner's own tables.

## Files

- `site/`: the published atlas, plain HTML, CSS and JavaScript with MapLibre GL JS and no build step
- `sources/`: tables compiled by hand from the book (plants, trees, animals, localities, works, legends)
- `pipeline/`: the numbered Python scripts that made the data and the tiles; `check_refs.py` tests all page references

To run it locally, serve `site/` with any static file server. The scripts expect a copy of the edition in `../reuss-edition`.

Views can be linked: `#p=forest&l=en` opens a plate, `#o=wurzbach` opens a place, and `&m=12/50.46/11.54` sets zoom, latitude and longitude.

## Licences

The code is under the MIT Licence, texts and compiled data under CC BY 4.0. Two groups of files keep the terms of their sources: `waters.json`, `ponds.json`, `roads.json` and `rails.json` contain OpenStreetMap data (ODbL 1.0), and `geology.json` derives from a scan under CC BY-SA 4.0. [LICENSE](LICENSE) lists all sources.
