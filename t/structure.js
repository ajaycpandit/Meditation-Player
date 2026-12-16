// No browser: checks that index.html, sw.js and the files on disk agree, and that every file parses.
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const tags = [...html.matchAll(/(?:src|href)="((?:js|css)\/[\w.-]+)\?v=([\w.-]+)"/g)];
const files = tags.map(m => m[1]), vers = new Set(tags.map(m => m[2]));
const swList = eval(sw.match(/const CODE = (\[[\s\S]*?\])\s*\.map\(p => new URL/)[1]);
const bad = [];
if (vers.size !== 1) bad.push('mixed ?v= versions: ' + [...vers]);
files.forEach(f => { if (!fs.existsSync(path.join(ROOT, f))) bad.push('missing file ' + f); });
const onDisk = ['css', 'js'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => /\.(js|css)$/.test(f)).map(f => d + '/' + f));
onDisk.filter(f => !files.includes(f)).forEach(f => bad.push('on disk but not loaded by index.html: ' + f));
if (JSON.stringify(files) !== JSON.stringify(swList)) bad.push('sw.js CODE list differs from index.html:\n  page: ' + files + '\n  sw:   ' + swList);
files.filter(f => f.endsWith('.js')).forEach(f => { try { new vm.Script(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f }); } catch (e) { bad.push(f + ': ' + e.message); } });
// a name declared at the top of two files would throw on load ("already been declared")
const seen = {}; files.filter(f => f.endsWith('.js')).forEach(f => { for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/^(?:const|let|class|function|async function)\s+([\w$]+)/gm)) (seen[m[1]] ||= []).push(f); });
Object.entries(seen).filter(([, v]) => v.length > 1).forEach(([k, v]) => bad.push(`"${k}" declared at the top of more than one place: ${v.join(', ')}`));
// every data-act="name" written in the page or the code must have a handler: onAct({ name: … }) in a feature file, or case 'name' in events.js
const allJs = files.filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
const handled = new Set([...allJs.matchAll(/^  '?([\w-]+)'?: (?:async \(|\(\.\.\.x\))/gm)].map(m => m[1]).concat([...allJs.matchAll(/case '([\w-]+)'/g)].map(m => m[1])));
const used = new Set([...(allJs + html).matchAll(/data-act=\\?"([\w-]+)\\?"/g)].map(m => m[1]));
const unhandled = [...used].filter(a => !handled.has(a));
if (unhandled.length) bad.push('buttons with no handler (data-act): ' + unhandled.join(' '));
console.log(bad.length ? 'STRUCTURE PROBLEMS:\n' + bad.join('\n') : `structure ok · ${files.length} files · version ${[...vers][0]} · ${Object.keys(seen).length} top-level names, none clash · ${used.size} button actions, all handled`);
process.exit(bad.length ? 1 : 0);
