// UC-DK-05, step 4: the technology map. The links are the data-in attributes of the list in index.html
const NS = 'http://www.w3.org/2000/svg';
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const roomy = matchMedia('(min-width: 900px)');
const box = document.querySelector('.tech-map');
const list = document.querySelector('.tech-list');
const words = {
  en: { map: 'Technology map', hint: 'Point at a technology, a group or a project; a press keeps the choice. With the keyboard: arrows, Enter, Esc.', story: 'Open the project', used: 'Projects and their technologies' },
  ru: { map: 'Карта технологий', hint: 'Наведи на технологию, группу или проект; нажатие закрепляет выбор. С клавиатуры: стрелки, Enter, Esc.', story: 'Открыть проект', used: 'Проекты и их технологии' },
  it: { map: 'Mappa delle tecnologie', hint: 'Passa su una tecnologia, un gruppo o un progetto; un clic mantiene la scelta. Da tastiera: frecce, Invio, Esc.', story: 'Apri il progetto', used: 'Progetti e tecnologie usate' },
  de: { map: 'Technologiekarte', hint: 'Zeige auf eine Technologie, eine Gruppe oder ein Projekt; ein Klick hält die Auswahl fest. Mit der Tastatur: Pfeiltasten, Enter, Esc.', story: 'Projekt öffnen', used: 'Projekte und ihre Technologien' },
};
const say = words[root.lang] ?? words.en;
const hint = say.hint;
const HEIGHT = 540;
let built = false;
let wanted = '';
let pick = null;
const placeOf = (id) => (document.getElementById(`case-${id}`) ? `#case-${id}` : `#project-${id}`);

const make = (name, attributes = {}, text = '') => {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  return node;
};

function readList() {
  const nodes = [];
  const links = [];
  const projects = new Map();
  for (const group of list.querySelectorAll('.stack-group')) {
    const hub = { name: group.querySelector('strong').textContent.trim(), kind: 'group' };
    nodes.push(hub);
    for (const item of group.querySelectorAll('li')) {
      const tech = { name: item.textContent.trim(), kind: 'tech' };
      nodes.push(tech);
      links.push({ source: hub, target: tech });
      for (const id of item.dataset.in.split(' ').filter(Boolean)) {
        if (!projects.has(id)) {
          const tile = document.querySelector(`.tile[data-project="${id}"]`);
          projects.set(id, { name: tile.dataset.name, kind: 'project', place: placeOf(id) });
        }
        links.push({ source: tech, target: projects.get(id) });
      }
    }
  }
  return { nodes: [...nodes, ...projects.values()], links };
}

// labels are rectangles, and d3 keeps apart circles only
function keepApart(nodes, width) {
  return () => {
    nodes.forEach((a, i) => {
      for (const b of nodes.slice(i + 1)) {
        const x = (a.w + b.w) / 2 + 12 - Math.abs(a.x - b.x);
        const y = 48 - Math.abs(a.y - b.y);
        if (x <= 0 || y <= 0) continue;
        if (y < x) { const step = (a.y < b.y ? -y : y) / 2; a.y += step; b.y -= step; }
        else { const step = (a.x < b.x ? -x : x) / 2; a.x += step; b.x -= step; }
      }
    });
    for (const node of nodes) {
      node.x = Math.min(width - node.w / 2 - 2, Math.max(node.w / 2 + 2, node.x));
      node.y = Math.min(HEIGHT - 20, Math.max(20, node.y));
    }
  };
}

