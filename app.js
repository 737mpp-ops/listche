'use strict';

const $ = id => document.getElementById(id);
const MM = 96 / 25.4; // CSS пиксели в 1 мм
const MARGIN = 5;     // поле на листа, мм

// Печатаемата площ е малко по-малка от листа, за да не излиза празна втора страница.
const PAPER = {
  a4:    { page: 'A4',          w: 200, h: 286 },
  photo: { page: '100mm 150mm', w: 90,  h: 139 }
};

const state = { mode: 'photos', photos: [], scans: [], passImg: null };

/* ---------- изображения ---------- */

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Снимката не може да се отвори.'));
    img.src = src;
  });
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// Намалява големите снимки, за да не свърши паметта на телефона.
async function readFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, 2200 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = makeCanvas(img.naturalWidth * k, img.naturalHeight * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const toJpeg = c => c.toDataURL('image/jpeg', 0.9);

// Изравнява осветлението: дели всеки пиксел на размазания фон около него.
function cleanDocument(source) {
  const w = source.width, h = source.height;
  const small = makeCanvas(w / 24, h / 24);
  small.getContext('2d').drawImage(source, 0, 0, small.width, small.height);
  const bg = makeCanvas(w, h);
  const bgCtx = bg.getContext('2d');
  bgCtx.imageSmoothingQuality = 'high';
  bgCtx.drawImage(small, 0, 0, w, h);

  const out = makeCanvas(w, h);
  const ctx = out.getContext('2d');
  ctx.drawImage(source, 0, 0);
  const data = ctx.getImageData(0, 0, w, h);
  const p = data.data;
  const b = bgCtx.getImageData(0, 0, w, h).data;
  const gray = (a, i) => 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
  for (let i = 0; i < p.length; i += 4) {
    const ratio = gray(p, i) / Math.max(1, gray(b, i));
    const v = Math.max(0, Math.min(255, (ratio - 0.55) / 0.37 * 255));
    p[i] = p[i + 1] = p[i + 2] = v;
  }
  ctx.putImageData(data, 0, 0);
  return out;
}

function rotate90(source) {
  const c = makeCanvas(source.height, source.width);
  const ctx = c.getContext('2d');
  ctx.translate(c.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(source, 0, 0);
  return c;
}

/* ---------- листове ---------- */

function el(className, style) {
  const node = document.createElement('div');
  node.className = className;
  Object.assign(node.style, style || {});
  return node;
}

function sheet(paper) {
  return el('sheet', { width: paper.w + 'mm', height: paper.h + 'mm' });
}

function imageCell(src, box, fit) {
  const cell = el('cell', { left: box.x + 'mm', top: box.y + 'mm', width: box.w + 'mm', height: box.h + 'mm' });
  const img = new Image();
  img.src = src;
  img.alt = '';
  img.style.objectFit = fit;
  cell.append(img);
  return cell;
}

// Завърта снимката, ако е легнала, а мястото е изправено (или обратното).
function oriented(photo, landscape) {
  if ((photo.canvas.width > photo.canvas.height) === landscape) return photo.src;
  return photo.turned ||= toJpeg(rotate90(photo.canvas));
}

const copiesOfPhotos = () => {
  const copies = Math.min(30, Math.max(1, Math.floor(Number($('copies').value)) || 1));
  return state.photos.flatMap(photo => Array(copies).fill(photo));
};

// Снимки с точен размер: пробва изправено и легнало и взима това, което събира повече.
function formatSheets(format) {
  const [fw, fh] = format.split('x').map(Number);
  const onPhotoPaper = $('photoPaper').value === 'photo';
  const paper = PAPER[onPhotoPaper ? 'photo' : 'a4'];
  const gap = 2;
  let layout;
  if (onPhotoPaper && fw === 100) {
    // 10×15 върху фотохартия 10×15: без полета, по цял лист.
    layout = { w: 99.5, h: 149, cols: 1, rows: 1, paper: { w: 99.5, h: 149 } };
  } else {
    const grid = (w, h) => ({ w, h, paper,
      cols: Math.floor((paper.w + gap) / (w + gap)), rows: Math.floor((paper.h + gap) / (h + gap)) });
    const upright = grid(fw, fh), turned = grid(fh, fw);
    layout = turned.cols * turned.rows > upright.cols * upright.rows ? turned : upright;
  }
  const { w, h, cols, rows } = layout;
  const per = cols * rows;
  const left = (layout.paper.w - cols * w - (cols - 1) * gap) / 2;
  const sheets = [];
  copiesOfPhotos().forEach((photo, i) => {
    const n = i % per;
    if (n === 0) sheets.push(sheet(layout.paper));
    const box = { x: left + (n % cols) * (w + gap), y: Math.floor(n / cols) * (h + gap), w, h };
    const cell = imageCell(oriented(photo, w > h), box, $('fit').value);
    cell.classList.add('cut');
    sheets[sheets.length - 1].append(cell);
  });
  return sheets;
}

function photoSheets() {
  const format = $('format').value;
  const fixed = format !== 'auto';
  $('perPageLabel').hidden = fixed;
  $('paperLabel').hidden = !fixed;
  $('formatHint').hidden = !fixed;
  const photoOption = $('photoPaper').options[1];
  photoOption.disabled = format === '130x180'; // не се събира на 10×15
  if (photoOption.disabled) $('photoPaper').value = 'a4';
  if (fixed) return formatSheets(format);
  const paper = PAPER.a4;
  const per = Number($('perPage').value);
  const [cols, rows] = { 1: [1, 1], 2: [1, 2], 4: [2, 2], 6: [2, 3], 9: [3, 3] }[per];
  const gap = 3;
  const w = (paper.w - 2 * MARGIN - gap * (cols - 1)) / cols;
  const h = (paper.h - 2 * MARGIN - gap * (rows - 1)) / rows;
  const items = copiesOfPhotos().map(photo => photo.src);
  const sheets = [];
  items.forEach((src, i) => {
    const n = i % per;
    if (n === 0) sheets.push(sheet(paper));
    const box = { x: MARGIN + (n % cols) * (w + gap), y: MARGIN + Math.floor(n / cols) * (h + gap), w, h };
    sheets[sheets.length - 1].append(imageCell(src, box, $('fit').value));
  });
  return sheets;
}

function passportCrop() {
  const img = state.passImg;
  const zoom = Number($('zoom').value);
  const ratio = 35 / 45;
  let w = img.width, h = w / ratio;
  if (h > img.height) { h = img.height; w = h * ratio; }
  w /= zoom; h /= zoom;
  const c = makeCanvas(413, 531); // 35×45 мм при 300 dpi
  c.getContext('2d').drawImage(img,
    (img.width - w) * Number($('panX').value), (img.height - h) * Number($('panY').value), w, h,
    0, 0, c.width, c.height);
  return toJpeg(c);
}

function passportSheets() {
  if (!state.passImg) return [];
  const paper = PAPER[$('passPaper').value];
  const count = Number($('passCount').value);
  const src = passportCrop();
  const page = sheet(paper);
  const gap = 3;
  const cols = 2;
  const left = (paper.w - cols * 35 - (cols - 1) * gap) / 2;
  for (let i = 0; i < count; i++) {
    const cell = el('pass', {
      left: left + (i % cols) * (35 + gap) + 'mm',
      top: 0.5 + Math.floor(i / cols) * 46.5 + 'mm' // 3 реда = 138,5 мм, побират се на 10×15
    });
    const img = new Image();
    img.src = src;
    img.alt = '';
    img.style.cssText = 'width:100%;height:100%';
    cell.append(img);
    page.append(cell);
  }
  return [page];
}

function scanSheets() {
  const paper = PAPER.a4;
  return state.scans.map(scan => {
    const page = sheet(paper);
    page.append(imageCell(scan.shown, { x: MARGIN, y: MARGIN, w: paper.w - 2 * MARGIN, h: paper.h - 2 * MARGIN }, 'contain'));
    return page;
  });
}

// Разделя текста на страници, като мери височината в скрит лист.
function textSheets() {
  const text = $('text').value.replace(/\s+$/, '');
  if (!text) return [];
  const paper = PAPER.a4;
  const size = $('size').value + 'pt';
  const probe = el('txt', { fontSize: size, position: 'absolute', visibility: 'hidden',
    inset: 'auto', left: '0', top: '0', width: paper.w - 2 * MARGIN + 'mm' });
  document.body.append(probe);
  const limit = (paper.h - 2 * MARGIN) * MM;
  const fits = s => { probe.textContent = s; return probe.offsetHeight <= limit; };
  const sheets = [];
  let rest = text;
  while (rest && sheets.length < 50) {
    let lo = 1, hi = rest.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (fits(rest.slice(0, mid))) lo = mid; else hi = mid - 1;
    }
    let cut = lo;
    if (cut < rest.length) {
      const space = Math.max(rest.lastIndexOf(' ', cut), rest.lastIndexOf('\n', cut));
      if (space > cut / 2) cut = space + 1;
    }
    const page = sheet(paper);
    const block = el('txt', { fontSize: size });
    block.textContent = rest.slice(0, cut);
    page.append(block);
    sheets.push(page);
    rest = rest.slice(cut);
  }
  probe.remove();
  if (rest) $('status').textContent = t('tooLong');
  return sheets;
}

/* ---------- преглед ---------- */

function fitPreview() {
  const max = Math.min(420, document.documentElement.clientWidth - 28);
  for (const holder of $('sheets').children) {
    const page = holder.firstChild;
    const w = parseFloat(page.style.width) * MM;
    const h = parseFloat(page.style.height) * MM;
    const k = Math.min(1, max / w);
    page.style.transform = `scale(${k})`;
    holder.style.width = w * k + 'px';
    holder.style.height = h * k + 'px';
  }
}

function render() {
  $('status').textContent = '';
  const build = { photos: photoSheets, passport: passportSheets, scan: scanSheets, text: textSheets }[state.mode];
  const sheets = build();
  $('sheets').replaceChildren(...sheets.map(page => {
    const holder = el('holder');
    holder.append(page);
    return holder;
  }));
  const paperId = state.mode === 'passport' ? $('passPaper').value
    : state.mode === 'photos' && $('format').value !== 'auto' ? $('photoPaper').value : 'a4';
  const borderless = state.mode === 'photos' && $('format').value === '100x150' && paperId === 'photo';
  $('pageSize').textContent = `@page { size: ${PAPER[paperId].page}; margin: ${borderless ? 0 : MARGIN}mm; }`;
  $('print').disabled = sheets.length === 0;
  if (sheets.length > 1) $('status').textContent ||= t('sheets', sheets.length);
  fitPreview();
}

/* ---------- готови файлове с текст ---------- */

// .docx е ZIP архив; текстът е в word/document.xml.
async function unzipEntry(buffer, wanted) {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip');
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const nameLength = view.getUint16(at + 28, true);
    if (new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength)) === wanted) {
      const method = view.getUint16(at + 10, true);
      const size = view.getUint32(at + 20, true);
      const local = view.getUint32(at + 42, true);
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = new Blob([new Uint8Array(buffer, start, size)]);
      if (method === 0) return data.text();
      return new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  throw new Error('missing entry');
}

