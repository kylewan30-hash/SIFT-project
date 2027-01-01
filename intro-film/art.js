// Draws the paper, grain and halftone region cut-outs. Everything is seeded, so each load draws the same picture.
const INK = '#111111', CREAM = '#F2EBDD', YELLOW = '#FFE600';

function random(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Smooth noise from 0 to 1.
function makeNoise(seed) {
  const next = random(seed), table = Float32Array.from({ length: 65536 }, next);
  const at = (x, y) => table[(y & 255) << 8 | x & 255];
  const single = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  return (x, y) => single(x, y) * .55 + single(x * 2.1, y * 2.1) * .28 + single(x * 4.3, y * 4.3) * .17;
}

function canvas(width, height) {
  const element = document.createElement('canvas');
  element.width = Math.ceil(width);
  element.height = Math.ceil(height);
  return element;
}

const clamp = value => Math.min(1, Math.max(0, value));

// A region as a torn-paper halftone cut-out that fits a box of width x height.
// Returns the picture, its size, a test for "is this point on land", and the projection.
function regionCut(id, width, height, { land = CREAM, pitch = 13, seed = 1, torn = 15, quality = 1.5 } = {}) {
  const pad = torn + 26, shape = SHAPES[id];
  const center = d3.geoCentroid(shape);
  const projection = d3.geoAzimuthalEqualArea().rotate([-center[0], -center[1]]).fitSize([width, height], shape);
  const bounds = d3.geoPath(projection).bounds(shape);
  const w = bounds[1][0] - bounds[0][0] + pad * 2, h = bounds[1][1] - bounds[0][1] + pad * 2;
  const [tx, ty] = projection.translate();
  projection.translate([tx - bounds[0][0] + pad, ty - bounds[0][1] + pad]);

  const layer = (grow, color, blur = 0) => {
    const element = canvas(w * quality, h * quality), c = element.getContext('2d', { willReadFrequently: true });
    if (blur) c.filter = `blur(${blur * quality}px)`;
    c.scale(quality, quality);
    c.beginPath();
    d3.geoPath(projection, c)(shape);
    c.fillStyle = c.strokeStyle = color;
    c.lineJoin = 'round';
    c.lineWidth = grow * 2;
    c.fill();
    c.stroke();
    return element;
  };
  const alpha = element => {
    const data = element.getContext('2d').getImageData(0, 0, element.width, element.height).data;
    return (x, y) => data[((Math.round(y * quality) * element.width + Math.round(x * quality)) << 2) + 3] / 255 || 0;
  };
  const noise = makeNoise(seed);

  // Torn paper: blur the grown outline, then cut it at an uneven level.
  const tear = layer(torn, CREAM, 6), tearContext = tear.getContext('2d');
  const image = tearContext.getImageData(0, 0, tear.width, tear.height), px = image.data;
  for (let i = 0, y = 0; y < tear.height; y++) for (let x = 0; x < tear.width; x++, i += 4) {
    if (!px[i + 3]) continue;
    const level = .5 + (noise(x / quality / 11, y / quality / 11) - .5) * 1.25;
    px[i] = 242; px[i + 1] = 235; px[i + 2] = 221;
    px[i + 3] = clamp((px[i + 3] / 255 - level) * 7 + .5) * 255;
  }
  tearContext.putImageData(image, 0, 0);

  const ground = layer(.8, land), onLand = alpha(ground);
  const relief = alpha(layer(0, INK, 24));
  const dots = canvas(w * quality, h * quality), c = dots.getContext('2d');
  c.scale(quality, quality);
  c.fillStyle = INK;
  const reach = Math.ceil((w + h) / pitch);
  for (let i = -reach; i < reach; i++) for (let j = -reach; j < reach; j++) {
    const x = (i - j) * pitch * .7071 + w / 2, y = (i + j) * pitch * .7071 + h / 2;
    if (x < -pitch || y < -pitch || x > w + pitch || y > h + pitch) continue;
    const inland = clamp((relief(Math.min(w - 1, Math.max(0, x)), Math.min(h - 1, Math.max(0, y))) - .45) / .55);
    const tone = clamp(.98 - inland * .62 + (noise(x / 70 + 40, y / 70) - .5) * 1.15);
    c.beginPath();
    c.arc(x, y, pitch * .68 * Math.sqrt(Math.max(.05, tone)), 0, 7);
    c.fill();
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(ground, 0, 0);

  const picture = canvas(w * quality, h * quality), p = picture.getContext('2d');
  const shade = canvas(w * quality, h * quality), s = shade.getContext('2d');
  s.drawImage(tear, 0, 0);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = INK;
  s.fillRect(0, 0, shade.width, shade.height);
  p.drawImage(shade, 10 * quality, 10 * quality);
  p.drawImage(tear, 0, 0);
  p.drawImage(layer(2.6, INK), 0, 0);
  p.drawImage(ground, 0, 0);
  p.drawImage(dots, 0, 0);
  return { picture, width: w, height: h, onLand, projection };
}

// Aged newsprint: column rules and lines of unreadable text.
function drawNewsprint(element) {
  const c = element.getContext('2d'), next = random(21);
  c.fillStyle = CREAM;
  c.fillRect(0, 0, element.width, element.height);
  const columns = 7, gap = 36, column = (1728 - gap * (columns - 1)) / columns;
  for (let i = -1; i <= columns; i++) {
    const left = 192 + i * (column + gap);
    c.fillStyle = 'rgba(17,17,17,.28)';
    c.fillRect(left + column + gap / 2, 196, 2, 1000);
    for (let y = 214, line = 0; y < 1190; y += 17, line++) {
      if (next() < .07) { y += 17; continue; }
      c.fillStyle = 'rgba(17,17,17,.13)';
      for (let x = left; x < left + column - 8;) {
        const word = Math.min(14 + next() * 44, left + column - x);
        c.fillRect(x, y, word, 6);
        x += word + 7;
      }
    }
  }
}

// Paper grain, used as a multiply layer, and the worn-ink mask for stamps.
function speckle(width, height, seed, paint) {
  const element = canvas(width, height), c = element.getContext('2d'), image = c.createImageData(width, height);
  const next = random(seed), noise = makeNoise(seed + 1);
  for (let i = 0, y = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) image.data.set(paint(next(), noise(x / 9, y / 9)), i);
  c.putImageData(image, 0, 0);
  return `url(${element.toDataURL()})`;
}
