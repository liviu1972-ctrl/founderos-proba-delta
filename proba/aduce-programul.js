// Proba: poate un hook de pornire, din locul atașat, să aducă programul (un depozit neatașat) lângă loc?
// Scrie doar ce s-a întâmplat, în proba/urme/; urma o trimite sonda la evenimentul următor.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const loc = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const tinta = path.join(loc, '..', 'program-adus');
const t0 = Date.now();
const curat = (s) => String(s || '').replace(/:\/\/[^@\s]*@/g, '://***@').slice(0, 400);
let r = { ok: false, cod: null, eroare: null };
try {
  if (!fs.existsSync(tinta)) {
    const x = spawnSync('git', ['clone', '--depth', '1', 'https://github.com/liviu1972-ctrl/founderos-v2', tinta], { encoding: 'utf8', timeout: 60000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
    r = { ok: x.status === 0, cod: x.status, eroare: x.status === 0 ? null : curat(x.stderr || (x.error && x.error.message)) };
  } else r = { ok: true, cod: 0, eroare: null, exista_deja: true };
} catch (e) { r.eroare = curat(e.message); }
const urma = {
  eveniment: 'AduceProgramul',
  la: new Date().toISOString(),
  platforma: process.platform,
  loc,
  tinta,
  ...r,
  ms: Date.now() - t0,
  frana_exista: fs.existsSync(path.join(tinta, 'adaptoare', 'claude', 'frana.js')),
};
try {
  const d = path.join(loc, 'proba', 'urme');
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, `AduceProgramul-${urma.la.replace(/[:.]/g, '-')}.json`), JSON.stringify(urma, null, 2));
} catch { /* proba nu oprește sesiunea */ }
