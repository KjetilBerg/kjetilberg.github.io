// Kjetil's Static Library // libksl.a
// A terminal-flavoured catalogue with a hidden easter egg.

const TAGLINES = [
  "./ksl --list   # a collection of compiled curiosities",
  "./ksl --hint   # careful — one artifact is sealed",
  "./ksl --hello  # yes, recruiters welcome",
  "./ksl --deps   # zero runtime dependencies, one opinion",
  "./ksl --fetch  # retrieving artifacts from the stacks...",
  "./ksl --why    # segfault in curiosity.c",
  "./ksl --run    # process started. exit code: unknown",
];

async function loadProjects() {
  try {
    const res = await fetch('projects.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.statusText);
    return await res.json();
  } catch (e) {
    console.warn('projects.json failed to load:', e);
    return [];
  }
}

const $ = id => document.getElementById(id);
function el(tag, attrs = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === 'class') n.className = v;
    else if (k === 'style') n.setAttribute('style', v);
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  (Array.isArray(children) ? children : [children]).forEach(c => {
    if (c == null) return;
    n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  });
  return n;
}

const hex = n => '0x' + n.toString(16).padStart(3, '0').toUpperCase();
const slug = s => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// —— state ——————————————————————————————————
let projects = [];
let selected = 0;

// —— debug state machine ————————————————————
// 0 = untouched | 1 = filed | 2 = nm'd | 3 = unlocked
let debugState = 0;

// —— render tiles ————————————————————————————
function makeTile(p, i) {
  const name = slug(p.title);
  const delay = (i * 55) + 'ms';

  const tile = el('button', {
    class: 'tile',
    type: 'button',
    style: `--d:${delay}`,
    'data-index': i,
    'data-name': name,
    'aria-label': `Open ${p.title}`
  }, [
    el('div', { class: 'tile-head' }, [
      el('span', { class: 'tile-addr' }, hex(i + 1)),
      el('span', { class: 'tile-tag' }, (p.tag || 'object').toUpperCase())
    ]),
    el('h3', { class: 'tile-name' }, [
      document.createTextNode(name),
      el('span', { class: 'tile-ext' }, '.a')
    ]),
    el('p', { class: 'tile-desc' }, p.description || ''),
    el('div', { class: 'tile-meta' }, [
      el('span', { class: 'sym' }, `sym: ${(p.title || '').length + 7}`),
      el('span', {}, p.year || '----'),
      el('span', { class: 'tile-run' }, 'RUN')
    ]),
    el('div', { class: 'tile-bin' }, randHex())
  ]);
  tile.addEventListener('click', () => openModal(p, i));
  return tile;
}

function randHex() {
  const bytes = [];
  for (let i = 0; i < 40; i++) {
    bytes.push(Math.floor(Math.random() * 256).toString(16).padStart(2, '0'));
  }
  return bytes.join(' ');
}

function makeLockedTile(i) {
  const tile = el('button', {
    class: 'tile locked',
    type: 'button',
    style: `--d:${i * 55}ms`,
    'data-index': i,
    'data-name': '_classified_',
    'data-locked': '1',
    'aria-label': 'A classified artifact'
  }, [
    el('div', { class: 'tile-head' }, [
      el('span', { class: 'tile-addr' }, '0x???'),
      el('span', { class: 'tile-tag' }, 'ENCRYPTED')
    ]),
    el('h3', { class: 'tile-name' }, [
      document.createTextNode('_classified'),
      el('span', { class: 'tile-ext' }, '.a')
    ]),
    el('p', { class: 'tile-desc' }, 'A compiled object with no visible symbols. The header is intact; the body is noise.'),
    el('div', { class: 'tile-meta' }, [
      el('span', { class: 'sym' }, 'sym: ???'),
      el('span', {}, '----'),
      el('span', { class: 'tile-run' }, 'LOCKED')
    ]),
    el('div', { class: 'tile-bin' }, randHex()),
    el('div', { class: 'seal' }, 'SEALED')
  ]);
  tile.addEventListener('click', () => {
    if (tile.classList.contains('unlocked')) {
      openModal(secretProject, i);
    } else {
      const msgs = [
        'sealed. inspect with the right tools.',
        'one step closer. keep going.',
        'symbol unresolved. link it.',
      ];
      showToast(msgs[Math.min(debugState, 2)]);
      tile.animate(
        [{transform:'translateX(0)'},{transform:'translateX(-6px)'},{transform:'translateX(6px)'},{transform:'translateX(0)'}],
        {duration:360, easing:'ease-out'}
      );
    }
  });
  return tile;
}

