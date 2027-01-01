// Project configuration: add the deployed Apps Script and published CSV URLs here.
const CONFIG = {
  FORM_ENDPOINT: 'https://script.google.com/macros/s/AKfycbxnJy_VJo7U67PqzXA49VaItlvzNE4UL3HphYzihK-PtN6PX_YhvZsYl_5hsGFWy1qvBQ/exec',
  MEMBERS_CSV_URL: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRHrJ9qCEzQNgiq6ARlnWPEwf_4qG-QXjNK8Ebx6bSyISZPWmqWd9MeE_TtcarMIDFZIDmxG-UIjmCp/pub?gid=1113315198&single=true&output=csv'
};

const PLACEHOLDER_URL = 'REPLACE_WITH_';
const SPOTS_PER_REGION = 3;

// Small helpers keep fetched data and displayed text predictable.
async function loadJson(path) {
  // Always check for a newer copy, so edited content never mixes with an old cached file.
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response.json();
}

function loadScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = path;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load ${path}`));
    document.head.append(script);
  });
}

function safeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function isConfigured(url) {
  return Boolean(url && !url.includes(PLACEHOLDER_URL));
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Mission copy is kept in JSON so the project description can be edited without changing HTML.
async function setupContent() {
  let content = {};
  try {
    content = await loadJson('data/content.json');
    document.querySelectorAll('[data-content]').forEach(element => {
      const value = content[element.dataset.content];
      if (typeof value === 'string') element.textContent = value;
    });
    document.querySelectorAll('[data-content-list]').forEach(list => {
      const items = content[list.dataset.contentList];
      if (!Array.isArray(items)) return;
      list.replaceChildren(...items.map(entry => {
        const item = document.createElement('li');
        const label = document.createElement('strong');
        const description = document.createElement('p');
        label.textContent = entry.label;
        description.textContent = entry.description;
        item.append(label, description);
        return item;
      }));
    });
  } catch (error) {
    document.querySelectorAll('[data-content]').forEach(element => {
      if (!element.textContent.trim()) element.textContent = 'Project information is temporarily unavailable.';
    });
    console.error(error);
  }
  return content;
}

// Opening screen: the intro video when content.json names one, otherwise a page of covered text that keeps uncovering itself.
function setupIntro(content) {
  const intro = document.querySelector('#intro');
  const toggle = document.querySelector('#intro-toggle');
  const player = content.introVideo ? createIntroVideo(content.introVideo) : createIntroWall(content);
  let playing = !reducedMotion;
  let visible = true;
  const update = () => {
    toggle.textContent = playing ? 'Pause' : 'Play';
    if (playing && visible) player.play();
    else player.pause();
  };
  toggle.addEventListener('click', () => { playing = !playing; update(); });
  new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; update(); }).observe(intro);
  update();
}

// The video starts muted because browsers block autoplay with sound.
function createIntroVideo(source) {
  const video = document.createElement('video');
  const sound = document.querySelector('#intro-sound');
  video.src = source;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.className = 'intro-video';
  document.querySelector('#intro-wall').replaceWith(video);
  document.querySelector('#intro-note').hidden = true;
  sound.hidden = false;
  sound.addEventListener('click', () => {
    video.muted = !video.muted;
    sound.textContent = video.muted ? 'Turn sound on' : 'Turn sound off';
  });
  return {
    play: () => video.play().catch(error => console.warn('The intro video could not play.', error)),
    pause: () => video.pause()
  };
}

// The covered words are the project's own mission and standards, so whatever gets uncovered is real text.
function createIntroWall(content) {
  const wall = document.querySelector('#intro-wall');
  const headline = document.querySelector('.intro-headline');
  const entries = [...(content.standards || []), ...(content.howWeWork || [])];
  const words = [content.mission, ...entries.map(entry => entry.description), content.endProduct].filter(Boolean).join(' ').split(/\s+/).filter(Boolean);
  const closeTimers = new Map();
  let lines = [];
  let timer = null;
  let wallWidth = 0;

  const uncover = (spans, duration) => spans.forEach(span => {
    span.classList.add('is-open');
    clearTimeout(closeTimers.get(span));
    closeTimers.set(span, setTimeout(() => span.classList.remove('is-open'), duration));
  });

  const uncoverRandom = () => {
    const line = lines[Math.floor(Math.random() * lines.length)];
    if (!line) return;
    const length = 3 + Math.floor(Math.random() * 5);
    const start = Math.floor(Math.random() * Math.max(1, line.length - length));
    uncover(line.slice(start, start + length), 2800);
  };

  const build = () => {
    wallWidth = wall.clientWidth;
    closeTimers.forEach(clearTimeout);
    closeTimers.clear();
    const lineHeight = parseFloat(getComputedStyle(wall).lineHeight);
    const count = words.length ? Math.ceil(wall.clientWidth * wall.clientHeight / (lineHeight * 60)) : 0;
    wall.replaceChildren(...Array.from({ length: count }, (_, index) => {
      const span = document.createElement('span');
      span.textContent = words[index % words.length];
      return [span, ' '];
    }).flat());

    const covered = headline.getBoundingClientRect();
    const top = wall.getBoundingClientRect().top;
    const byLine = new Map();
    const measured = [...wall.children].map(span => [span, span.offsetTop]);
    measured.forEach(([span, offset]) => {
      // Skip words nobody can see: below the edge, or behind the headline on a narrow screen.
      if (offset > wall.clientHeight) return;
      if (window.innerWidth < 760 && offset + top > covered.top - lineHeight && offset + top < covered.bottom) return;
      if (!byLine.has(offset)) byLine.set(offset, []);
      byLine.get(offset).push(span);
    });
    lines = [...byLine.values()];
    if (reducedMotion) lines.filter((_, index) => index % 3 === 1).forEach(line => line.slice(2, 7).forEach(span => span.classList.add('is-open')));
  };

  wall.addEventListener('pointermove', event => {
    if (event.target === wall) return;
    const line = lines.find(candidate => candidate.includes(event.target));
    if (!line) return;
    const index = line.indexOf(event.target);
    uncover(line.slice(Math.max(0, index - 2), index + 3), 1600);
  });

  build();
  document.fonts.ready.then(build);
  // Phones change the height while scrolling, so only a new width lays the text out again.
  new ResizeObserver(() => { if (wall.clientWidth !== wallWidth) build(); }).observe(wall);
  return {
    play() { timer ??= setInterval(uncoverRandom, 420); },
    pause() { clearInterval(timer); timer = null; }
  };
}

// The region list is shared with the join form to keep its options in sync with the map.
async function setupRegionChoices() {
  const selects = [...document.querySelectorAll('[data-region-select]')];
  if (!selects.length) return;
  try {
    const regions = await loadJson('data/regions.json');
    selects.forEach(select => {
      select.replaceChildren(new Option('Choose a region', ''));
      regions.forEach(region => select.add(new Option(region.name, region.id)));
    });
  } catch (error) {
    selects.forEach(select => {
      select.replaceChildren(new Option('Regions unavailable', ''));
      select.disabled = true;
    });
    console.error(error);
  }
}

// Toggle the custom specialty field only when the member chooses "Other".
function setupSpecialtyField() {
  const select = document.querySelector('#specialty');
  const wrapper = document.querySelector('#specialty-other-wrap');
  const input = document.querySelector('#specialty-other');
  if (!select || !wrapper || !input) return;
  const update = () => {
    const isOther = select.value === 'Other';
    wrapper.hidden = !isOther;
    input.disabled = !isOther;
    input.required = isOther;
    if (!isOther) input.value = '';
  };
  select.addEventListener('change', update);
  update();
}

// Validate the local form, then send only the requested low-sensitivity project fields.
function setupMemberForm() {
  const form = document.querySelector('#member-form');
  if (!form) return;
  const status = document.querySelector('#form-status');
  const whyInput = form.elements.whyInterested;
  const counter = document.querySelector('#why-count');
  whyInput.addEventListener('input', () => { counter.textContent = `${whyInput.value.length} / 300`; });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    status.textContent = '';
    status.removeAttribute('data-state');
    const initial = form.elements.lastInitial;
    initial.value = initial.value.trim().slice(0, 1).toUpperCase();
    if (!form.reportValidity()) return;
    if (!/^[A-Za-z]$/.test(initial.value)) {
      initial.setCustomValidity('Enter one letter for your last initial.');
      initial.reportValidity();
      initial.setCustomValidity('');
      return;
    }
    if (form.elements.firstChoiceRegion.value === form.elements.secondChoiceRegion.value) {
      status.dataset.state = 'error';
      status.textContent = 'Choose two different regions.';
      form.elements.secondChoiceRegion.focus();
      return;
    }
    if (!isConfigured(CONFIG.FORM_ENDPOINT)) {
      status.dataset.state = 'error';
      status.textContent = 'The form is not connected yet. Please ask the project coordinator to configure its submission URL.';
      return;
    }

    const payload = {
      firstName: form.elements.firstName.value.trim(),
      lastInitial: initial.value,
      grade: form.elements.grade.value,
      specialty: form.elements.specialty.value === 'Other' ? form.elements.specialtyOther.value.trim() : form.elements.specialty.value,
      interestLevel: Number(form.elements.interestLevel.value),
      firstChoiceRegion: form.elements.firstChoiceRegion.value,
      secondChoiceRegion: form.elements.secondChoiceRegion.value,
      whyInterested: whyInput.value.trim(),
      consent: form.elements.consent.checked,
      listingConsent: form.elements.listingConsent.checked,
      submittedAt: new Date().toISOString()
    };
    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    status.textContent = 'Sending…';
    try {
      const response = await fetch(CONFIG.FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) throw new Error('Submission was not accepted.');
      status.dataset.state = 'success';
      status.textContent = payload.listingConsent
        ? "Thanks! Your submission is pending review. You'll appear on the map once approved."
        : "Thanks! Your submission is pending review. You won't be listed on the public map.";
      form.reset();
      counter.textContent = '0 / 300';
      form.elements.specialty.dispatchEvent(new Event('change'));
    } catch (error) {
      status.dataset.state = 'error';
      status.textContent = 'We could not confirm the response. Check the Responses sheet and Apps Script Executions before retrying to avoid duplicate rows.';
      console.error(error);
    } finally {
      submitButton.disabled = false;
    }
  });
}

// Parse standard quoted CSV cells, including commas and newlines inside quoted values.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted && character === '"' && text[index + 1] === '"') { cell += '"'; index += 1; }
    else if (character === '"') quoted = !quoted;
    else if (character === ',' && !quoted) { row.push(cell); cell = ''; }
    else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && text[index + 1] === '\n') index += 1;
      row.push(cell);
      if (row.some(value => value.trim())) rows.push(row);
      row = [];
      cell = '';
    } else cell += character;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  if (!rows.length) return [];
  const headers = rows.shift().map(header => header.trim().toLowerCase().replace(/\s+/g, ''));
  return rows.map(values => Object.fromEntries(headers.map((header, index) => [header, (values[index] || '').trim()])));
}

function normalizeRegionId(value, regions) {
  const normalized = String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const match = regions.find(region => region.id === normalized || region.name.toLowerCase() === String(value || '').trim().toLowerCase());
  return match?.id || normalized;
}

// Read the public member CSV and report everyone it lists: placed members plus a count of those who could not be placed.
async function getRoster(regions) {
  const roster = { members: [], unassigned: 0, unknownRegion: 0, incomplete: 0, usesFirstChoice: false, unavailable: false };
  if (!isConfigured(CONFIG.MEMBERS_CSV_URL)) return roster;
  try {
    const response = await fetch(CONFIG.MEMBERS_CSV_URL, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Member sheet could not be loaded.');
    const rows = parseCsv(await response.text());
    if (rows.length && !('firstname' in rows[0] || 'first_name' in rows[0])) throw new Error('Member sheet has no firstName column.');
    // Organizers control assignedRegion. Sheets without that column yet still use the older first-choice column.
    roster.usesFirstChoice = rows.length > 0 && !('assignedregion' in rows[0]);
    rows.filter(row => Object.values(row).some(Boolean)).forEach(row => {
      const regionValue = roster.usesFirstChoice ? row.region || row.region1 || row.regionid : row.assignedregion;
      const member = {
        firstName: row.firstname || row.first_name || '',
        lastInitial: (row.lastinitial || row.last_initial || '').slice(0, 1).toUpperCase(),
        specialty: row.specialty || '',
        region: normalizeRegionId(regionValue, regions)
      };
      if (!member.firstName || !member.lastInitial || !member.specialty) roster.incomplete += 1;
      else if (!member.region) roster.unassigned += 1;
      else if (!regions.some(region => region.id === member.region)) roster.unknownRegion += 1;
      else roster.members.push(member);
    });
  } catch (error) {
    console.warn('The public member sheet is unavailable.', error);
    roster.unavailable = true;
  }
  return roster;
}

// List every roster problem near the bottom of the page. Counts only: organizers look up the names in the private sheet.
function renderRosterNotice(roster, regions) {
  const notice = document.querySelector('#roster-notice');
  if (!notice) return;
  const people = count => `${count} approved ${count === 1 ? 'member is' : 'members are'}`;
  const messages = [];
  if (roster.unavailable) messages.push('The member list could not be loaded, so no members are shown. Try again later.');
  regions.forEach(region => {
    const count = roster.members.filter(member => member.region === region.id).length;
    if (count > SPOTS_PER_REGION) messages.push(`${region.name} is over its limit: ${count} members for ${SPOTS_PER_REGION} spots.`);
  });
  if (roster.unassigned) messages.push(`${people(roster.unassigned)} not on the map yet: no assigned region.`);
  if (roster.unknownRegion) messages.push(`${people(roster.unknownRegion)} not on the map: the assigned region is not one of the ${regions.length} project regions.`);
  if (roster.incomplete) messages.push(`${people(roster.incomplete)} not on the map: first name, last initial, or specialty is missing.`);
  if (roster.usesFirstChoice && roster.members.length) messages.push('Members are shown in their first-choice region until organizers assign regions.');
  notice.replaceChildren(...messages.map(message => {
    const line = document.createElement('p');
    line.textContent = message;
    return line;
  }));
  notice.hidden = !messages.length;
}

// A null roster means it is still loading. Overview and interviewees stay hidden until the region's "placeholder" is false.
function renderRegion(region, roster) {
  const panel = document.querySelector('#region-panel');
  const members = (roster?.members || []).filter(member => member.region === region.id);
  const overBy = Math.max(0, members.length - SPOTS_PER_REGION);
  const known = roster && !roster.unavailable;
  const emptyText = !roster ? 'Loading members…' : roster.unavailable ? 'The member list could not be loaded.' : 'No members yet.';
  const dots = Array.from({ length: SPOTS_PER_REGION + overBy }, (_, slot) => `<i class="${slot >= SPOTS_PER_REGION ? 'over' : slot < members.length ? 'filled' : ''}"></i>`).join('');
  const capacity = known ? `<p class="capacity-row"><span>${members.length} of ${SPOTS_PER_REGION} spots filled</span><span class="capacity-dots" aria-hidden="true">${dots}</span></p>` : '';
  const overWarning = overBy ? `<p class="capacity-warning">Over the limit by ${overBy}. All ${members.length} members are listed.</p>` : '';
  const memberList = members.length
    ? `<ul class="member-list">${members.map(member => `<li>${safeText(member.firstName)} ${safeText(member.lastInitial)}.<span>${safeText(member.specialty)}</span></li>`).join('')}</ul>`
    : `<p>${emptyText}</p>`;
  panel.innerHTML = `${region.placeholder ? '' : `<p>${safeText(region.description)}</p>`}<h3>Team</h3>${capacity}${overWarning}${memberList}${region.placeholder ? '<p class="region-pending">The region overview and interviewees will be added here.</p>' : renderRegionWork(region)}<a class="button button-small" href="#documents">See ${safeText(region.name)} documents</a>`;
}

function renderRegionWork({ historyOverview: history, interviewees }) {
  const link = (url, text) => url && url !== '#' ? `<a href="${safeText(url)}" target="_blank" rel="noopener noreferrer">${text}</a>` : '';
  const people = interviewees.map(person => `<li>${safeText(person.name)}<span>${safeText(person.role)}, ${safeText(person.status).toLowerCase()}</span>${link(person.notesUrl, 'Notes')}</li>`).join('');
  return `<h3>${safeText(history.title)}</h3><p>${safeText(history.description)} ${link(history.docUrl, 'Read the overview')}</p>${people ? `<h3>Interviewees</h3><ul class="member-list">${people}</ul>` : ''}`;
}

// Build the globe with globe.gl. Returns null when 3D graphics are unavailable, so the region buttons still work alone.
function createGlobe(container, features, { onHover, onSelect }) {
  if (!window.Globe || !window.d3) return null;
  let globe;
  try {
    globe = new window.Globe(container, { animateIn: false });
  } catch (error) {
    console.error(error);
    container.replaceChildren();
    return null;
  }
  const home = { lat: 15, lng: 40, altitude: 1.55 };
  const moveTime = reducedMotion ? 0 : 900;
  let highlighted = new Set();
  const isHighlighted = feature => highlighted.has(feature.regionId);
  const capColor = feature => {
    if (!feature.region) return '#767d79';
    return isHighlighted(feature) ? d3.color(feature.region.color).brighter(0.5).formatHex() : feature.region.color;
  };

  globe
    .backgroundColor('rgba(0,0,0,0)')
    .showAtmosphere(false)
    .polygonsTransitionDuration(0)
    .polygonLabel(() => '')
    .polygonSideColor(() => 'rgba(0,0,0,.6)')
    .polygonCapColor(capColor)
    .polygonStrokeColor(feature => isHighlighted(feature) ? '#ffe92e' : feature.region ? '#151716' : '#4a504d')
    .polygonAltitude(feature => isHighlighted(feature) ? 0.025 : 0.008)
    .onPolygonHover(feature => onHover(feature?.regionId || null))
    .onPolygonClick(feature => { if (feature.regionId) onSelect(feature.regionId); })
    .polygonsData(features);
  globe.globeMaterial().color.set('#39413e');
  globe.renderer().setPixelRatio(Math.min(2, window.devicePixelRatio));
  const controls = globe.controls();
  controls.minDistance = globe.getGlobeRadius() * 1.25;
  controls.maxDistance = globe.getGlobeRadius() * 3.6;
  // The globe spins on its own. It waits while someone is using it or has a region open, then carries on.
  const spinButton = document.querySelector('#globe-spin');
  let wantsSpin = !reducedMotion;
  let regionOpen = false;
  let idleTimer = null;
  controls.autoRotateSpeed = 1.2;
  const updateSpin = () => {
    clearTimeout(idleTimer);
    controls.autoRotate = wantsSpin && !regionOpen;
    spinButton.textContent = controls.autoRotate ? 'Stop spin' : 'Spin';
  };
  const waitThenSpin = () => {
    controls.autoRotate = false;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(updateSpin, 2500);
  };
  container.addEventListener('pointerdown', () => {
    waitThenSpin();
    clearTimeout(idleTimer);
    const release = () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      waitThenSpin();
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  });
  spinButton.addEventListener('click', () => {
    wantsSpin = !(wantsSpin && !regionOpen);
    regionOpen = false;
    updateSpin();
  });
  updateSpin();
  // A plain scroll moves the page. Zooming takes the buttons, a pinch, or Ctrl + scroll.
  container.addEventListener('wheel', event => { if (!event.ctrlKey) event.stopPropagation(); }, { capture: true });

  new ResizeObserver(() => globe.width(container.clientWidth).height(container.clientHeight)).observe(container);
  // Stop drawing while the globe is scrolled out of view, to save battery on phones.
  new IntersectionObserver(entries => entries.at(-1).isIntersecting ? globe.resumeAnimation() : globe.pauseAnimation()).observe(container);

  globe.pointOfView(moveTime ? { ...home, lng: home.lng - 110 } : home);
  if (moveTime) globe.pointOfView(home, 2200);

  return {
    highlight(regionIds) {
      highlighted = new Set(regionIds);
      // Setting an accessor again makes globe.gl redraw the countries.
      globe.polygonCapColor(globe.polygonCapColor()).polygonStrokeColor(globe.polygonStrokeColor()).polygonAltitude(globe.polygonAltitude());
    },
    // Center the region and back away far enough to fit its farthest country.
    flyTo(regionId) {
      const countries = features.filter(feature => feature.regionId === regionId);
      if (!countries.length) return;
      regionOpen = true;
      updateSpin();
      const center = d3.geoCentroid({ type: 'FeatureCollection', features: countries });
      const radius = Math.max(...countries.map(country => d3.geoDistance(center, d3.geoCentroid(country)) + Math.sqrt(d3.geoArea(country) / Math.PI)));
      globe.pointOfView({ lat: center[1], lng: center[0], altitude: Math.min(1.9, Math.max(1.3, radius * 2.6)) }, moveTime);
    },
    zoomBy(factor) {
      if (!regionOpen) waitThenSpin();
      globe.pointOfView({ altitude: Math.min(2.6, Math.max(0.25, globe.pointOfView().altitude / factor)) }, moveTime / 3);
    },
    closeRegion() {
      regionOpen = false;
      updateSpin();
    },
    reset() { globe.pointOfView(home, moveTime); }
  };
}

// Show the project regions on a globe and use one region record for every country interaction.
async function setupMap() {
  const container = document.querySelector('#world-globe');
  if (!container) return;
  const panel = document.querySelector('#region-panel');

  let regions;
  let world;
  try {
    [regions, world] = await Promise.all([loadJson('data/regions.json'), loadJson('data/countries.geojson')]);
  } catch (error) {
    container.firstElementChild.textContent = 'Map data is temporarily unavailable.';
    console.error(error);
    return;
  }
  let roster = null;
  const tooltip = document.querySelector('#map-tooltip');
  const regionButtons = document.querySelector('#region-buttons');
  const regionByCountry = new Map(regions.flatMap(region => region.countries.map(country => [country, region])));
  let selectedRegionId = null;
  let hoveredRegionId = null;
  let pointerInside = false;
  let globe = null;

  world.features.forEach(feature => {
    feature.region = regionByCountry.get(feature.properties.ISO_A3) || null;
    feature.regionId = feature.region?.id || null;
  });

  // The globe only reports a change of country, so leaving the globe itself is tracked with pointerInside.
  const updateHighlight = () => {
    const hovered = pointerInside ? regions.find(region => region.id === hoveredRegionId) : null;
    tooltip.hidden = !hovered;
    tooltip.textContent = hovered?.name || '';
    container.classList.toggle('is-over-region', Boolean(hovered));
    globe?.highlight([hovered?.id, selectedRegionId].filter(Boolean));
    regionButtons.querySelectorAll('button').forEach(button => button.setAttribute('aria-expanded', String(button.dataset.region === selectedRegionId)));
  };

  // The details open directly under the chosen region's name, and the document list below follows the choice.
  const selectRegion = regionId => {
    const region = regions.find(candidate => candidate.id === regionId);
    selectedRegionId = region?.id || null;
    updateHighlight();
    panel.hidden = !region;
    if (region) {
      renderRegion(region, roster);
      regionButtons.querySelector(`[data-region="${region.id}"]`).after(panel);
      globe?.flyTo(region.id);
    } else globe?.closeRegion();
    document.dispatchEvent(new CustomEvent('regionchange', { detail: selectedRegionId }));
  };

  // Buttons reach every region by keyboard or screen reader, which a 3D canvas cannot do.
  regionButtons.replaceChildren(...regions.map(region => {
    const button = document.createElement('button');
    const swatch = document.createElement('i');
    button.type = 'button';
    button.dataset.region = region.id;
    swatch.style.background = region.color;
    button.append(swatch, region.name);
    button.setAttribute('aria-controls', 'region-panel');
    button.addEventListener('click', () => selectRegion(region.id === selectedRegionId ? null : region.id));
    return button;
  }));

  container.addEventListener('pointermove', event => {
    const bounds = container.parentElement.getBoundingClientRect();
    tooltip.style.left = `${Math.min(event.clientX - bounds.left + 12, bounds.width - 130)}px`;
    tooltip.style.top = `${event.clientY - bounds.top + 12}px`;
    if (!pointerInside) { pointerInside = true; updateHighlight(); }
  });
  container.addEventListener('pointerleave', () => { pointerInside = false; updateHighlight(); });

  // The member sheet can be slow, so it must never hold up the region buttons or the globe.
  getRoster(regions).then(loaded => {
    roster = loaded;
    renderRosterNotice(roster, regions);
    const region = regions.find(candidate => candidate.id === selectedRegionId);
    if (region) renderRegion(region, roster);
  });

  const message = container.firstElementChild;
  try {
    await Promise.all([loadScript('vendor/d3.min.js'), loadScript('vendor/globe.gl.min.js')]);
  } catch (error) {
    console.error(error);
  }
  globe = createGlobe(container, world.features, {
    onHover: regionId => {
      if (regionId === hoveredRegionId) return;
      hoveredRegionId = regionId;
      updateHighlight();
    },
    onSelect: selectRegion
  });
  if (!globe) {
    message.textContent = 'The 3D globe could not be shown in this browser. Choose a region from the list instead.';
    container.replaceChildren(message);
    container.classList.add('is-unavailable');
    document.querySelector('.zoom-controls').hidden = true;
  }
  updateHighlight();
  if (selectedRegionId) globe?.flyTo(selectedRegionId);

  document.querySelector('#zoom-in').addEventListener('click', () => globe?.zoomBy(1.4));
  document.querySelector('#zoom-out').addEventListener('click', () => globe?.zoomBy(0.72));
  document.querySelector('#zoom-reset').addEventListener('click', () => {
    selectRegion(null);
    globe?.reset();
  });
}

const DOCUMENT_TYPES = { interview: 'Interview', research: 'Research' };

// Return the reason an entry cannot be listed, or an empty string when it is usable.
function documentProblem(entry, regions) {
  if (!entry?.title) return 'the title is missing';
  if (!Object.hasOwn(DOCUMENT_TYPES, entry.type)) return 'type must be "interview" or "research"';
  if (!regions.some(region => region.id === entry.region)) return 'region must be an id from data/regions.json';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || Number.isNaN(Date.parse(entry.date))) return 'date must look like 2026-10-05';
  if (!entry.sample && !/^https:\/\//.test(entry.url)) return 'url must start with https://';
  return '';
}

function renderDocument(entry, region) {
  const item = document.createElement('li');
  item.className = 'document-entry';
  const date = new Date(entry.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const action = entry.sample
    ? '<span class="document-sample">Sample</span>'
    : `<a class="button button-small" href="${safeText(entry.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${safeText(entry.title)} in a new tab">Open</a>`;
  item.style.setProperty('--region', region.color);
  item.innerHTML = `<p class="document-region">${safeText(region.name)}</p><div><h3>${safeText(entry.title)}</h3><p>${safeText(entry.summary)}</p></div><p class="document-meta">${DOCUMENT_TYPES[entry.type]}<time datetime="${safeText(entry.date)}">${date}</time></p>${action}`;
  return item;
}

// List public documents only. Everything in data/documents.json is public, even entries this page skips.
async function setupDocuments() {
  const filters = document.querySelector('#document-filters');
  const list = document.querySelector('#document-list');
  const count = document.querySelector('#document-count');
  const clear = document.querySelector('#document-clear');
  const { q, region: regionSelect, type: typeSelect } = filters.elements;
  filters.addEventListener('submit', event => event.preventDefault());
  let regions;
  let documents;
  try {
    [regions, documents] = await Promise.all([loadJson('data/regions.json'), loadJson('data/documents.json')]);
  } catch (error) {
    count.textContent = 'Documents are temporarily unavailable.';
    console.error(error);
    return;
  }
  documents = documents.filter((entry, index) => {
    const problem = documentProblem(entry, regions);
    if (problem) console.warn(`data/documents.json entry ${index + 1} is not shown: ${problem}.`);
    return !problem;
  }).sort((a, b) => b.date.localeCompare(a.date));
  regions.forEach(region => regionSelect.add(new Option(region.name, region.id)));
  document.querySelector('#document-sample-note').hidden = !documents.some(entry => entry.sample);

  // Older links arrive with ?region=<id>.
  const requestedRegion = new URLSearchParams(window.location.search).get('region');
  if (regions.some(region => region.id === requestedRegion)) regionSelect.value = requestedRegion;

  const update = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = documents.filter(entry => {
      const region = regions.find(candidate => candidate.id === entry.region);
      const text = [entry.title, entry.summary, region.name, DOCUMENT_TYPES[entry.type]].join(' ').toLowerCase();
      return (!regionSelect.value || entry.region === regionSelect.value)
        && (!typeSelect.value || entry.type === typeSelect.value)
        && words.every(word => text.includes(word));
    });
    list.replaceChildren(...matches.map(entry => renderDocument(entry, regions.find(region => region.id === entry.region))));
    clear.hidden = !(q.value || regionSelect.value || typeSelect.value);
    if (!documents.length) count.textContent = 'No documents have been published yet.';
    else if (!matches.length) count.textContent = 'No documents match. Try another search, region, or type.';
    else count.textContent = `${matches.length} ${matches.length === 1 ? 'document' : 'documents'}`;
  };
  filters.addEventListener('input', update);
  clear.addEventListener('click', () => { filters.reset(); update(); q.focus(); });
  document.addEventListener('regionchange', event => { regionSelect.value = event.detail || ''; update(); });
  update();
}

// Initialize only the features present on the current page.
if (document.body.dataset.page === 'home') {
  setupContent().then(setupIntro);
  setupMap();
  setupDocuments();
}
if (document.body.dataset.page === 'join') {
  setupRegionChoices();
  setupSpecialtyField();
  setupMemberForm();
}
