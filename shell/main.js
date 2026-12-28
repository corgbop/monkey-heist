// The part of the Mac app that never has to change. It opens the newest launcher that works; launcher and game live in the user's
// Library folder, so both can be updated without anybody downloading this app again.
const { app, protocol, dialog } = require('electron'), fs = require('fs'), path = require('path');
const root = path.join(app.getPath('appData'), 'Monkey Heist'), seed = path.join(process.resourcesPath, 'seed'), smoke = process.argv.includes('--smoke');
app.setPath('userData', path.join(root, 'app')); protocol.registerSchemesAsPrivileged([{ scheme: 'heist', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const has = f => fs.existsSync(f), json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } }, touch = f => { try { fs.writeFileSync(f, '1'); } catch { } };
// the first start puts the packed launcher and game in place. what's already there and newer stays
function plant() {
  const m = json(path.join(seed, 'latest.json')), st = json(path.join(root, 'state.json')), L = path.join(root, 'launcher', String(m.launcher.version)), g = path.join(root, 'game', m.game.version);
  if (!has(path.join(L, 'content.js'))) fs.cpSync(path.join(seed, 'launcher'), L, { recursive: true });
  if (!st.game || !has(path.join(root, 'game', st.game, 'game.pak')) || (st.build || 0) < m.build) { fs.mkdirSync(g, { recursive: true }); fs.copyFileSync(path.join(seed, 'game.pak'), path.join(g, 'game.pak')); fs.copyFileSync(path.join(seed, 'latest.json'), path.join(root, 'latest.json')); fs.writeFileSync(path.join(root, 'state.json'), JSON.stringify({ ...st, game: m.game.version, build: m.build })); }
}
function start() {
  const dir = path.join(root, 'launcher'), l = fs.readdirSync(dir).filter(n => /^\d+$/.test(n) && has(path.join(dir, n, 'content.js'))).map(Number).sort((a, b) => b - a);
  for (const [i, v] of l.entries()) {
    const d = path.join(dir, String(v)), last = i === l.length - 1; if (!last && has(path.join(d, 'bad'))) continue;
    if (!last && !has(path.join(d, 'ok'))) { const t = path.join(d, 'tries'), n = has(t) ? +fs.readFileSync(t, 'utf8') || 0 : 0; if (n >= 2) { touch(path.join(d, 'bad')); continue; } fs.writeFileSync(t, String(n + 1)); }
    try { require(path.join(d, 'content.js')).start({ root, dir: d, version: v, smoke, preload: path.join(__dirname, 'preload.js') }); return; } catch (e) { console.error(e); if (last) throw e; touch(path.join(d, 'bad')); }
  }
}
if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(() => { fs.mkdirSync(root, { recursive: true }); plant(); start(); }).catch(e => { console.error(e); if (!smoke) dialog.showErrorBox('Monkey Heist couldn\'t start', 'Download it again and replace the old one. Your saved game stays where it is.\n\n' + e.message); app.exit(1); });