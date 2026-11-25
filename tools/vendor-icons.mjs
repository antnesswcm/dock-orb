import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { format } from 'prettier';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const root = new URL('../', import.meta.url);
const names = [
  'window',
  'settings',
  'x',
  'ellipsis',
  'check',
  'circle-check',
  'circle-x',
  'loader-circle',
  'info',
  'triangle-alert',
  'panels-top-left',
];
const tags = new Set(['path', 'rect', 'circle', 'line', 'polyline', 'polygon', 'ellipse']);
const attributes = new Set([
  'd',
  'x',
  'y',
  'x1',
  'x2',
  'y1',
  'y2',
  'width',
  'height',
  'rx',
  'ry',
  'cx',
  'cy',
  'r',
  'points',
]);
export function parseShapes(svg) {
  if (!svg.includes('viewBox="0 0 24 24"') || /<(?:script|foreignObject|use|image)\b/i.test(svg))
    throw new Error('Unsafe SVG');
  const nodes = [];
  for (const match of svg.matchAll(
    /<(path|rect|circle|line|polyline|polygon|ellipse)\s+([^>]*?)\s*\/>/g,
  )) {
    if (!tags.has(match[1])) throw new Error('Unexpected geometry');
    const attrs = {};
    for (const attr of match[2].matchAll(/([a-zA-Z][\w-]*)="([^"]*)"/g)) {
      if (!attributes.has(attr[1])) throw new Error('Unexpected geometry attribute');
      attrs[attr[1]] = attr[2];
    }
    nodes.push([match[1], attrs]);
  }
  if (!nodes.length) throw new Error('No SVG shapes');
  return nodes;
}
const factory = `export const ICON_NAMES = Object.freeze(Object.keys(definitions));
export function createIcon(name, {document: doc = globalThis.document, size = 24, strokeWidth = 2, color = 'currentColor'} = {}) {
  if (!Object.hasOwn(definitions,name)) throw new TypeError('Unknown icon: '+name);
  if (!doc?.createElementNS) throw new TypeError('An owner document is required');
  if (!Number.isFinite(size)||size<=0||!Number.isFinite(strokeWidth)||strokeWidth<=0||typeof color!=='string') throw new TypeError('Invalid icon options');
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  const attrs={viewBox:'0 0 24 24',width:String(size),height:String(size),fill:'none',stroke:color,'stroke-width':String(strokeWidth),'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false','data-orb-icon':name};
  for(const [key,value]of Object.entries(attrs))svg.setAttribute(key,value);
  for(const [tag,attributes]of definitions[name]){const node=doc.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value]of Object.entries(attributes))node.setAttribute(key,value);svg.append(node);}
  return svg;
}
`;
export async function verifyIcons({ directory = root, write = false } = {}) {
  const manifest = JSON.parse(
    await readFile(new URL('vendor/lucide/manifest.json', directory), 'utf8'),
  );
  if (
    manifest.package !== 'lucide-static' ||
    manifest.version !== '1.80.0' ||
    JSON.stringify(manifest.files.map((file) => file.name)) !== JSON.stringify(names)
  )
    throw new Error('Unexpected pinned vendor inventory');
  const definitions = {};
  for (const item of manifest.files) {
    const expected =
      'https://unpkg.com/lucide-static@1.80.0/icons/' +
      (item.name === 'window' ? 'app-window' : item.name) +
      '.svg';
    if (item.url !== expected) throw new Error('Unexpected vendor source URL');
    const bytes = await readFile(new URL('vendor/lucide/' + item.name + '.svg', directory));
    if (createHash('sha256').update(bytes).digest('hex') !== item.sha256)
      throw new Error('Vendor SHA256 mismatch: ' + item.name);
    definitions[item.name] = parseShapes(bytes.toString('utf8'));
  }
  const license = await readFile(new URL('vendor/lucide/LICENSE', directory));
  if (createHash('sha256').update(license).digest('hex') !== manifest.license.sha256)
    throw new Error('Vendor license SHA256 mismatch');
  const notices = await readFile(new URL('THIRD-PARTY-NOTICES.md', directory), 'utf8');
  if (!notices.includes(license.toString('utf8')))
    throw new Error('Incomplete third-party license');
  const config = JSON.parse(await readFile(new URL('.prettierrc.json', directory), 'utf8'));
  const source = await format(
    '/* Lucide static 1.80.0; ISC and Feather MIT. See THIRD-PARTY-NOTICES.md. */\nconst definitions = ' +
      JSON.stringify(definitions, null, 2) +
      ';\n' +
      factory,
    { ...config, parser: 'babel' },
  );
  const target = new URL('src/icons.mjs', directory);
  if (write) await writeFile(target, source);
  else if ((await readFile(target, 'utf8')) !== source)
    throw new Error('Generated icons differ; run npm run icons:write');
  return { version: manifest.version, icons: names.length };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argument = process.argv[2] ?? '--check';
  if (!['--check', '--write'].includes(argument))
    throw new Error('Usage: node tools/vendor-icons.mjs --check|--write (offline, pinned inputs)');
  console.log(await verifyIcons({ write: argument === '--write' }));
}
