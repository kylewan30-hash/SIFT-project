// Project configuration: add the deployed Apps Script and published CSV URLs here.
const CONFIG = {
  FORM_ENDPOINT: 'https://script.google.com/macros/s/AKfycbxnJy_VJo7U67PqzXA49VaItlvzNE4UL3HphYzihK-PtN6PX_YhvZsYl_5hsGFWy1qvBQ/exec',
  MEMBERS_CSV_URL: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRHrJ9qCEzQNgiq6ARlnWPEwf_4qG-QXjNK8Ebx6bSyISZPWmqWd9MeE_TtcarMIDFZIDmxG-UIjmCp/pub?gid=1113315198&single=true&output=csv'
};

const PLACEHOLDER_URL = 'REPLACE_WITH_';
const SPOTS_PER_REGION = 3;

// Small helpers keep fetched data and displayed text predictable.
async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response.json();
}

function safeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function isConfigured(url) {
  return Boolean(url && !url.includes(PLACEHOLDER_URL));
}

// Mission copy is kept in JSON so the project description can be edited without changing HTML.
async function setupMission() {
  try {
    const content = await loadJson('data/content.json');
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
    const response = await fetch(CONFIG.MEMBERS_CSV_URL);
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

// List every roster problem above the map. Counts only: organizers look up the names in the private sheet.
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

function renderRegion(region, index, members) {
  const panel = document.querySelector('#region-panel');
  const regionMembers = members.filter(member => member.region === region.id);
  const overBy = Math.max(0, regionMembers.length - SPOTS_PER_REGION);
  const capacityText = `${regionMembers.length} of ${SPOTS_PER_REGION} spots filled`;
  const capacityDots = Array.from({ length: SPOTS_PER_REGION + overBy }, (_, slot) => `<i class="${slot >= SPOTS_PER_REGION ? 'over' : slot < regionMembers.length ? 'filled' : ''}"></i>`).join('');
  const overWarning = overBy ? `<p class="capacity-warning">Over the limit by ${overBy}. All ${regionMembers.length} members are listed.</p>` : '';
  const memberList = regionMembers.length
    ? regionMembers.map(member => `<p class="member-entry">${safeText(member.firstName)} ${safeText(member.lastInitial)}.<span>${safeText(member.specialty)}</span></p>`).join('')
    : '<p class="member-entry">No members yet.</p>';
  const history = region.historyOverview;
  const interviewees = region.interviewees.map(interviewee => `<article class="interviewee-entry"><strong>${safeText(interviewee.name)}</strong><span>${safeText(interviewee.role)}</span><span class="interviewee-status">${safeText(interviewee.status)}</span><a href="${safeText(interviewee.notesUrl || '#')}">Notes</a></article>`).join('');
  panel.innerHTML = `<div class="region-content"><span class="panel-number">REGION / ${String(index + 1).padStart(2, '0')}</span><h2>${safeText(region.name)}</h2><p class="region-description">${safeText(region.description)}</p><section class="panel-section member-section"><h3>Members</h3><div class="capacity-row"><strong>${capacityText}</strong><span class="capacity-dots" aria-hidden="true">${capacityDots}</span></div>${overWarning}${memberList}</section><section class="panel-section history-section"><h3>${safeText(history.title)}</h3><p>${safeText(history.description)}</p><a class="button button-secondary" href="${safeText(history.docUrl || '#')}" ${history.docUrl && history.docUrl !== '#' ? 'target="_blank" rel="noopener noreferrer"' : ''}>Google Doc placeholder <span aria-hidden="true">↗</span></a></section><section class="panel-section"><h3>Interviewees</h3><div class="interviewee-list">${interviewees}</div></section><section class="panel-section"><h3>Documents</h3><a class="button button-secondary" href="documents.html?region=${encodeURIComponent(region.id)}">See public documents</a></section><p class="placeholder-note">${region.placeholder ? 'Placeholder content · replace before publishing' : 'Project information'}</p></div>`;
}

// Render Natural Earth country boundaries and use one region record for every country interaction.
async function setupMap() {
  const svgElement = document.querySelector('#world-map');
  if (!svgElement) return;
  const panel = document.querySelector('#region-panel');
  if (!window.d3) {
    panel.textContent = 'The map library could not be loaded. Check your connection and reload the page.';
    return;
  }

  let regions;
  let world;
  try {
    [regions, world] = await Promise.all([loadJson('data/regions.json'), loadJson('data/countries.geojson')]);
  } catch (error) {
    panel.textContent = 'Map data is temporarily unavailable.';
    console.error(error);
    return;
  }
  const roster = await getRoster(regions);
  const members = roster.members;
  renderRosterNotice(roster, regions);
  const mapSvg = d3.select(svgElement);
  const mapContent = mapSvg.select('#map-content');
  const tooltip = document.querySelector('#map-tooltip');
  const regionByCountry = new Map(regions.flatMap(region => region.countries.map(country => [country, region])));
  let path;
  let selectedRegionId = null;
  let hoveredRegionId = null;
  let zoomingToRegion = false;
  let width = 0;
  let height = 0;

  const updateHighlight = () => {
    mapContent.selectAll('.region-country')
      .classed('is-highlighted', feature => feature.regionId === hoveredRegionId || feature.regionId === selectedRegionId);
  };

  const positionTooltip = event => {
    const bounds = svgElement.parentElement.getBoundingClientRect();
    tooltip.style.left = `${event.clientX - bounds.left + 12}px`;
    tooltip.style.top = `${event.clientY - bounds.top + 12}px`;
  };

  const zoomBehavior = d3.zoom()
    .scaleExtent([1, 8])
    .on('zoom', event => mapContent.attr('transform', event.transform));

  const zoomToRegion = (regionId, animate = true) => {
    if (!path) return;
    const regionFeatures = world.features.filter(feature => feature.regionId === regionId);
    if (!regionFeatures.length) return;
    const [[left, top], [right, bottom]] = path.bounds({ type: 'FeatureCollection', features: regionFeatures });
    const regionWidth = Math.max(1, right - left);
    const regionHeight = Math.max(1, bottom - top);
    const scale = Math.max(1, Math.min(8, 0.78 / Math.max(regionWidth / width, regionHeight / height)));
    const transform = d3.zoomIdentity
      .translate(width / 2 - scale * (left + right) / 2, height / 2 - scale * (top + bottom) / 2)
      .scale(scale);
    zoomingToRegion = animate;
    const transition = animate ? mapSvg.transition().duration(700).on('end.sift', () => { zoomingToRegion = false; }) : mapSvg;
    transition.call(zoomBehavior.transform, transform);
  };

  const selectRegion = regionId => {
    const index = regions.findIndex(region => region.id === regionId);
    if (index < 0) return;
    selectedRegionId = regionId;
    hoveredRegionId = null;
    tooltip.hidden = true;
    mapContent.selectAll('.region-country').attr('aria-pressed', feature => String(feature.regionId === regionId));
    updateHighlight();
    renderRegion(regions[index], index, members);
    zoomToRegion(regionId);
  };

  const drawMap = () => {
    width = Math.max(320, Math.round(svgElement.getBoundingClientRect().width));
    height = Math.round(width * 0.55);
    mapSvg.attr('viewBox', `0 0 ${width} ${height}`).attr('width', width).attr('height', height);
    path = d3.geoPath(d3.geoNaturalEarth1().fitExtent([[8, 10], [width - 8, height - 10]], world));
    mapContent.selectAll('*').remove();
    mapContent.selectAll('path')
      .data(world.features)
      .join('path')
      .attr('class', feature => feature.regionId ? 'country region-country' : 'country neutral-country')
      .attr('d', path)
      .attr('fill', feature => feature.region?.color || '#d4d9d7')
      .attr('data-region', feature => feature.regionId || null)
      .attr('role', feature => feature.regionId ? 'button' : null)
      .attr('tabindex', feature => feature.regionId ? 0 : null)
      .attr('aria-label', feature => feature.region ? `${feature.properties.ADMIN}, ${feature.region.name}` : null)
      .attr('aria-pressed', feature => feature.region ? 'false' : null)
      .on('pointerenter', (event, feature) => {
        if (!feature.region || zoomingToRegion) return;
        hoveredRegionId = feature.regionId;
        updateHighlight();
        tooltip.textContent = feature.region.name;
        tooltip.hidden = false;
        positionTooltip(event);
      })
      .on('pointermove', (event, feature) => { if (feature.region) positionTooltip(event); })
      .on('pointerleave', (event, feature) => {
        if (!feature.region) return;
        hoveredRegionId = null;
        updateHighlight();
        tooltip.hidden = true;
      })
      .on('click', (event, feature) => { if (feature.region) selectRegion(feature.regionId); })
      .on('keydown', (event, feature) => {
        if (feature.region && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          selectRegion(feature.regionId);
        }
      });
    mapSvg.call(zoomBehavior).on('dblclick.zoom', null);
    if (selectedRegionId) zoomToRegion(selectedRegionId, false);
    else mapSvg.call(zoomBehavior.transform, d3.zoomIdentity);
    updateHighlight();
  };

  world.features.forEach(feature => {
    feature.region = regionByCountry.get(feature.properties.ISO_A3) || null;
    feature.regionId = feature.region?.id || null;
  });

  document.querySelector('#zoom-in').addEventListener('click', () => mapSvg.transition().duration(250).call(zoomBehavior.scaleBy, 1.4));
  document.querySelector('#zoom-out').addEventListener('click', () => mapSvg.transition().duration(250).call(zoomBehavior.scaleBy, 0.72));
  document.querySelector('#zoom-reset').addEventListener('click', () => {
    selectedRegionId = null;
    hoveredRegionId = null;
    tooltip.hidden = true;
    updateHighlight();
    mapSvg.transition().duration(500).call(zoomBehavior.transform, d3.zoomIdentity);
  });
  window.addEventListener('resize', drawMap);
  drawMap();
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
    ? '<span class="document-sample">Sample, no file</span>'
    : `<a class="button button-secondary" href="${safeText(entry.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${safeText(entry.title)} in a new tab">Open <span aria-hidden="true">↗</span></a>`;
  item.innerHTML = `<div><h2>${safeText(entry.title)}</h2><p class="document-meta">${DOCUMENT_TYPES[entry.type]}, ${safeText(region.name)}, <time datetime="${safeText(entry.date)}">${date}</time></p><p class="document-summary">${safeText(entry.summary)}</p></div>${action}`;
  return item;
}

// List public documents only. Everything in data/documents.json is public, even entries this page skips.
async function setupDocuments() {
  const filters = document.querySelector('#document-filters');
  const list = document.querySelector('#document-list');
  const count = document.querySelector('#document-count');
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

  // The map links here with ?region=<id>.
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
    if (!documents.length) count.textContent = 'No documents have been published yet.';
    else if (!matches.length) count.textContent = 'No documents match. Try another search, region, or type.';
    else count.textContent = `${matches.length} ${matches.length === 1 ? 'document' : 'documents'}`;
  };
  filters.addEventListener('input', update);
  update();
}

// Initialize only the features present on the current page.
if (document.body.dataset.page === 'mission') setupMission();
if (document.body.dataset.page === 'join') {
  setupRegionChoices();
  setupSpecialtyField();
  setupMemberForm();
}
if (document.body.dataset.page === 'map') setupMap();
if (document.body.dataset.page === 'documents') setupDocuments();
