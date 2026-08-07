export interface SvgIcon {
  sourcePath: string;
  name: string;
  viewBox: string;
  body: string;
}

export interface IconIndexEntry {
  id: string;
  viewBox: string;
  source: string;
}

export interface MergeOptions {
  prefix?: string;
  title?: string;
}

export interface SpriteResult {
  sprite: string;
  index: IconIndexEntry[];
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFAULT_VIEW_BOX = '0 0 24 24';
const TAB = String.fromCharCode(9);
const NL = String.fromCharCode(10);

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll(String.fromCharCode(34), '&quot;')
    .replaceAll(String.fromCharCode(39), '&apos;');
}

function attribute(raw: string, name: string): string | undefined {
  const lower = raw.toLowerCase();
  const key = name.toLowerCase();
  let start = lower.indexOf(key);
  while (start !== -1) {
    const before = start === 0 ? ' ' : raw[start - 1];
    const afterKey = start + key.length;
    const after = raw[afterKey] ?? ' ';
    if (!/[a-z0-9-]/i.test(before) && !/[a-z0-9-]/i.test(after)) {
      let index = afterKey;
      while (raw[index] === ' ') index += 1;
      if (raw[index] === '=') {
        index += 1;
        while (raw[index] === ' ') index += 1;
        const quote = raw[index];
        if (quote === String.fromCharCode(34) || quote === String.fromCharCode(39)) {
          const end = raw.indexOf(quote, index + 1);
          if (end !== -1) return raw.slice(index + 1, end);
        }
      }
    }
    start = lower.indexOf(key, start + 1);
  }
  return undefined;
}

function deriveViewBox(attrs: string): string | undefined {
  const width = attribute(attrs, 'width');
  const height = attribute(attrs, 'height');
  if (!width || !height) return undefined;
  const w = Number(width);
  const h = Number(height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return undefined;
  return `0 0 ${width} ${height}`;
}

function stripBlocks(text: string, open: string, close: string): string {
  let result = text;
  let start = result.indexOf(open);
  while (start !== -1) {
    const end = result.indexOf(close, start + open.length);
    if (end === -1) break;
    result = result.slice(0, start) + result.slice(end + close.length);
    start = result.indexOf(open);
  }
  return result;
}

function extractSvg(content: string): { attrs: string; body: string } {
  let cleaned = content.charCodeAt(0) === 0xfeff ? content.slice(1) : content;
  cleaned = stripBlocks(cleaned, '<?xml', '?>');
  cleaned = stripBlocks(cleaned, '<!--', '-->');
  cleaned = stripBlocks(cleaned, '<!DOCTYPE', '>');
  const open = cleaned.indexOf('<svg');
  if (open === -1) throw new Error('missing <svg> root');
  const attrsEnd = cleaned.indexOf('>', open);
  if (attrsEnd === -1) throw new Error('unterminated <svg> root');
  const close = cleaned.indexOf('</svg', attrsEnd);
  if (close === -1) throw new Error('missing </svg> closing tag');
  const closeEnd = cleaned.indexOf('>', close);
  if (closeEnd === -1) throw new Error('unterminated </svg> closing tag');
  return {
    attrs: cleaned.slice(open + 4, attrsEnd),
    body: cleaned.slice(attrsEnd + 1, close).trim(),
  };
}

export function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  if (!base) return 'icon';
  return /^[a-z]/.test(base) ? base : `icon-${base}`;
}

function uniqueId(base: string, used: Set<string>): string {
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  let counter = 2;
  while (used.has(`${base}-${counter}`)) counter += 1;
  const id = `${base}-${counter}`;
  used.add(id);
  return id;
}

export function parseIcon(sourcePath: string, content: string): SvgIcon {
  const { attrs, body } = extractSvg(content);
  const viewBox = attribute(attrs, 'viewBox') ?? deriveViewBox(attrs) ?? DEFAULT_VIEW_BOX;
  const fileName = sourcePath.split('/').pop() ?? sourcePath;
  const name = fileName.toLowerCase().endsWith('.svg') ? fileName.slice(0, -4) : fileName;
  return { sourcePath, name, viewBox, body };
}

export function mergeIcons(icons: SvgIcon[], options: MergeOptions = {}): SpriteResult {
  const used = new Set<string>();
  const index: IconIndexEntry[] = [];
  const symbols: string[] = [];

  for (const icon of icons) {
    const rawName = options.prefix ? `${options.prefix}-${icon.name}` : icon.name;
    const id = uniqueId(slugify(rawName), used);
    symbols.push(`  <symbol id='${escapeXml(id)}' viewBox='${escapeXml(icon.viewBox)}'>${icon.body}</symbol>`);
    index.push({ id, viewBox: icon.viewBox, source: icon.sourcePath });
  }

  const title = options.title ? `  <title>${escapeXml(options.title)}</title>${NL}` : '';
  const sprite = `<svg xmlns='${SVG_NS}' aria-hidden='true'>${NL}${title}${symbols.join(NL)}${NL}</svg>${NL}`;
  return { sprite, index };
}

export function formatIndex(entries: IconIndexEntry[]): string {
  const header = `id${TAB}viewBox${TAB}source`;
  const rows = entries.map((entry) => `${entry.id}${TAB}${entry.viewBox}${TAB}${entry.source}`);
  return [header, ...rows].join(NL);
}
