// 把正文里的一行字渲染出来：加粗、链接、裸网址、「见第 8 节第 17 条」这种指路、检索词高亮。
import { getData, MY_OFFSET } from './data.js';
import { openPeek } from './peek.js';

const NUMS = '[\\d、]+(?:\\s*到\\s*\\d+)?';
// 「马来西亚篇第 3 节第 5 条」指马来西亚篇；「原书第 13 节」或不带前缀的指原书
const XREF = `(马来西亚篇|原书)?第\\s*(\\d+)\\s*节第\\s*(${NUMS})\\s*条|本节第\\s*(${NUMS})\\s*条|第\\s*(${NUMS})\\s*条|(马来西亚篇|原书)?第\\s*([\\d、]+)\\s*节`;
const secOf = (prefix, n) => (prefix === '马来西亚篇' ? +n + MY_OFFSET : +n);
const MD_LINK = '\\[([^\\]\\n]+)\\]\\(([^)\\s]+)\\)';
const URL = "<?(https?:\\/\\/[A-Za-z0-9\\-._~:\\/?#\\[\\]@!$&'()*+,=%]+)>?";
const BOLD = '\\*\\*((?:\\\\\\*|[^*\\n])+)\\*\\*';
const TOKEN_RE = new RegExp(`${MD_LINK}|${URL}|${BOLD}`, 'g');
const XREF_RE = new RegExp(XREF, 'g');

const unesc = s => s.replace(/\\([*_])/g, '$1');

function trimUrl(u) {
  let tail = '';
  for (;;) {
    const ch = u.slice(-1);
    const unbalanced = ch === ')' && u.split('(').length < u.split(')').length;
    if (!/[）。,，;；]/.test(ch) && !unbalanced) break;
    tail = ch + tail; u = u.slice(0, -1);
  }
  return [u, tail];
}

function xrefKeys(sec, spec) {
  const d = getData();
  const ns = [];
  for (const part of String(spec).split('、')) {
    const r = /^\s*(\d+)\s*到\s*(\d+)\s*$/.exec(part);
    if (r) { const a = +r[1], b = +r[2]; if (b >= a && b - a <= 40) for (let i = a; i <= b; i++) ns.push(i); continue; }
    const n = part.trim(); if (n) ns.push(n);
  }
  return ns.map(n => `${sec}-${n}`).filter(k => d?.items.has(k));
}

function highlight(s, terms, out) {
  if (!terms || !terms.length || !s) { if (s) out.push(s); return; }
  const re = new RegExp(terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gi');
  let last = 0, m;
  while ((m = re.exec(s))) {
    if (!m[0]) { re.lastIndex++; continue; }
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(<mark>{m[0]}</mark>);
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
}

function xrefs(s, ctx, out) {
  if (!ctx.xref) { highlight(s, ctx.terms, out); return; }
  const d = getData();
  XREF_RE.lastIndex = 0;
  let last = 0, m;
  while ((m = XREF_RE.exec(s))) {
    let keys;
    if (m[7] != null) keys = m[7].split('、').map(x => secOf(m[6], x.trim())).filter(x => d?.secs.has(x)).map(x => 's' + x);
    else if (m[2] != null) keys = xrefKeys(secOf(m[1], m[2]), m[3]);
    else if (ctx.sec) keys = xrefKeys(ctx.sec, m[4] ?? m[5]);
    else keys = [];
    if (!keys.length) continue;
    highlight(s.slice(last, m.index), ctx.terms, out);
    const label = m[0];
    out.push(<button type="button" class="xref" onClick={ev => { ev.preventDefault(); ev.stopPropagation(); openPeek(label, keys); }}>{label}</button>);
    last = m.index + m[0].length;
  }
  highlight(s.slice(last), ctx.terms, out);
}

function linkFor(href) {
  if (/^(https?:|mailto:)/.test(href)) return { href, ext: true };
  const d = getData();
  const p = href.replace(/^(\.\.?\/)+/, '');
  const sm = /^book\/(\d+)-/.exec(p);
  if (sm && d?.secs.has(+sm[1])) return { href: `#/s/${+sm[1]}` };
  const dm = /^docs\/([^/#]+)\.md/.exec(p);
  if (dm && d?.docsBy.has(decodeURIComponent(dm[1]))) return { href: `#/doc/${dm[1]}` };
  return { href: 'https://github.com/eternity4719/HowToLiveBetter/blob/main/' + p.split('/').map(encodeURIComponent).join('/'), ext: true };
}

// ctx: { sec: 当前节号（解析「第 5 条」用）, xref: 是否识别指路, terms: 高亮词 }
export function Rich({ text, sec, xref = true, terms }) {
  const ctx = { sec, xref, terms };
  const out = [];
  const s = String(text || '');
  TOKEN_RE.lastIndex = 0;
  let last = 0, m;
  while ((m = TOKEN_RE.exec(s))) {
    if (m.index > last) xrefs(unesc(s.slice(last, m.index)), ctx, out);
    if (m[1] != null) {
      const l = linkFor(m[2]);
      out.push(<a href={l.href} target={l.ext ? '_blank' : undefined} rel={l.ext ? 'noopener' : undefined}>{unesc(m[1])}</a>);
    } else if (m[3] != null) {
      const [u, tail] = trimUrl(m[3]);
      out.push(<a class="url" href={u} target="_blank" rel="noopener">{u.replace(/^https?:\/\//, '')}</a>);
      if (tail) out.push(tail);
    } else if (m[4] != null) {
      const inner = [];
      xrefs(unesc(m[4]), ctx, inner);
      out.push(<strong>{inner}</strong>);
    }
    last = m.index + m[0].length;
  }
  if (last < s.length) xrefs(unesc(s.slice(last)), ctx, out);
  return <>{out}</>;
}

// 长文是构建时渲染好的 HTML，指路在这里补成可点的按钮
export function linkifyXrefs(root) {
  const d = getData();
  if (!root || !d) return;
  const re = /第\s*(\d+)\s*节第\s*([\d、]+)\s*条|第\s*(\d+)\s*节/g;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let n;
  while ((n = walker.nextNode())) if (!n.parentElement.closest('a,button,code')) nodes.push(n);
  for (const node of nodes) {
    const s = node.nodeValue;
    re.lastIndex = 0;
    if (!re.test(s)) continue;
    re.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let pos = 0, m;
    while ((m = re.exec(s))) {
      const keys = m[1] ? xrefKeys(m[1], m[2]) : (d.secs.has(+m[3]) ? ['s' + m[3]] : []);
      if (!keys.length) continue;
      if (m.index > pos) frag.appendChild(document.createTextNode(s.slice(pos, m.index)));
      const b = document.createElement('button');
      const label = m[0];
      b.type = 'button'; b.className = 'xref'; b.textContent = label;
      b.addEventListener('click', () => openPeek(label, keys));
      frag.appendChild(b);
      pos = m.index + m[0].length;
    }
    if (pos === 0) continue;
    if (pos < s.length) frag.appendChild(document.createTextNode(s.slice(pos)));
    node.parentNode.replaceChild(frag, node);
  }
}
