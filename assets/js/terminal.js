// UC-DK-05, step 5: the terminal. Its answers are read from this page, so they are always in its language
const words = {
  en: { hello: 'Hi! Type help to see the commands.', projects: 'list of projects', open: 'open a project, for example: open 1', skills: 'technologies', about: 'about Denis', contacts: 'how to reach Denis', clear: 'clear the screen', unknown: 'Unknown command. Type help.', number: 'There is no project with this number. Type projects.', opening: 'Opening', none: 'This project has no page to open.', goto: 'go to a section, for example: goto contact', noSection: 'There is no such section. Sections:' },
  ru: { hello: 'Привет! Введи help, чтобы увидеть команды.', projects: 'список проектов', open: 'открыть проект, например: open 1', skills: 'технологии', about: 'о Денисе', contacts: 'как связаться с Денисом', clear: 'очистить экран', unknown: 'Нет такой команды. Введи help.', number: 'Нет проекта с таким номером. Введи projects.', opening: 'Открываю', none: 'У этого проекта нет страницы.', goto: 'перейти к разделу, например: goto contact', noSection: 'Нет такого раздела. Разделы:' },
  it: { hello: 'Ciao! Scrivi help per vedere i comandi.', projects: 'elenco dei progetti', open: 'apri un progetto, per esempio: open 1', skills: 'tecnologie', about: 'su Denis', contacts: 'come contattare Denis', clear: 'pulisci lo schermo', unknown: 'Comando sconosciuto. Scrivi help.', number: 'Nessun progetto con questo numero. Scrivi projects.', opening: 'Apro', none: 'Questo progetto non ha una pagina da aprire.', goto: 'vai a una sezione, per esempio: goto contact', noSection: 'Nessuna sezione con questo nome. Sezioni:' },
  de: { hello: 'Hallo! Tippe help, um die Befehle zu sehen.', projects: 'Liste der Projekte', open: 'Projekt öffnen, zum Beispiel: open 1', skills: 'Technologien', about: 'über Denis', contacts: 'Kontakt zu Denis', clear: 'Bildschirm leeren', unknown: 'Unbekannter Befehl. Tippe help.', number: 'Kein Projekt mit dieser Nummer. Tippe projects.', opening: 'Öffne', none: 'Dieses Projekt hat keine Seite zum Öffnen.', goto: 'zu einem Abschnitt gehen, zum Beispiel: goto contact', noSection: 'Diesen Abschnitt gibt es nicht. Abschnitte:' },
};
const say = words[document.documentElement.lang] ?? words.en;
const section = document.querySelector('#terminal');
const log = section.querySelector('.console-log');
const form = section.querySelector('.console-form');
const input = section.querySelector('.console-input');
const keys = section.querySelector('.console-keys');
const clean = (node) => node.textContent.trim().replace(/\s+/g, ' ');

function print(text, link = '', className = '') {
  const row = document.createElement('p');
  row.className = className;
  row.append(text);
  if (link) {
    const anchor = document.createElement('a');
    anchor.href = link;
    if (link.startsWith('http')) { anchor.target = '_blank'; anchor.rel = 'noopener noreferrer'; }
    anchor.textContent = link.replace(/^mailto:|\?.*$/g, '');
    row.append(anchor);
  }
  log.append(row);
}

const projects = [...document.querySelectorAll('.tile')].map((tile) => {
  const story = document.querySelector(`#case-${tile.dataset.project}`) ?? tile;
  return { title: clean(tile.querySelector('h3, strong')), link: story.querySelector('a.project-link')?.href };
});

const sections = [...document.querySelectorAll('main section[id]')].map(({ id }) => id);

const commands = {
  help() { for (const name of ['projects', 'open', 'goto', 'skills', 'about', 'contacts', 'clear']) print(`${name.padEnd(10)}${say[name]}`); },
  projects() { projects.forEach(({ title }, i) => print(`${String(i + 1).padStart(2)}  ${title}`)); },
  open(argument) {
    const project = /^\d+$/.test(argument) ? projects[argument - 1] : null;
    if (!project) print(say.number);
    else if (!project.link) print(say.none);
    else {
      print(`${say.opening} `, project.link);
      log.lastElementChild.querySelector('a').click();
    }
  },
  goto(argument) {
    const target = sections.find((id) => id === argument.replace('#', ''));
    if (!target) { print(`${say.noSection} ${sections.join(', ')}`); return; }
    print(`${say.opening} `, `#${target}`);
    log.lastElementChild.querySelector('a').click();
  },
  skills() {
    for (const group of document.querySelectorAll('.stack-group')) {
      print(`${clean(group.querySelector('strong'))}: ${[...group.querySelectorAll('li')].map(clean).join(', ')}`);
    }
  },
  about() { document.querySelectorAll('.hero-text span').forEach((part) => print(clean(part))); },
  contacts() { document.querySelectorAll('.contact-link').forEach((link) => print(`${clean(link.firstElementChild)}: `, link.href)); },
  clear() { log.replaceChildren(); },
};

function run(text) {
  const [name, argument = ''] = text.trim().toLowerCase().split(/\s+/);
  if (!name) return;
  print(`➜ ${text.trim()}`, '', 'is-command');
  if (Object.hasOwn(commands, name)) commands[name](argument);
  else print(say.unknown);
  log.scrollTop = log.scrollHeight;
}

const past = [];
let step = 0;
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (input.value.trim()) past.push(input.value);
  step = past.length;
  run(input.value);
  input.value = '';
});
// Tab completes only what has been started, so the keyboard never gets stuck in the field
input.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab' || event.shiftKey || !input.value.trim()) return;
  const [, before, word] = input.value.toLowerCase().match(/^\s*(goto\s+)?(\S*)$/) ?? [];
  if (!word) return;
  const fits = (before ? sections : Object.keys(commands)).filter((name) => name.startsWith(word) && name !== word);
  if (!fits.length) return;
  event.preventDefault();
  input.value = `${before ?? ''}${fits[0]}${['open', 'goto'].includes(fits[0]) ? ' ' : ''}`;
});
input.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
  event.preventDefault();
  step = Math.min(past.length, Math.max(0, step + (event.key === 'ArrowUp' ? -1 : 1)));
  input.value = past[step] ?? '';
});
for (const name of ['help', 'projects', 'open 1', 'goto contact', 'skills', 'about', 'contacts', 'clear']) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.addEventListener('click', () => run(name));
  keys.append(button);
}
print(say.hello);
section.hidden = false;
