// The 15-second intro film. One timeline unit is one frame: seek(0) to seek(449).
const FRAMES = 450, FPS = 30;
const SHOTS = [[0, 45, .03], [45, 120, .04], [120, 195, .04], [195, 270, .04], [270, 345, .04], [345, 405, .04], [405, 450, .03]];
const $ = selector => document.querySelector(selector);

// cubic-bezier(.2, .8, .2, 1), the main ease in STYLE_GUIDE.md.
const ease = t => {
  if (t <= 0 || t >= 1) return clamp(t);
  let low = 0, high = 1, u = t;
  for (let i = 0; i < 24; i++) {
    u = (low + high) / 2;
    const x = .6 * u * (1 - u) ** 2 + .6 * u * u * (1 - u) + u ** 3;
    if (x < t) low = u; else high = u;
  }
  return 2.4 * u * (1 - u) ** 2 + 3 * u * u * (1 - u) + u ** 3;
};
const tl = gsap.timeline({ paused: true, defaults: { ease } });
const SETTLE = 8;

// Move to 4% past the end point, then settle for 8 frames.
function enter(target, start, end, from, to) {
  const past = {};
  for (const key in to) past[key] = to[key] + (to[key] - from[key]) * .04;
  tl.fromTo(target, { ...from }, { ...past, duration: end - start, immediateRender: false }, start);
  tl.to(target, { ...to, duration: SETTLE, ease: 'sine.inOut' }, end);
}
const showBetween = (target, start, end) => {
  gsap.set(target, { autoAlpha: 0 });
  tl.set(target, { autoAlpha: 1 }, start);
  if (end) tl.set(target, { autoAlpha: 0 }, end);
};

// ---------- Panel: one container for the whole film ----------
const panelParts = ['#panel', '#panel-shadow'];
function fill(color, start, end, from = 'inset(0% 100% 0% 0%)') {
  const element = document.createElement('div');
  element.className = 'fill';
  element.style.background = color;
  $('#panel').append(element);
  if (start) tl.fromTo(element, { clipPath: from }, { clipPath: 'inset(0% 0% 0% 0%)', duration: end - start }, start);
}
function panel(start, end, [left, top, width, height], rotation = 0) {
  tl.to('#panel', { left, top, width, height, rotation, duration: end - start }, start);
  tl.to('#panel-shadow', { left: left + 12, top: top + 12, width, height, rotation, duration: end - start }, start);
}

// ---------- Text ----------
function headline(lines, { left, top, size, start, out, color = '', kind = 'slide', gap = 4 }) {
  const element = document.createElement('div');
  element.className = `headline ${color} ${kind}`;
  Object.assign(element.style, { left: `${left}px`, top: `${top}px`, fontSize: `${size}px` });
  element.innerHTML = lines.map(line => `<span class="line">${line.split(' ').map(word => `<span class="word"><i>${word}</i></span>`).join(' ')}</span>`).join('');
  $('#words').append(element);
  const words = element.querySelectorAll('i');
  if (kind === 'stamped') {
    element.querySelectorAll('.line').forEach((line, i) => {
      const at = start + i * 7;
      line.style.transformOrigin = '0 50%';
      showBetween(line, at - 5);
      tl.fromTo(line, { scale: 1.28 }, { scale: 1.04, duration: 5, ease: 'power2.in', immediateRender: false }, at - 5);
      tl.to(line, { scale: 1, duration: SETTLE, ease: 'sine.out' }, at);
    });
    element.querySelectorAll('.word').forEach(word => tl.set(word, { overflow: 'hidden' }, start + 24));
  } else if (kind === 'wipe') {
    tl.fromTo(element, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 12 }, start);
  } else {
    words.forEach((word, i) => {
      gsap.set(word, { yPercent: 112 });
      enter(word, start + i * gap, start + i * gap + 12 - (kind === 'closing' ? 4 : 0), { yPercent: 112 }, { yPercent: 0 });
    });
  }
  if (out) tl.to(words, { yPercent: -115, duration: 6, stagger: .7, ease: 'power2.in' }, out);
  showBetween(element, kind === 'stamped' ? start - 5 : start, out && out + 14);
}
function stamp(text, left, top, at, out, rotation = -4) {
  const element = document.createElement('div');
  element.className = 'stamp';
  element.textContent = text;
  Object.assign(element.style, { left: `${left}px`, top: `${top}px` });
  element.style.transformOrigin = '0 50%';
  $('#words').append(element);
  showBetween(element, at - 5, out + 8);
  tl.fromTo(element, { scale: 1.35, rotation: rotation - 4 }, { scale: .96, rotation, duration: 5, ease: 'power2.in', immediateRender: false }, at - 5);
  tl.to(element, { scale: 1, duration: SETTLE, ease: 'sine.out' }, at);
  tl.to(element, { scale: 0, duration: 7, ease: 'power2.in' }, out);
  return element;
}