function docxText(xml) {
  let out = '';
  const walk = node => {
    for (const child of node.children) {
      const name = child.localName;
      if (name === 'pPr' || name === 'rPr' || name === 'Fallback') continue;
      if (name === 't') out += child.textContent;
      else if (name === 'tab') out += '\t';
      else if (name === 'br' || name === 'cr') out += '\n';
      else walk(child);
      if (name === 'p') out += '\n';
    }
  };
  walk(new DOMParser().parseFromString(xml, 'application/xml').documentElement);
  return out;
}

async function readTextFile(file) {
  const buffer = await file.arrayBuffer();
  if (/\.docx$/i.test(file.name)) return docxText(await unzipEntry(buffer, 'word/document.xml'));
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(buffer);
  if (bytes.includes(0)) throw new Error('binary file');
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch { // стари файлове, които не са UTF-8
    return new TextDecoder({ bg: 'windows-1251', ru: 'windows-1251', el: 'windows-1253', tr: 'windows-1254', ro: 'windows-1250' }[lang] || 'windows-1252').decode(buffer);
  }
}

/* ---------- събития ---------- */

async function addFiles(input, handle) {
  const files = [...input.files];
  input.value = '';
  if (!files.length) return;
  $('status').textContent = t('loading');
  let failed = 0;
  for (const file of files) {
    try { handle(await readFile(file)); } catch { failed++; }
  }
  render();
  if (failed) $('status').textContent = t('failed', failed);
}

