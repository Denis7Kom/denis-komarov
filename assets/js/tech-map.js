// UC-DK-05, step 4: the technology map. The links are the data-in attributes of the list in index.html
const NS = 'http://www.w3.org/2000/svg';
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const roomy = matchMedia('(min-width: 900px)');
const box = document.querySelector('.tech-map');
const list = document.querySelector('.tech-list');
const hints = {
  en: 'Point at a technology, a group or a project.',
  ru: 'Наведи на технологию, группу или проект.',
  it: 'Passa su una tecnologia, un gruppo o un progetto.',
  de: 'Zeige auf eine Technologie, eine Gruppe oder ein Projekt.',
};
const hint = hints[root.lang] ?? hints.en;
const HEIGHT = 540;
let built = false;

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
          projects.set(id, { name: tile.dataset.name, kind: 'project' });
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
  const svg = make('svg', { viewBox: `0 0 ${width} ${HEIGHT}`, 'aria-hidden': 'true' });
  const line = document.createElement('p');
  line.className = 'tech-map-line';
  line.textContent = hint;
  box.append(svg, line);

  for (const link of links) svg.append(link.path = make('path', { pathLength: 1 }));
  for (const node of nodes) {
    node.g = make('g', { class: `is-${node.kind}` });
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

  let held = null;
  for (const node of nodes) {
    node.g.addEventListener('pointerenter', () => { if (!held) focus(node); });
    node.g.addEventListener('pointerleave', () => { if (!held) focus(null); });
    node.g.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse') { focus(node); return; }
      held = node;
      node.g.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    node.g.addEventListener('pointermove', (event) => {
      if (held !== node) return;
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