// ---------- Cut-outs ----------
// The box is centered on x, y. Icons sit inside it, in the same pixels.
function cutout(cut, x, y) {
  const element = document.createElement('div');
  element.className = 'cut';
  Object.assign(element.style, { left: `${x - cut.width / 2}px`, top: `${y - cut.height / 2}px`, width: `${cut.width}px`, height: `${cut.height}px` });
  element.append(cut.picture);
  $('#front').append(element);
  return element;
}
function icon(parent, x, y, size, art) {
  const holder = document.createElement('div');
  holder.innerHTML = `<svg class="icon" viewBox="0 0 200 200" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`;
  const element = holder.firstChild;
  parent.append(element);
  return element;
}
const pop = (element, at) => {
  gsap.set(element, { scale: 0, rotation: -14, transformOrigin: '50% 60%' });
  enter(element, at, at + 9, { scale: 0, rotation: -14 }, { scale: 1, rotation: 0 });
};

const PITCH = 24;
let gridDots = [], drawDots = () => {};

async function build() {
  await Promise.all(['100px Anton', '800 100px Inter', '900 100px Playfair'].map(font => document.fonts.load(font)));
  drawNewsprint($('#newsprint'));
  $('#grain').style.background = speckle(480, 540, 5, (r, n) => { const v = 262 - r * 14 - n * 6; return [v, v, v - 2, 255]; });
  const worn = speckle(720, 160, 9, (r, n) => [0, 0, 0, n > .68 || r > .94 ? 70 : 255]);

  // Shot 1
  gsap.set('#panel', { left: 96, top: 150, width: 1440, height: 640 });
  gsap.set('#panel-shadow', { left: 108, top: 162, width: 1440, height: 640, autoAlpha: 0 });
  tl.set('#panel-shadow', { autoAlpha: 1 }, 15);
  // A highlighter swipe under the second line. Its yellow becomes the next panel.
  tl.fromTo('#highlight', { clipPath: 'inset(-5% 101% -5% -2%)' }, { clipPath: 'inset(-5% -2% -5% -2%)', duration: 9 }, 29);
  tl.to('#highlight', { clipPath: 'inset(-5% -2% -5% 102%)', duration: 8, ease: 'power2.in' }, 44);
  fill(CREAM, .01, 12);
  tl.fromTo('#box path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 12 }, 0);
  tl.to('#box', { autoAlpha: 0, duration: .01 }, 45);
  headline(['FIVE REGIONS.', 'ONE QUESTION.'], { left: 148, top: 205, size: 250, start: 15, out: 45, kind: 'stamped' });

  // Shot 2: South America
  panel(45, 60, [984, 150, 840, 760]);
  fill(YELLOW, 45, 58);
  const south = cutout(regionCut('south-america', 800, 800, { seed: 3 }), 1330, 560);
  showBetween(south, 48, 133);
  enter(south, 48, 60, { x: 1000, rotation: 9 }, { x: 0, rotation: 0 });
  const folder = icon(south, 440, 530, 300, `
    <path d="M14 58h62l16 18h94v98H14z" fill="${INK}"/>
    <g class="sheet"><rect x="44" y="52" width="112" height="112" fill="${CREAM}"/><path d="M60 74h78M60 92h78M60 110h50"/></g>
    <g class="sheet"><rect x="44" y="52" width="112" height="112" fill="${CREAM}"/><path d="M60 74h78M60 92h78M60 110h50"/></g>
    <g class="sheet"><rect x="44" y="52" width="112" height="112" fill="${CREAM}"/><path d="M60 74h78M60 92h78M60 110h50"/></g>
    <g class="cover"><path d="M14 92h172v82H14z" fill="${YELLOW}"/><path d="M110 92h76v82h-76z" fill="url(#tone)" stroke="none"/><path d="M14 92h172v82H14z"/></g>`);
  pop(folder, 62);
  folder.querySelectorAll('.sheet').forEach((sheet, i) => {
    gsap.set(sheet, { transformOrigin: '50% 100%' });
    enter(sheet, 90 + i * 3, 102 + i * 3, { y: 0, x: 0, rotation: 0 }, { y: -58 - (i === 1) * 14, x: (i - 1) * 46, rotation: (i - 1) * 19 });
  });
  gsap.set(folder.querySelector('.cover'), { transformOrigin: '50% 100%' });
  enter(folder.querySelector('.cover'), 90, 100, { skewX: 0, scaleY: 1 }, { skewX: -13, scaleY: .8 });
  headline(['SOUTH', 'AMERICA'], { left: 130, top: 222, size: 240, start: 57, out: 120 });
  stamp('FOLLOW THE RECORDS', 134, 800, 75, 120);

  // Shot 3: India
  tl.to(south, { x: -1900, rotation: -8, duration: 13, ease: 'power2.in' }, 120);
  panel(120, 135, [-20, 360, 1960, 400]);
  fill(INK, 120, 133);
  const india = cutout(regionCut('india', 780, 780, { land: YELLOW, seed: 7 }), 445, 585);
  showBetween(india, 123, 208);
  enter(india, 123, 135, { y: 1000, rotation: -8 }, { y: 0, rotation: 0 });
  const mic = icon(india, 725, 205, 320, `
    <g class="rings" stroke="${CREAM}" stroke-width="8">${[44, 60, 76].map(r => `<path class="ring" d="M${100 + r * .5} ${62 - r * .866}A${r} ${r} 0 0 1 ${100 + r * .5} ${62 + r * .866}"/>`).join('')}</g>
    <g stroke="${CREAM}" stroke-width="24"><path d="M100 24v76M58 84a42 42 0 0 0 84 0M100 126v46M66 176h68"/></g><path d="M100 48v28" stroke="${CREAM}" stroke-width="84"/>
    <path d="M58 84a42 42 0 0 0 84 0M100 126v46M66 176h68" stroke-width="10"/>
    <rect x="72" y="16" width="56" height="92" rx="28" fill="${YELLOW}"/><rect x="72" y="16" width="56" height="58" rx="28" fill="url(#tone)"/><path d="M74 72h52"/>`);
  pop(mic, 138);
  mic.querySelectorAll('.ring').forEach((ring, i) => {
    gsap.set(ring, { scale: 0, svgOrigin: '100 62' });
    enter(ring, 165 + i * 4, 173 + i * 4, { scale: 0 }, { scale: 1 });
  });
  headline(['INDIA'], { left: 1086, top: 376, size: 360, start: 132, out: 195, color: 'cream', kind: 'wipe' });
  stamp('ASK THE PEOPLE', 1092, 832, 150, 195, -3);

  // Shot 4: North Africa
  tl.to(india, { y: 1100, rotation: 7, duration: 13, ease: 'power2.in' }, 195);
  panel(195, 210, [1084, -20, 480, 1120]);
  fill(YELLOW, 195, 208);
  const northCut = regionCut('north-africa', 940, 800, { seed: 11 });
  const north = cutout(northCut, 1350, 540);
  showBetween(north, 198, 282);
  enter(north, 198, 210, { x: 1150, rotation: 6 }, { x: 0, rotation: 0 });
  tl.fromTo(north, { clipPath: 'inset(-30% -10% -30% -10%)' }, { clipPath: 'inset(-30% -10% -30% 110%)', duration: 11, ease: 'none', immediateRender: false }, 270);
  const glass = document.createElement('div');
  const lensSize = 250, zoom = 2;
  glass.style.cssText = `position:absolute;left:0;top:0;width:${lensSize}px;height:${lensSize}px`;
  glass.innerHTML = `<svg class="icon" viewBox="0 0 250 250" style="inset:0;width:250px;height:250px" fill="none" stroke-linecap="round"><path d="M215 215L296 296" stroke="${CREAM}" stroke-width="58"/><path d="M215 215L296 296" stroke="${INK}" stroke-width="38"/></svg><div id="lens" style="inset:0"></div><svg class="icon" viewBox="0 0 250 250" style="inset:0;width:250px;height:250px" fill="none"><circle cx="125" cy="125" r="125" stroke="${CREAM}" stroke-width="40"/><circle cx="125" cy="125" r="123" stroke="${INK}" stroke-width="22"/><path d="M48 104a80 80 0 0 1 52-54" stroke="${CREAM}" stroke-width="11" stroke-linecap="round"/></svg>`;
  north.append(glass);
  const magnified = canvas(northCut.picture.width, northCut.picture.height);
  magnified.getContext('2d').drawImage(northCut.picture, 0, 0);
  magnified.style.cssText = `width:${northCut.width * zoom}px;height:${northCut.height * zoom}px`;
  glass.querySelector('#lens').append(magnified);
  const glassAt = { x: 170, y: 90 };
  const placeGlass = () => {
    gsap.set(glass, { x: glassAt.x, y: glassAt.y });
    magnified.style.left = `${lensSize / 2 - (glassAt.x + lensSize / 2) * zoom}px`;
    magnified.style.top = `${lensSize / 2 - (glassAt.y + lensSize / 2) * zoom}px`;
  };
  gsap.set(glass, { scale: 0, transformOrigin: '50% 50%' });
  enter(glass, 212, 221, { scale: 0 }, { scale: 1 });
  enter(glassAt, 240, 258, { x: 170, y: 90 }, { x: 600, y: 185 });
  headline(['NORTH', 'AFRICA'], { left: 130, top: 225, size: 260, start: 207, out: 270 });
  stamp('CHECK THE SOURCES', 134, 835, 225, 270);

  // Shot 5: Southeast Asia, drawn as dots
  panel(270, 285, [96, 150, 1728, 834]);
  fill(INK, 270, 283, 'inset(0% 0% 0% 100%)');
  headline(['SOUTHEAST', 'ASIA'], { left: 150, top: 300, size: 176, start: 282, out: 345, color: 'cream', kind: 'wipe' });
  stamp('CONNECT THE DOTS', 146, 730, 300, 345);

  // Shot 6: Eastern Europe
  panel(345, 360, [1040, 190, 720, 720], -2);
  fill(YELLOW, 345, 358, 'inset(50% 50% 50% 50%)');
  const eastCut = regionCut('eastern-europe', 780, 780, { seed: 17 });
  const eastAt = { x: 1390, y: 540 };
  const east = cutout(eastCut, eastAt.x, eastAt.y);
  showBetween(east, 350);
  tl.fromTo(east, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(95% at 50% 50%)', duration: 12, ease: 'sine.inOut', immediateRender: false }, 350);
  tl.set(east, { clipPath: 'none' }, 363);
  enter(east, 350, 360, { scale: .86 }, { scale: 1 });
  const book = icon(east, 490, 455, 320, `
    <path d="M100 62C78 44 44 42 14 48v104c30-6 64-4 86 14 22-18 56-20 86-14V48c-30-6-64-4-86 14z" fill="${CREAM}" stroke="${CREAM}" stroke-width="26"/>
    <path d="M100 62C78 44 44 42 14 48v104c30-6 64-4 86 14 22-18 56-20 86-14V48c-30-6-64-4-86 14z" fill="${YELLOW}" stroke-width="9"/>
    <path d="M100 62C78 44 44 42 14 48v104c30-6 64-4 86 14z" fill="url(#tone)" stroke="none"/>
    <path d="M118 78c16-8 32-10 50-9M118 98c16-8 32-10 50-9M118 118c16-8 32-10 50-9"/>
    <path class="page" d="M100 62c20-20 50-26 78-24v104c-28-2-58 6-78 24z" fill="${CREAM}"/><path d="M100 62v104"/>`);
  pop(book, 364);
  gsap.set(book.querySelector('.page'), { svgOrigin: '100 114' });
  tl.fromTo(book.querySelector('.page'), { scaleX: 1, skewY: 0 }, { scaleX: 0, skewY: -16, duration: 7, ease: 'sine.in' }, 382);
  tl.to(book.querySelector('.page'), { scaleX: -1, skewY: 0, duration: 7, ease: 'sine.out' }, 389);
  headline(['EASTERN', 'EUROPE'], { left: 130, top: 222, size: 250, start: 357, out: 399 });
  stamp('SHARE THE LESSONS', 134, 812, 375, 399);

  // Shot 7: all five in a row
  panel(405, 417, [96, 570, 1728, 390]);
  headline(['HOW DO WE', 'STOP CORRUPTION?'], { left: 130, top: 146, size: 156, start: 407, gap: 1.75, kind: 'closing' });
  const slot = i => 96 + 1728 * (i + .5) / 5;
  ['south-america', 'india', 'north-africa', 'southeast-asia'].forEach((id, i) => {
    const element = cutout(regionCut(id, i === 2 ? 340 : 300, 390, { pitch: 8, torn: 7, seed: 30 + i }), slot(i), 765);
    const start = 408 + (3 - i) * 3;
    showBetween(element, start);
    enter(element, start, start + 12, { x: -slot(i) - 300, rotation: -12 }, { x: 0, rotation: 0 });
  });
  const lastCut = regionCut('eastern-europe', 310, 390, { pitch: 8, torn: 7, seed: 17 });
  const last = cutout(lastCut, slot(4), 765), grown = eastCut.width / lastCut.width;
  const move = { x: slot(4) - eastAt.x, y: 765 - eastAt.y };
  tl.to(book, { scale: 0, duration: 6, ease: 'power2.in' }, 405);
  tl.fromTo(east, { x: 0, y: 0, scale: 1 }, { ...move, scale: 1 / grown, duration: 12, immediateRender: false }, 405);
  tl.fromTo(last, { x: -move.x, y: -move.y, scale: grown }, { x: 0, y: 0, scale: 1, duration: 12, immediateRender: false }, 405);
  tl.set(east, { autoAlpha: 0 }, 410);
  showBetween(last, 410);

  document.querySelectorAll('.stamp').forEach(element => { element.style.webkitMaskImage = worn; });
  makeDots(northCut, eastCut, eastAt);
  tl.set({}, {}, FRAMES);

  window.seek = frame => {
    tl.time(frame, false);
    placeGlass();
    drawDots(frame);
    let push = 0;
    SHOTS.forEach(([start, end, amount], i) => {
      if (frame >= start && frame < end) push += amount * (frame - start) / (end - start);
      if (i && frame >= start && frame < start + 15) push += SHOTS[i - 1][2] * (1 - ease((frame - start) / 15));
    });
    gsap.set('#back', { scale: 1 + push * .5 });
    gsap.set(['#middle', '#words'], { scale: 1 + push });
    gsap.set('#front', { scale: 1 + push * 1.3 });
  };
  seek(0);
}

// The dot grid of shot 5. Its dots come out of North Africa and go into Eastern Europe.
function makeDots(northCut, eastCut, eastAt) {
  const next = random(77), c = $('#dots').getContext('2d');
  const region = regionCut('southeast-asia', 880, 740, { quality: 1 });
  const offset = { x: 1846 - region.width, y: 567 - region.height / 2 };
  const sample = (cut, x, y) => {
    for (;;) {
      const px = next() * cut.width, py = next() * cut.height;
      if (cut.onLand(px, py) > .5) return { x: x - cut.width / 2 + px, y: y - cut.height / 2 + py };
    }
  };
  for (let y = 150 + PITCH * .9; y < 970; y += PITCH) for (let x = 96 + PITCH; x < 1815; x += PITCH) {
    const inside = [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]].filter(([dx, dy]) => region.onLand(x + dx - offset.x, y + dy - offset.y) > .5).length;
    const lit = x > offset.x && x < offset.x + region.width && inside >= 2;
    const behindText = x < 920 && y > 285 && y < 850;
    if (behindText && !lit) continue;
    gridDots.push({ x, y, lit, from: sample(northCut, 1350, 540), to: sample(eastCut, eastAt.x, eastAt.y), delay: next() });
  }
  const nodes = [[96, 21], [106, 15], [121, 16], [114, 1], [110, -7.2]].map(place => {
    const [px, py] = region.projection(place), x = px + offset.x, y = py + offset.y;
    return gridDots.filter(dot => dot.lit).reduce((best, dot) => Math.hypot(dot.x - x, dot.y - y) < Math.hypot(best.x - x, best.y - y) ? dot : best);
  });

  const between = (frame, start, end) => clamp((frame - start) / (end - start));
  drawDots = frame => {
    c.clearRect(0, 0, 1920, 1080);
    if (frame < 270 || frame > 364) return;
    for (const dot of gridDots) {
      const arrive = ease(between(frame, 270 + (dot.from.x - 800) / 1000 * 4, 283 + dot.delay * 4));
      const leave = ease(between(frame, 345 + dot.delay * 3, 357 + dot.delay * 3));
      const wave = between(frame, 285 + (dot.x - 850) / 950 * 9, 291 + (dot.x - 850) / 950 * 9);
      const lit = dot.lit ? ease(wave) : 0;
      const bump = dot.lit ? Math.sin(Math.PI * wave) * 3.5 : 0;
      const x = dot.from.x + (dot.x - dot.from.x) * arrive + (dot.to.x - dot.x) * leave;
      const y = dot.from.y + (dot.y - dot.from.y) * arrive + (dot.to.y - dot.y) * leave;
      let radius = 5.5 + (3 - 5.5) * arrive + lit * 7.4 + bump;
      if (leave) radius += (5.5 - radius) * leave;
      if (frame >= 358) radius *= 1 - between(frame, 358, 364);
      c.fillStyle = arrive < .55 || leave > .45 ? INK : lit > .5 ? YELLOW : CREAM;
      c.beginPath();
      c.arc(x, y, Math.max(0, radius), 0, 7);
      c.fill();
    }
    // The line that joins five dots, one segment every 4 frames.
    const drawn = between(frame, 315, 333) * (nodes.length - 1);
    if (!drawn || frame >= 345) return;
    c.lineCap = c.lineJoin = 'round';
    for (const [width, color] of [[26, INK], [11, YELLOW]]) {
      c.beginPath();
      c.moveTo(nodes[0].x, nodes[0].y);
      for (let i = 1; i < nodes.length; i++) {
        const part = clamp(drawn - i + 1);
        if (part > 0) c.lineTo(nodes[i - 1].x + (nodes[i].x - nodes[i - 1].x) * part, nodes[i - 1].y + (nodes[i].y - nodes[i - 1].y) * part);
      }
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    }
    nodes.forEach((node, i) => {
      const size = ease(between(drawn, i - .15, i + .5));
      if (!size) return;
      c.beginPath(); c.arc(node.x, node.y, 27 * size, 0, 7); c.fillStyle = INK; c.fill();
      c.beginPath(); c.arc(node.x, node.y, 21 * size, 0, 7); c.fillStyle = YELLOW; c.fill();
      c.beginPath(); c.arc(node.x, node.y, 9 * size, 0, 7); c.fillStyle = INK; c.fill();
    });
  };
}

// Open film.html to watch it loop. Add ?still to stop it, for rendering.
window.ready = build().then(() => {
  if (location.search === '?still') return;
  const began = performance.now();
  const play = now => { seek(Math.floor((now - began) / 1000 * FPS) % FRAMES); requestAnimationFrame(play); };
  requestAnimationFrame(play);
});