const addScan = canvas => state.scans.push({ canvas, shown: processScan(canvas) });
const processScan = canvas => toJpeg($('filter').value === 'doc' ? cleanDocument(canvas) : canvas);

$('photoFiles').addEventListener('change', e => addFiles(e.target, c => state.photos.push({ src: toJpeg(c), canvas: c })));
$('passFile').addEventListener('change', e => addFiles(e.target, c => {
  state.passImg = c;
  $('zoom').value = 1; $('panX').value = 0.5; $('panY').value = 0.5;
}));
$('textFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  $('status').textContent = t('loading');
  try {
    if (/\.(pdf|doc|rtf|odt)$/i.test(file.name)) throw new Error('unsupported');
    const text = (await readTextFile(file)).replace(/\r\n?/g, '\n').trim();
    if (!text) throw new Error('empty');
    $('text').value = text;
    render();
  } catch {
    render();
    $('status').textContent = t('failed', 1);
  }
});
for (const id of ['scanCamera', 'scanFiles']) {
  $(id).addEventListener('change', e => addFiles(e.target, addScan));
}

for (const id of ['format', 'photoPaper', 'perPage', 'fit', 'copies', 'passPaper', 'passCount', 'size']) {
  $(id).addEventListener('input', render);
}
for (const id of ['zoom', 'panX', 'panY', 'text']) {
  let timer;
  $(id).addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 120); });
}