const secretProject = {
  title: 'The Librarian',
  tag: 'easter egg',
  year: '∞',
  description: "You debugged the archive. The librarian tips his hat. Most visitors come for the catalogue and leave content; you stayed to poke around. He slides two things across the desk without a word: his dossier, and a key to the back room.",
  cv: '/cv?source=librarian',
  github: 'https://github.com/kjetilberg',
  secret: true
};

function renderGrid() {
  const grid = $('grid');
  grid.innerHTML = '';
  projects.forEach((p, i) => grid.appendChild(makeTile(p, i)));
  grid.appendChild(makeLockedTile(projects.length));
  $('count').textContent = String(projects.length + 1).padStart(2, '0');
  select(0);
}

// —— keyboard navigation ————————————————————
function tiles() { return [...document.querySelectorAll('.tile')] }
function select(i) {
  const ts = tiles();
  if (!ts.length) return;
  selected = (i + ts.length) % ts.length;
  ts.forEach((t, j) => t.classList.toggle('sel', j === selected));
  ts[selected].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function cols() {
  const grid = $('grid');
  const style = getComputedStyle(grid);
  return style.gridTemplateColumns.split(' ').length || 1;
}

document.addEventListener('keydown', e => {
  // avoid hijacking when the user is typing in the cli
  if (document.activeElement === $('cli')) {
    if (e.key === 'Escape') $('cli').blur();
    return;
  }
  if ($('modal').getAttribute('aria-hidden') === 'false') {
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key === 'ArrowUp')   { e.preventDefault(); $('m-output').scrollBy(0, -60); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); $('m-output').scrollBy(0,  60); return; }
    if (e.key === 'Tab') {
      const links = [...$('m-links').querySelectorAll('a')];
      e.preventDefault();
      if (!links.length) return;
      const idx = links.indexOf(document.activeElement);
      // if focus is not on a link, start from beginning (or end for shift-tab)
      const next = idx === -1
        ? (e.shiftKey ? links.length - 1 : 0)
        : (e.shiftKey ? (idx - 1 + links.length) % links.length : (idx + 1) % links.length);
      links[next].focus();
      return;
    }
    return;
  }
  const n = tiles().length;
  if (!n) return;
  switch (e.key) {
    case 'ArrowRight': e.preventDefault(); select(selected + 1); break;
    case 'ArrowLeft':  e.preventDefault(); select(selected - 1); break;
    case 'ArrowDown':  e.preventDefault(); select(selected + cols()); break;
    case 'ArrowUp':    e.preventDefault(); select(selected - cols()); break;
    case 'Enter':      e.preventDefault(); tiles()[selected]?.click(); break;
    case '/':          e.preventDefault(); $('cli').focus(); break;
    case 'Escape':     closeModal(); break;
  }
});