async function build() {
  built = true;
  await import('../vendor/d3/d3-dispatch.min.js');
  await import('../vendor/d3/d3-quadtree.min.js');
  await import('../vendor/d3/d3-timer.min.js');
  await import('../vendor/d3/d3-force.min.js');
  const { d3 } = window;
  const { nodes, links } = readList();
  box.hidden = false;
  box.classList.add('is-counting');
  const width = Math.round(box.clientWidth);
  const svg = make('svg', { viewBox: `0 0 ${width} ${HEIGHT}`, role: 'group', 'aria-label': say.map });
  const line = document.createElement('p');
  line.className = 'tech-map-line';
  line.setAttribute('role', 'status');
  line.textContent = hint;
  const story = document.createElement('a');
  story.className = 'tech-map-story';
  story.hidden = true;
  box.append(svg, line, story);

  for (const link of links) svg.append(link.path = make('path', { pathLength: 1 }));
  for (const node of nodes) {
    node.g = make('g', { class: `is-${node.kind}`, role: 'button', tabindex: -1, 'aria-pressed': false, 'aria-label': node.name });
    node.label = make('text', {}, node.name);
    node.g.append(node.label);
    svg.append(node.g);
  }
  // all labels are measured in one go, then the frames are added
  for (const node of nodes) node.w = node.label.getBBox().width + 26;
  for (const node of nodes) {
    node.g.prepend(make('rect', { x: -node.w / 2, y: -16, width: node.w, height: 32, rx: 16 }));
  }

  const column = { group: 0.08, tech: 0.46, project: 0.93 };
  const draw = () => {
    for (const node of nodes) node.g.setAttribute('transform', `translate(${node.x.toFixed(1)} ${node.y.toFixed(1)})`);
    for (const { source: a, target: b, path } of links) {
      const middle = (a.x + b.x) / 2;
      path.setAttribute('d', `M${a.x} ${a.y}C${middle} ${a.y} ${middle} ${b.y} ${b.x} ${b.y}`);
    }
  };
  const apart = keepApart(nodes, width);
  const force = d3.forceSimulation(nodes)
    .force('links', d3.forceLink(links).strength(0.04).distance(width * 0.3))
    .force('push', d3.forceManyBody().strength(-220))
    .force('x', d3.forceX((node) => column[node.kind] * width).strength((node) => (node.kind === 'tech' ? 0.05 : 0.7)))
    .force('y', d3.forceY(HEIGHT / 2).strength(0.05))
    .force('apart', apart)
    .stop();
  // short portions leave time for scrolling
  for (let i = 0; i < 16; i++) {
    force.tick(20);
    await new Promise((resolve) => { setTimeout(resolve); });
  }
  for (let i = 0; i < 60; i++) apart();
  draw();
  box.classList.remove('is-counting');
  force.on('tick', draw);

  const focus = (picked) => {
    const linked = new Set([picked]);
    for (const { source, target, path } of links) {
      const on = Boolean(picked) && (source === picked || target === picked);
      path.classList.toggle('is-on', on);
      if (on) linked.add(source).add(target);
    }
    svg.classList.toggle('has-focus', Boolean(picked));
    for (const node of nodes) {
      node.g.classList.toggle('is-on', linked.has(node));
      node.g.classList.toggle('is-picked', node === picked);
    }
    linked.delete(picked);
    const others = [...linked].filter((node) => picked.kind !== 'tech' || node.kind === 'project');
    line.textContent = !picked ? hint
      : `${picked.name}${others.length ? ': ' + others.map((node) => node.name).join(', ') : ''}`;
  };

  // one stop for Tab; arrows go to the nearest label in that direction
  let kept = null;
  let stop = nodes[0];
  stop.g.tabIndex = 0;
  const stand = (node) => {
    stop.g.tabIndex = -1;
    stop = node;
    stop.g.tabIndex = 0;
  };
  const keep = (node) => {
    kept = node === kept ? null : node;
    for (const other of nodes) other.g.setAttribute('aria-pressed', other === kept);
    story.hidden = !kept?.place;
    if (kept?.place) { story.href = kept.place; story.textContent = `${say.story}: ${kept.name} →`; }
    focus(kept);
  };
  const ways = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  svg.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); keep(stop); return; }
    if (event.key === 'Escape' && kept) { keep(kept); return; }
    const way = ways[event.key];
    if (!way) return;
    event.preventDefault();
    let best = null;
    let least = Infinity;
    for (const node of nodes) {
      const x = node.x - stop.x;
      const y = node.y - stop.y;
      const ahead = x * way[0] + y * way[1];
      if (node === stop || ahead < 4) continue;
      const aside = Math.abs(x * way[1]) + Math.abs(y * way[0]);
      const cost = ahead + aside * 2;
      if (cost < least) { least = cost; best = node; }
    }
    if (best) { stand(best); best.g.focus(); }
  });
  svg.addEventListener('click', (event) => { if (event.target === svg && kept) keep(kept); });
  pick = (name) => {
    const node = nodes.find((item) => item.name === name && item.kind === 'tech');
    if (!node) return;
    stand(node);
    if (kept !== node) keep(node);
  };
  if (wanted) pick(wanted);

  let held = null;
  let moved = false;
  let from = [0, 0];
  for (const node of nodes) {
    node.g.addEventListener('pointerenter', () => { if (!held) focus(node); });
    node.g.addEventListener('pointerleave', () => { if (!held) focus(kept); });
    node.g.addEventListener('focus', () => focus(node));
    node.g.addEventListener('blur', () => focus(kept));
    node.g.addEventListener('click', () => { if (!moved) { stand(node); keep(node); } });
    node.g.addEventListener('pointerdown', (event) => {
      moved = false;
      from = [event.clientX, event.clientY];
      if (event.pointerType !== 'mouse') return;
      held = node;
      node.g.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    node.g.addEventListener('pointermove', (event) => {
      if (held !== node || (!moved && Math.hypot(event.clientX - from[0], event.clientY - from[1]) < 4)) return;
      moved = true;
      const area = svg.getBoundingClientRect();
      node.fx = (event.clientX - area.left) * width / area.width;
      node.fy = (event.clientY - area.top) * HEIGHT / area.height;
      force.alphaTarget(0.12).restart();
    });
    node.g.addEventListener('lostpointercapture', () => {
      held = null;
      node.fx = node.fy = null;
      force.alphaTarget(0);
    });
  }

  if (!reduced.matches && !root.classList.contains('motion-off')) {
    links.forEach(({ path }, i) => path.animate(
      [{ strokeDasharray: '0 1' }, { strokeDasharray: '1 0' }],
      { duration: 900, delay: i * 12, easing: 'ease-out', fill: 'backwards' },
    ));
  }
}

document.addEventListener('techpick', ({ detail }) => {
  wanted = detail;
  pick?.(detail);
});

// the same links in words: for a phone, a screen reader and everyone who prefers a list
const used = document.createElement('details');
used.className = 'tech-used';
const usedTitle = document.createElement('summary');
usedTitle.textContent = say.used;
const usedList = document.createElement('ul');
for (const tile of document.querySelectorAll('.tile')) {
  const names = [...list.querySelectorAll('li')]
    .filter((item) => item.dataset.in.split(' ').includes(tile.dataset.project))
    .map((item) => item.textContent.trim());
  if (!names.length) continue;
  const row = document.createElement('li');
  const link = document.createElement('a');
  link.href = placeOf(tile.dataset.project);
  link.textContent = tile.dataset.name;
  row.append(link, `: ${names.join(', ')}`);
  usedList.append(row);
}
used.append(usedTitle, usedList);
list.after(used);

function arrange() {
  if (roomy.matches && !built) {
    build().then(arrange);
    return;
  }
  const map = roomy.matches && built;
  box.hidden = !map;
  list.classList.toggle('is-only', !map);
  list.open = !map;
}

list.classList.add('is-only');
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  arrange();
  roomy.addEventListener('change', arrange);
}, { rootMargin: '700px 0px' }).observe(list);
