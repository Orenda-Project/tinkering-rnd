#!/usr/bin/env node
// Assemble a post page from the writer's files. Node 18+, no dependencies.
//
//   node _work/assemble.mjs                       # uses _work/post-body.html + _work/meta.json
//   node _work/assemble.mjs --body X --meta Y     # other inputs
//   node _work/assemble.mjs --root /tmp/copy      # write into another copy of the site
//   node _work/assemble.mjs --placeholder         # render the page with an empty body marker only
//                                                 # (no home/feed/sitemap changes, no image copy)
//
// meta.json fields (aliases in brackets):
//   slug            folder name under posts/ (default: molde-tiny-app-builder)
//   title           page title and h1
//   description     one or two sentences (summary)
//   date            publication date, YYYY-MM-DD (published)
//   checked         last-checked date, YYYY-MM-DD (last_checked, default: date)
//   stage           Research | Prototype | Shipped
//   code_url        link for the status strip (code, repo)
//   code_label      link text (default: the URL without https://)
//   reading_minutes optional override of the computed reading time
//
// Body rules applied here: tables get a scroll wrapper, pre blocks become keyboard
// scrollable, images get width/height and lazy loading, image paths like img/x.png
// become x.png (images are copied from _work/img into the post folder).
// The script is idempotent: running it twice gives the same files.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };

const ROOT = path.resolve(opt('root', path.join(here, '..')));
const BODY = path.resolve(opt('body', path.join(here, 'post-body.html')));
const META = path.resolve(opt('meta', path.join(here, 'meta.json')));
const IMG = path.resolve(opt('img', path.join(here, 'img')));
const BASE = 'https://orenda-project.github.io/tinkering-rnd/';
const PLACEHOLDER = flag('placeholder');

