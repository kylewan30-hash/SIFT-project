// Writes shapes.js: the five region outlines, taken from the same files as the website's globe.
// Run from this folder after changing data/regions.json: node make-shapes.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const read = name => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const features = read('countries.geojson').features;
// Far-off Pacific islands (such as Easter Island) would shrink the continent to half the picture.
const keep = { 'south-america': ring => ring[0][0] > -77 || (ring[0][0] > -84 && ring[0][1] > -10) };
const shapes = {};
for (const region of read('regions.json')) {
  const polygons = features
    .filter(feature => region.countries.includes(feature.properties.ISO_A3))
    .flatMap(({ geometry }) => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
    .filter(polygon => (keep[region.id] || (() => true))(polygon[0]))
    .map(polygon => polygon.map(ring => ring.map(point => point.map(value => Math.round(value * 100) / 100))));
  shapes[region.id] = { type: 'MultiPolygon', coordinates: polygons };
}
writeFileSync(new URL('shapes.js', import.meta.url), `window.SHAPES=${JSON.stringify(shapes)};\n`);