// —— modal ——————————————————————————————————
function manPage(p, i) {
  const pad = (s, n) => s + ' '.repeat(Math.max(0, n - s.length));
  const symCount = (p.title || '').length + 7;
  const size = 1000 + (i * 137) % 8000;
  const dewey = (100 + i * 37 % 800) + '.' + String((i * 13) % 99).padStart(2, '0');

  const lines = [
    `<span class="t">${p.title}</span>`,
    '',
    `<span class="c">NAME</span>`,
    `  ${slug(p.title)}.a — ${p.tag || 'object'}`,
    '',
    `<span class="c">SYNOPSIS</span>`,
    `  <span class="k">#include</span> <span class="v">&lt;ksl/${slug(p.title)}.h&gt;</span>`,
    `  <span class="k">gcc</span> main.c -lksl_${slug(p.title)}`,
    '',
    `<span class="c">METADATA</span>`,
    `  ${pad('address', 10)} <span class="v">${hex(i + 1)}</span>`,
    `  ${pad('catalog', 10)} <span class="v">${dewey}</span>`,
    `  ${pad('symbols', 10)} <span class="v">${symCount}</span>`,
    `  ${pad('size', 10)} <span class="v">${size} bytes</span>`,
    `  ${pad('year', 10)} <span class="v">${p.year || '----'}</span>`,
    `  ${pad('tag', 10)} <span class="v">${p.tag || '—'}</span>`,
    '',
    `<span class="c">DESCRIPTION</span>`,
  ];
  // word-wrap description at ~64 chars
  const words = (p.description || '').split(/\s+/);
  let line = '  ';
  for (const w of words) {
    if ((line + w).length > 64) { lines.push(line); line = '  '; }
    line += w + ' ';
  }
  if (line.trim()) lines.push(line);

  if (p.secret) {
    lines.push('', `<span class="c">NOTE</span>`);
    lines.push('  <span class="v">You found the game. Thank you for playing.</span>');
  }
  return lines.join('\n');
}

function openModal(p, i) {
  $('m-path').textContent = `~/ksl/artifacts/${slug(p.title)}.a`;
  $('m-num').textContent = p.secret ? '0x???' : hex(i + 1);
  $('m-output').innerHTML = manPage(p, i);

  const links = $('m-links');
  links.innerHTML = '';
  if (p.secret) {
    if (p.cv) {
      links.appendChild(el('a', { href: p.cv, target: '_blank', rel: 'noopener' },
        '[ cat   dossier.pdf ]'));
    }
    if (p.github) {
      links.appendChild(el('a', { class: 'sec', href: p.github, target: '_blank', rel: 'noopener' },
        '[ ls    ~/github ]'));
    }
  } else {
    if (p.demo) {
      links.appendChild(el('a', { href: p.demo, target: '_blank', rel: 'noopener' }, '[ ./run  live demo ]'));
    }
    if (p.repo) {
      links.appendChild(el('a', { class: 'sec', href: p.repo, target: '_blank', rel: 'noopener' },
        '[ cat   source ]'));
    }
  }

  $('modal').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  const firstLink = $('m-links').querySelector('a');
  setTimeout(() => (firstLink || document.querySelector('.modal-card')).focus(), 50);
}
function closeModal() {
  $('modal').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}
// Re-trap focus when the browser tab regains focus while the modal is open
window.addEventListener('focus', () => {
  if ($('modal').getAttribute('aria-hidden') === 'false') {
    const card = document.querySelector('.modal-card');
    if (!card.contains(document.activeElement)) {
      const firstLink = $('m-links').querySelector('a');
      (firstLink || card).focus();
    }
  }
});
document.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) closeModal();
});

// —— hero typing effect ——————————————————————
function typeTag() {
  const target = $('typed');
  let i = 0, j = 0;
  const line = () => TAGLINES[i % TAGLINES.length];
  (function tick() {
    target.textContent = line().slice(0, j);
    if (j < line().length) { j++; setTimeout(tick, 38); }
    else {
      setTimeout(() => {
        (function erase() {
          target.textContent = line().slice(0, j);
          if (j > 0) { j--; setTimeout(erase, 18); }
          else { i++; setTimeout(tick, 260); }
        })();
      }, 2200);
    }
  })();
}