const die = (m) => { console.error('assemble: ' + m); process.exit(1); };
const warn = (m) => console.warn('warning: ' + m);
const read = (p) => fs.readFileSync(p, 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonLd = (s) => JSON.stringify(s).replace(/</g, '\\u003c');

// ---------- meta ----------
let meta = {};
if (fs.existsSync(META)) meta = JSON.parse(read(META));
else if (!PLACEHOLDER) die(`meta file not found: ${META}`);
const m = {
  slug: meta.slug || 'molde-tiny-app-builder',
  title: meta.title,
  description: meta.description || meta.summary,
  date: meta.date || meta.published,
  stage: meta.stage || 'Research',
  code_url: meta.code_url || meta.code || meta.repo,
};
m.checked = meta.checked || meta.last_checked || m.date;
m.code_label = meta.code_label || (/github\.com/.test(m.code_url || '') ? 'GitHub' : (m.code_url || '').replace(/^https?:\/\//, '').split('/')[0]);
for (const k of ['title', 'description', 'date', 'code_url']) if (!m[k]) die(`meta.${k} is missing`);
for (const k of ['date', 'checked']) if (!/^\d{4}-\d{2}-\d{2}$/.test(m[k])) die(`meta.${k} must be YYYY-MM-DD, got "${m[k]}"`);
if (!/^[a-z0-9][a-z0-9-]*$/.test(m.slug)) die(`bad slug "${m.slug}"`);
if (!['research', 'prototype', 'shipped'].includes(m.stage.toLowerCase())) warn(`stage "${m.stage}" is not Research, Prototype or Shipped`);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const shortDate = (d) => { const [y, mo, da] = d.split('-').map(Number); return `${da} ${MONTHS[mo - 1].slice(0, 3)} ${y}`; };
const longDate = (d) => { const [y, mo, da] = d.split('-').map(Number); return `${da} ${MONTHS[mo - 1]} ${y}`; };

// ---------- body ----------
function imageSize(file) {
  try {
    const b = fs.readFileSync(file);
    if (b.slice(1, 4).toString() === 'PNG') return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const t = b[i + 1];
        if (t >= 0xc0 && t <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(t)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch { /* fall through */ }
  return null;
}

function processBody(html, postDir) {
  // image paths: img/x.png, ../img/x.png, _work/img/x.png -> x.png
  html = html.replace(/(src|href)="(?:\.{1,2}\/)*(?:_work\/)?img\//g, '$1="');
  html = html.replace(/\b(src|href)="\.\/(?!\.)/g, '$1="');
  // images: lazy, async decode, width/height from the file, alt check
  html = html.replace(/<img\b([^>]*?)\/?>/g, (all, attrs) => {
    if (!/\balt=/.test(attrs)) warn(`image without alt: ${attrs.slice(0, 80)}`);
    let a = attrs;
    if (!/\bloading=/.test(a)) a += ' loading="lazy"';
    if (!/\bdecoding=/.test(a)) a += ' decoding="async"';
    const src = /\bsrc="([^"]+)"/.exec(a);
    if (src && !/\bwidth=/.test(a) && !/^https?:/.test(src[1])) {
      const f = [path.join(postDir, src[1]), path.join(IMG, src[1])].find((p) => fs.existsSync(p));
      const s = f && imageSize(f);
      if (s) { a += ` width="${s.w}" height="${s.h}"`; if (s.w < 700 && !/\bstyle=/.test(a)) a += ` style="max-width:min(100%,${Math.round(s.w * 1.5)}px)"`; }
    }
    return `<img${a.replace(/\s+$/, '')}>`;
  });
  // links: no line break between a link and the punctuation after it; URL-like link text may break after slashes
  html = html.replace(/<a\b([^>]*)>([^<]*)<\/a>([.,;:!?)])/g, (all, at, txt, punct) => `<a${at}>${txt.includes('/') ? txt.replace(/\//g, '/<wbr>') : txt}</a>\u2060${punct}`);
  html = html.replace(/<a\b([^>]*)>([^<]*\/[^<]*)<\/a>(?!\u2060)/g, (all, at, txt) => txt.includes('<wbr>') ? all : `<a${at}>${txt.replace(/\//g, '/<wbr>')}</a>`);
  // paragraphs: glue the last two words (only when they are short) so the last line is never one word
  html = html.replace(/<p>([\s\S]*?)<\/p>/g, (all, inner) => {
    const i = inner.lastIndexOf('>') + 1;
    const head = inner.slice(0, i), tail = inner.slice(i);
    const w = tail.trim().split(/ +/);
    if (w.length < 4 || w.slice(-2).join(' ').length > 14 || /&nbsp;|\u00a0/.test(tail.slice(-20))) return all;
    return `<p>${head}${tail.replace(/ +([^ ]+)\s*$/, '&nbsp;$1')}</p>`;
  });
  // table cells: keep hyphenated tokens like pre-release and 0.7.0-dev on one line
  html = html.replace(/(<(?:td|th)\b[^>]*>)([\s\S]*?)(<\/(?:td|th)>)/g, (all, o, inner, c) =>
    o + inner.split(/(<[^>]+>)/).map((seg) => seg.startsWith('<') ? seg : seg.replace(/[\w.]+-[\w.]+/g, (t) => (t.length <= 16 ? `<span class="nowrap">${t}</span>` : t))).join('') + c);
  // keyboard-scrollable code blocks
  html = html.replace(/<pre(?![^>]*\btabindex=)([^>]*)>/g, '<pre tabindex="0" role="region" aria-label="Code example"$1>');
  // four-column tables: the last (note) column gets more width on phones
  html = html.replace(/<table\b([^>]*)>([\s\S]*?)<\/table>/g, (all, at, rest) => {
    const th = (/<thead[\s\S]*?<\/thead>/.exec(rest) || [''])[0];
    const n = (th.match(/<th\b/g) || []).length;
    return n === 4 && !/class=/.test(at) ? `<table${at} class="last-wide">${rest}</table>` : all;
  });
  // tables with a header row: label every body cell so phones can show stacked cards
  html = html.replace(/<table\b[\s\S]*?<\/table>/g, (t) => {
    const head = /<thead[\s\S]*?<tr[^>]*>([\s\S]*?)<\/tr>/.exec(t);
    const ncols = head ? [...head[1].matchAll(/<th\b/g)].length : 0;
    if (!head || ncols < 5 || /\bclass="[^"]*\bstack\b/.test(t.slice(0, 60))) return t;
    const labels = [...head[1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((x) => x[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
    t = t.replace(/<table\b([^>]*)>/, (a, at) => `<table${at} class="stack">`);
    return t.replace(/<tbody[\s\S]*?<\/tbody>/, (tb) => tb.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/g, (tr) => {
      let i = -1;
      return tr.replace(/<(td|th)\b([^>]*)>/g, (a, tag, at) => {
        i++;
        if (tag !== 'td' || /data-label=/.test(at) || !labels[i]) return a;
        return `<td${at} data-label="${esc(labels[i])}">`;
      });
    }));
  });
  // tables: wrap unless already inside .table-scroll; visible caption goes outside the scroll box
  html = html.replace(/(<div class="table-scroll"[^>]*>\s*)?<table\b[\s\S]*?<\/table>/g, (all, wrapped) => {
    if (wrapped) return all;
    const cap = /<caption[^>]*>([\s\S]*?)<\/caption>/.exec(all);
    const label = cap ? cap[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : 'Table';
    const visible = cap ? `<div class="table-cap" aria-hidden="true">${cap[1].trim()}</div>\n` : '';
    return `<div class="table-wrap">\n${visible}<div class="table-scroll" role="region" aria-label="${esc(label)}" tabindex="0">\n${all}\n</div>\n</div>`;
  });
  // diagrams: scroll box so text stays readable on phones (add class="fit" to a wrapper to opt out)
  html = html.replace(/(<div class="svg-scroll[^>]*>\s*)?<svg\b[\s\S]*?<\/svg>/g, (all, wrapped) => {
    if (wrapped) return all;
    const t = /<title[^>]*>([\s\S]*?)<\/title>/.exec(all);
    const vb = /viewBox="[\d.\s-]*?([\d.]+)\s+[\d.]+"/.exec(all);
    const narrow = vb && Number(vb[1]) <= 520; // drawn for phones: no scroll box needed
    return narrow
      ? `<div class="svg-scroll tall">${all}</div>`
      : `<div class="svg-scroll" role="group" aria-label="${esc(t ? t[1].replace(/<[^>]+>/g, '').trim() : 'Diagram')}" tabindex="0">${all}</div>`;
  });
  if (/<h1\b/.test(html)) warn('body contains an <h1>; the page title is already the h1');
  if (/!\s*(<|$)/m.test(html.replace(/<pre[\s\S]*?<\/pre>/g, '').replace(/<[^>]+>/g, '\n'))) warn('body contains an exclamation mark outside code');
  return html;
}

function addIds(html) {
  const used = new Set();
  const toc = [];
  html = html.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/g, (all, at, inner) => {
    const text = inner.replace(/<[^>]+>/g, '').trim();
    let id = (/\bid="([^"]+)"/.exec(at) || [])[1];
    if (!id) {
      id = text.toLowerCase().replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'section';
      while (used.has(id)) id += '-2';
      at += ` id="${id}"`;
    }
    used.add(id); toc.push([id, text]);
    return `<h2${at}>${inner}</h2>`;
  });
  return { html, toc };
}

function readingMinutes(html) {
  const text = html.replace(/<(pre|svg|script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
  const words = (text.match(/[\p{L}\p{N}'’-]+/gu) || []).length;
  return Math.max(1, Math.ceil(words / 220));
}

// ---------- page ----------
const postDir = path.join(ROOT, 'posts', m.slug);
const tpl = read(path.join(ROOT, '_template', 'index.html'));
let body = '';
let toc = [];
let minutes = meta.reading_minutes || 1;
if (!PLACEHOLDER) {
  if (!fs.existsSync(BODY)) die(`body file not found: ${BODY}`);
  const raw = read(BODY);
  const ided = addIds(processBody(raw, postDir));
  body = ided.html; toc = ided.toc;
  minutes = meta.reading_minutes || readingMinutes(raw);
}

const stageClass = ['research', 'prototype', 'shipped'].includes(m.stage.toLowerCase()) ? `stage-${m.stage.toLowerCase()}` : '';
const ogFile = path.join(postDir, 'og.png');
const tocLinks = toc.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('');
const tokens = {
  CHECKED_SHORT: shortDate(m.checked),
  PUBLISHED_ITEM: m.date !== m.checked ? `<div><dt>Published</dt><dd><time datetime="${m.date}">${shortDate(m.date)}</time></dd></div>` : '',
  OG_IMAGE: BASE + (fs.existsSync(ogFile) ? `posts/${m.slug}/og.png` : 'assets/og.png'),
  OG_ALT: esc(m.title),
  TOC_M: toc.length >= 4 ? `<details class="toc toc-m"><summary>Contents</summary><ol>${tocLinks}</ol></details>` : '',
  TOC_D: toc.length >= 4 ? `<nav class="toc toc-d" aria-label="Contents"><p class="toc-d-title">Contents</p><ol>${tocLinks}</ol></nav>` : '',
  TITLE: esc(m.title), TITLE_JSON: jsonLd(m.title),
  DESCRIPTION: esc(m.description), DESCRIPTION_JSON: jsonLd(m.description),
  SLUG: m.slug, DATE: m.date, DATE_LONG: longDate(m.date),
  CHECKED: m.checked, CHECKED_LONG: longDate(m.checked),
  STAGE: esc(m.stage), STAGE_CLASS: stageClass,
  CODE_URL: esc(m.code_url), CODE_LABEL: esc(m.code_label),
  READING: String(minutes),
};
let page = tpl.replace(/^.*<!-- TEMPLATE-ONLY -->.*\n/m, '');
page = page.replace(/\{\{([A-Z_]+)\}\}/g, (all, k) => (k in tokens ? tokens[k] : all));
page = page.replace('<!-- POST-BODY --><!-- /POST-BODY -->', PLACEHOLDER ? '<!-- POST-BODY --><!-- /POST-BODY -->' : body.trim());
fs.mkdirSync(postDir, { recursive: true });
fs.writeFileSync(path.join(postDir, 'index.html'), page);
console.log(`wrote posts/${m.slug}/index.html (${minutes} min read)`);

if (PLACEHOLDER) { console.log('placeholder mode: home, feed, sitemap and images untouched'); process.exit(0); }

// ---------- images ----------
if (fs.existsSync(IMG)) {
  let n = 0;
  for (const f of fs.readdirSync(IMG)) {
    const src = path.join(IMG, f);
    if (fs.statSync(src).isFile() && body.includes(`"${f}"`)) { fs.copyFileSync(src, path.join(postDir, f)); n++; }
  }
  console.log(`copied ${n} referenced image file(s) from ${path.relative(process.cwd(), IMG) || IMG}`);
}
for (const [, src] of body.matchAll(/\bsrc="([^"#?:]+)"/g)) {
  if (!fs.existsSync(path.join(postDir, src))) warn(`body references ${src} but it is not in the post folder`);
}

// ---------- lists: home, feed, sitemap ----------
function upsert(file, startTag, endTag, itemRe, item) {
  const p = path.join(ROOT, file);
  let text = read(p);
  const a = text.indexOf(startTag), b = text.indexOf(endTag);
  if (a < 0 || b < 0) die(`${file} is missing ${startTag} / ${endTag}`);
  const block = text.slice(a + startTag.length, b);
  const items = [...block.matchAll(itemRe)].map((x) => x[0]).filter((x) => !x.includes(`posts/${m.slug}/`));
  items.push(item);
  const dateOf = (x) => (/\d{4}-\d{2}-\d{2}/.exec(x) || ['0000-00-00'])[0];
  items.sort((x, y) => dateOf(y).localeCompare(dateOf(x)));
  text = text.slice(0, a + startTag.length) + '\n' + items.join('\n') + '\n' + text.slice(b);
  fs.writeFileSync(p, text);
  return items;
}

upsert('index.html', '<!-- POSTS:START -->', '<!-- POSTS:END -->', / *<li data-date=[\s\S]*?<\/li>/g,
  `    <li data-date="${m.date}"><a class="post-link" href="posts/${m.slug}/"><span class="post-title">${esc(m.title)}</span><span class="post-desc">${esc(m.description)}</span><span class="post-meta"><span class="stage">${esc(m.stage)}</span><span>Published <time datetime="${m.date}">${longDate(m.date)}</time></span><span>${minutes} min read</span></span></a></li>`);

const entries = upsert('feed.xml', '<!-- ENTRIES:START -->', '<!-- ENTRIES:END -->', /  <entry>[\s\S]*?<\/entry>/g,
  `  <entry>
    <title>${esc(m.title)}</title>
    <link href="${BASE}posts/${m.slug}/" rel="alternate" type="text/html"/>
    <id>${BASE}posts/${m.slug}/</id>
    <published>${m.date}T00:00:00Z</published>
    <updated>${m.checked}T00:00:00Z</updated>
    <summary>${esc(m.description)}</summary>
  </entry>`);
{
  const p = path.join(ROOT, 'feed.xml');
  const latest = entries.flatMap((e) => [...e.matchAll(/<updated>([^<]+)<\/updated>/g)].map((x) => x[1])).sort().pop();
  fs.writeFileSync(p, read(p).replace(/(<feed[^>]*>[\s\S]*?<updated>)[^<]*(<\/updated>)/, `$1${latest}$2`));
}

upsert('sitemap.xml', '<!-- URLS:START -->', '<!-- URLS:END -->', /  <url>[\s\S]*?<\/url>/g,
  `  <url><loc>${BASE}posts/${m.slug}/</loc><lastmod>${m.checked}</lastmod></url>`);

{
  // 404 page: link to the newest post
  const home = read(path.join(ROOT, 'index.html'));
  const first = /<li data-date[^>]*><a class="post-link" href="([^"]+)"><span class="post-title">([^<]*)<\/span>/.exec(home);
  const p404 = path.join(ROOT, '404.html');
  if (first && fs.existsSync(p404)) {
    const html = read(p404).replace(/<!-- LATEST:START -->[\s\S]*?<!-- LATEST:END -->/, `<!-- LATEST:START --><a href="/tinkering-rnd/${first[1]}">${first[2]}</a><!-- LATEST:END -->`);
    fs.writeFileSync(p404, html);
  }
}
console.log('updated index.html, feed.xml, sitemap.xml, 404.html');
