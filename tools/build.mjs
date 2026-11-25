import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname, relative } from 'node:path';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Deliberately limited to this project's line-based static named ESM imports.
// Each module has its own closure: not a general-purpose JavaScript bundler.
export async function build({ directory = root } = {}) {
  const modules = new Map(),
    order = [];
  async function visit(path, active = new Set()) {
    if (active.has(path)) throw Error('Circular dependency');
    if (modules.has(path)) return;
    const absolute = resolve(directory, path);
    if (relative(resolve(directory, 'src'), absolute).startsWith('..'))
      throw Error('Module outside src');
    let source = await readFile(absolute, 'utf8');
    if (/\bimport\s*\(/.test(source) || /^\s*export\s*(?:\*|\{)/m.test(source))
      throw Error('Unsupported dynamic import or re-export');
    const deps = [];
    source = source.replace(
      /^import\s*\{([^}]+)\}\s*from\s*(['"])([^'"]+)\2\s*;\s*$/gm,
      (line, names, q, target) => {
        if (!target.startsWith('./') || !target.endsWith('.mjs'))
          throw Error('External dependency');
        if (
          !names
            .split(',')
            .every((name) => /^\s*[A-Za-z_$][\w$]*(?:\s+as\s+[A-Za-z_$][\w$]*)?\s*$/.test(name))
        )
          throw Error('Unsupported import');
        const dep = relative(directory, resolve(dirname(absolute), target)).replaceAll('\\', '/');
        deps.push(dep);
        return (
          'const {' + names.replace(/\s+as\s+/g, ':') + '}=__modules[' + JSON.stringify(dep) + '];'
        );
      },
    );
    if (/^\s*import\b/m.test(source)) throw Error('Unsupported import declaration');
    const exports = [];
    source = source.replace(
      /^export\s+(function|const|let|class)\s+([A-Za-z_$][\w$]*)/gm,
      (line, type, name) => {
        exports.push(name);
        return type + ' ' + name;
      },
    );
    source = source.replace(/^export\s+default\s+([A-Za-z_$][\w$]*)\s*;\s*$/gm, (line, name) => {
      exports.push('default:' + name);
      return '';
    });
    if (/^\s*export\b/m.test(source)) throw Error('Unsupported export declaration');
    const next = new Set(active);
    next.add(path);
    for (const dep of deps) await visit(dep, next);
    modules.set(path, { source, exports });
    order.push(path);
  }
  await visit('src/orb.mjs');
  const packageInfo = JSON.parse(await readFile(resolve(directory, 'package.json'), 'utf8'));
  const license = await readFile(resolve(directory, 'LICENSE'), 'utf8'),
    thirdParty = await readFile(resolve(directory, 'THIRD-PARTY-NOTICES.md'), 'utf8');
  const banner =
    '/*! DockOrb ' +
    packageInfo.version +
    '\n' +
    (license + '\n' + thirdParty).replaceAll('*/', '* /') +
    '\n*/\n';
  let body = 'const __modules=Object.create(null);\n';
  for (const path of order) {
    const module = modules.get(path);
    body +=
      '__modules[' +
      JSON.stringify(path) +
      ']=(()=>{\n' +
      module.source +
      '\nreturn Object.freeze({' +
      module.exports.join(',') +
      '});\n})();\n';
  }
  body +=
    "const {mountOrb,computePosition}=__modules['src/orb.mjs'];\nconst {createIcon,ICON_NAMES}=__modules['src/icons.mjs'];\n";
  const esm =
    banner +
    body +
    'export {mountOrb,computePosition,createIcon,ICON_NAMES};\nexport default mountOrb;\n';
  const iife =
    banner +
    '(function(){\n"use strict";\n' +
    body +
    'if(Object.hasOwn(globalThis,"GenericOrb"))throw new Error("GenericOrb already exists");\nObject.defineProperty(globalThis,"GenericOrb",{value:Object.freeze({mountOrb,computePosition,createIcon,ICON_NAMES}),configurable:true});\n})();\n';
  await mkdir(resolve(directory, 'dist'), { recursive: true });
  await writeFile(resolve(directory, 'dist/generic-orb.mjs'), esm);
  await writeFile(resolve(directory, 'dist/generic-orb.js'), iife);
  return {
    version: packageInfo.version,
    modules: order,
    esmBytes: Buffer.byteLength(esm),
    iifeBytes: Buffer.byteLength(iife),
  };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log(await build());