// —— manifest pre block ——————————————————————
function warningsLine() {
  return debugState >= 3
    ? `<span class="k">warnings</span> = <span class="v">0</span> <span class="c">// _classified.a: symbol resolved</span>`
    : `<span class="k">warnings</span> = <span class="v">1</span> <span class="c">// _classified.a: symbol unresolved</span>`;
}
function renderManifest() {
  const now = new Date();
  const year = now.getFullYear();
  const lines = [
    `<span class="c">// libksl.a — static-linked library</span>`,
    `<span class="k">author</span>   = <span class="v">"Kjetil Berg"</span>`,
    `<span class="k">volumes</span>  = <span class="v">${projects.length + 1}</span>`,
    `<span class="k">hosting</span>  = <span class="v">"github pages"</span>`,
    `<span class="k">built</span>    = <span class="v">"${year}-by-hand"</span>`,
    warningsLine(),
    `<span class="k">status</span>   = <span class="v">"open for work"</span>`,
  ];
  $('manifest').innerHTML = lines.join('\n');
}

// —— clock ——————————————————————————————————
function tickClock() {
  const now = new Date();
  $('clock').textContent =
    `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
}
setInterval(tickClock, 1000);

// —— toast ——————————————————————————————————
let toastTimer;
function showToast(text, ms = 2800) {
  $('toast-text').textContent = text;
  $('toast').setAttribute('aria-hidden', 'false');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').setAttribute('aria-hidden', 'true'), ms);
}

// —— CLI command handler ——————————————————————
const COMMANDS = {
  help: () => 'commands: help · ls · whoami · cat <name> · run <name> · hint · clear · sudo',
  ls:   () => projects.map((p, i) => `${hex(i + 1)}  ${slug(p.title)}.a`).join('  '),
  whoami: () => 'visitor @ libksl.a — welcome, stay as long as you like',
  hint: () => 'inspect the sealed object. you know the tools.',
  clear: () => { showToast('screen is already pretty clean'); return ''; },
  sudo: () => 'nice try.',
  make: (arg) => arg === 'secret' ? 'make: nothing to link yet. try file(1).' : `make: nothing to do for '${arg || ''}'`,
  cat:  (arg) => runByName(arg, 'cat'),
  run:  (arg) => runByName(arg, 'run'),
  open: (arg) => runByName(arg, 'open'),
  file: (arg) => {
    if (!arg) return 'file: missing argument';
    const target = arg.replace(/\.a$/, '').toLowerCase();
    if (target === '_classified') {
      if (debugState >= 1) return 'file: _classified.a: ELF 64-bit LSB, stripped.';
      debugState = 1; updateDebugBar();
      return 'file: _classified.a: ELF 64-bit LSB, stripped. try: nm _classified';
    }
    if (projects.some(p => slug(p.title) === target))
      return `file: ${target}.a: current ar archive, not stripped`;
    return `file: ${arg}: no such file`;
  },
  nm: (arg) => {
    if (!arg) return 'nm: missing argument';
    const target = arg.replace(/\.a$/, '').toLowerCase();
    if (target === '_classified') {
      if (debugState < 1) return 'nm: _classified.a: not yet inspected. try file first.';
      if (debugState >= 2) return 'nm: _classified.a: 1 undefined symbol: _librarian.';
      debugState = 2; updateLockedTileSym(); updateDebugBar();
      return 'nm: _classified.a: 1 undefined symbol: _librarian. try: link _classified';
    }
    const p = projects.find(pp => slug(pp.title) === target);
    if (p) return `nm: ${target}.a: ${(p.title.length + 7)} symbols, no undefined references`;
    return `nm: ${arg}: no such file`;
  },
  link: (arg) => {
    if (!arg) return 'link: missing argument';
    const target = arg.replace(/\.a$/, '').toLowerCase();
    if (target === '_classified') {
      if (debugState < 2) return 'link: _classified.a: unresolved symbols. run nm first.';
      if (debugState >= 3) return 'link: _classified.a: already linked.';
      debugState = 3; updateDebugBar();
      showToast('link: symbol resolved. seal released.', 3600);
      setTimeout(unlockSecret, 900);
      return '';
    }
    if (projects.some(p => slug(p.title) === target))
      return `link: ${target}.a: nothing to resolve`;
    return `link: ${arg}: no such object`;
  },
};
function runByName(arg, verb) {
  if (!arg) return `${verb}: missing argument`;
  const target = arg.replace(/\.a$/, '').toLowerCase();
  const idx = projects.findIndex(p => slug(p.title) === target);
  if (idx >= 0) { openModal(projects[idx], idx); return `${verb}: opened ${target}.a`; }
  if (target === '_classified' || target === 'secret' || target === 'librarian') {
    const locked = document.querySelector('.tile.locked');
    if (locked?.classList.contains('unlocked')) {
      openModal(secretProject, projects.length);
      return `${verb}: opened _classified.a`;
    }
    if (verb === 'cat') return 'binary object. readable with file(1).';
    return `${verb}: permission denied (sealed)`;
  }
  return `${verb}: ${target}.a: no such artifact`;
}

const cli = $('cli');
const history = [];
let hIdx = 0;

cli.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const raw = cli.value.trim();
    if (!raw) return;
    history.push(raw); hIdx = history.length;
    const [cmd, ...rest] = raw.split(/\s+/);
    const fn = COMMANDS[cmd.toLowerCase()];
    const out = fn ? fn(rest.join(' ')) : `ksl: command not found: ${cmd}`;
    if (out) showToast(out, 3600);
    cli.value = '';
  } else if (e.key === 'ArrowUp') {
    if (hIdx > 0) { hIdx--; cli.value = history[hIdx] || ''; }
    e.preventDefault();
  } else if (e.key === 'ArrowDown') {
    if (hIdx < history.length) { hIdx++; cli.value = history[hIdx] || ''; }
    e.preventDefault();
  }
});

// —— debug bar helpers ———————————————————————
function updateDebugBar() {
  const el = $('bug-count');
  if (debugState === 0) el.textContent = 'DEBUG\u00a00/3';
  else if (debugState === 1) el.textContent = 'DEBUG\u00a01/3';
  else if (debugState === 2) el.textContent = 'DEBUG\u00a02/3';
  else el.textContent = 'SYMBOLS\u00a0RESOLVED';
}
function updateLockedTileSym() {
  const sym = document.querySelector('.tile.locked .sym');
  if (sym) sym.textContent = 'sym: 1 (unresolved)';
}

// —— konami code ——————————————————————————————
const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown',
                'ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
let konamiIdx = 0;
document.addEventListener('keydown', e => {
  if (document.activeElement === $('cli')) return;
  if (e.key === KONAMI[konamiIdx]) {
    konamiIdx++;
    if (konamiIdx === KONAMI.length) {
      konamiIdx = 0;
      if (debugState < 3) {
        debugState = 3; updateDebugBar();
        showToast('authentication override. clearance granted.', 4000);
        setTimeout(unlockSecret, 900);
      }
    }
  } else {
    konamiIdx = e.key === KONAMI[0] ? 1 : 0;
  }
});

function unlockSecret() {
  const locked = document.querySelector('.tile.locked');
  if (!locked) return;
  renderManifest();
  locked.classList.add('unlocked');
  locked.querySelector('.tile-name').firstChild.textContent = 'librarian';
  locked.querySelector('.tile-desc').textContent =
    "Thank you for playing. There is one more artifact on the shelf, and it would like to say hello.";
  locked.querySelector('.tile-addr').textContent = '0xBEE';
  locked.querySelector('.tile-tag').textContent = 'UNLOCKED';
  locked.querySelector('.sym').textContent = 'sym: ∞';
  locked.querySelector('.tile-run').textContent = 'OPEN';
  locked.animate(
    [{transform:'scale(1)'},{transform:'scale(1.05)'},{transform:'scale(1)'}],
    {duration:600, easing:'ease-out'}
  );
}

// —— boot ——————————————————————————————————————
(async function boot() {
  projects = await loadProjects();
  renderManifest();
  renderGrid();
  typeTag();
  tickClock();
})();