$('filter').addEventListener('change', () => {
  for (const scan of state.scans) scan.shown = processScan(scan.canvas);
  render();
});

$('rotate').addEventListener('click', () => {
  const last = state.scans[state.scans.length - 1];
  if (!last) return;
  last.canvas = rotate90(last.canvas);
  last.shown = processScan(last.canvas);
  render();
});

document.querySelector('nav').addEventListener('click', e => {
  const mode = e.target.closest('button')?.dataset.mode;
  if (!mode) return;
  state.mode = mode;
  document.body.dataset.mode = mode;
  for (const b of document.querySelectorAll('nav button')) b.classList.toggle('on', b.dataset.mode === mode);
  for (const s of document.querySelectorAll('[data-panel]')) s.hidden = s.dataset.panel !== mode;
  render();
});

$('lang').addEventListener('change', e => {
  setLanguage(e.target.value);
  try { localStorage.setItem('lang', lang); } catch { /* без запомняне */ }
  render();
});

$('print').addEventListener('click', () => window.print());

$('clear').addEventListener('click', () => {
  if (state.mode === 'photos') state.photos = [];
  if (state.mode === 'passport') state.passImg = null;
  if (state.mode === 'scan') state.scans = [];
  if (state.mode === 'text') $('text').value = '';
  render();
});

window.addEventListener('resize', fitPreview);

/* ---------- инсталиране ---------- */

let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  $('install').hidden = false;
});
$('install').addEventListener('click', async () => {
  $('install').hidden = true;
  await installPrompt.prompt();
});

const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
$('iosHint').hidden = !isIos || navigator.standalone === true;
$('printHelp').dataset.i18n = isIos ? 'helpIos' : /android/i.test(navigator.userAgent) ? 'helpAndroid' : 'helpOther';

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

setLanguage(initialLanguage());
$('lang').value = lang;
render();
