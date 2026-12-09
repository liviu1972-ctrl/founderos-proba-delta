#!/usr/bin/env node
'use strict';
// Sonda de platformă, pentru proba ceasului în cloud (founderOS v2, 9 dec.). Nu e a programului: stă doar în locurile
// de probă. Legată în `.claude/settings.json` al locului pe SessionStart, UserPromptSubmit și SessionEnd:
//   node "$CLAUDE_PROJECT_DIR/proba/sonda-hook.js" <Eveniment>
// La fiecare eveniment scrie `proba/urme/<eveniment>-<timp>.json`: evenimentul, modul de permisiuni, folderul de lucru,
// dacă transcrierea există și în ce folder e (calea, nu conținutul), locul, NUMELE variabilelor de mediu CLAUDE*,
// ANTHROPIC*, FOUNDEROS*, GIT*, GH* (niciodată valorile), platforma și numele mașinii. Apoi încearcă
// `git add proba/urme && git commit && git push origin HEAD:main`; rezultatul îl scrie lângă urmă și în urma următoare.
// La UserPromptSubmit, un mesaj cu „SONDA-OPRESTE” e oprit înainte de model, după ce urma a plecat.
// Nimic nu blochează sesiunea: orice eroare se notează și sonda iese cu 0.
// Programul (`genereaza`) rescrie `.claude/settings.json` la pornirea fiecărei sesiuni și șterge legarea sondei: sonda
// o pune înapoi la fiecare eveniment și o salvează odată cu urma.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const LOC = path.resolve(__dirname, '..');
const URME = path.join(__dirname, 'urme');
const STARE_PUSH = path.join(LOC, '.git', 'sonda-push.json');
const SETARI = path.join(LOC, '.claude', 'settings.json');
const EVENIMENTE = ['SessionStart', 'UserPromptSubmit', 'SessionEnd'];
const PREFIXE = /^(CLAUDE|ANTHROPIC|FOUNDEROS|GIT|GH)/;
const TIMP_GIT = 20000;

const eveniment = process.argv[2] || 'necunoscut';
const comanda = (ev) => `node "$CLAUDE_PROJECT_DIR/proba/sonda-hook.js" ${ev}`;

function citesteIntrarea() {
  try { const t = fs.readFileSync(0, 'utf8'); return t.trim() ? JSON.parse(t) : {}; } catch { return {}; }
}

function git(args) {
  const r = spawnSync('git', args, { cwd: LOC, encoding: 'utf8', timeout: TIMP_GIT, windowsHide: true });
  const iesire = `${r.stdout || ''}${r.stderr || ''}`.trim().slice(0, 600);
  return { ok: !r.error && r.status === 0, cod: r.status, eroare: r.error ? String(r.error.message || r.error) : null, iesire };
}

// Legarea sondei în settings.json: pusă înapoi dacă lipsește. → true dacă fișierul s-a schimbat.
function pastreazaLegarea() {
  let s;
  try { s = JSON.parse(fs.readFileSync(SETARI, 'utf8')); } catch { return false; }
  s.hooks = s.hooks || {};
  let schimbat = false;
  for (const ev of EVENIMENTE) {
    const lista = Array.isArray(s.hooks[ev]) ? s.hooks[ev] : [];
    const are = lista.some((g) => (g.hooks || []).some((h) => String(h.command || '').includes('proba/sonda-hook.js')));
    if (!are) { lista.push({ hooks: [{ type: 'command', timeout: 90, command: comanda(ev) }] }); schimbat = true; }
    s.hooks[ev] = lista;
  }
  if (schimbat) fs.writeFileSync(SETARI, `${JSON.stringify(s, null, 2)}\n`);
  return schimbat;
}

const dormi = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const areLegarea = () => { try { return fs.readFileSync(SETARI, 'utf8').includes('proba/sonda-hook.js'); } catch { return false; } };
const ocupat = () => ['index.lock', 'founderos-sync.lock'].some((f) => fs.existsSync(path.join(LOC, '.git', f)));

// La pornire, hook-ul programului (care rulează în paralel cu sonda) întâi rescrie settings.json (`genereaza`), apoi
// sincronizează. Sonda așteaptă să treacă amândouă: altfel ar pune legarea înapoi înainte de rescriere și ar ciocni
// Git-ul programului (`.git/index.lock`, proba locală din 9 dec.). → ce a văzut, pentru urmă.
function asteaptaProgramul(eveniment) {
  const t0 = Date.now();
  const vazut = { legarea_stearsa_de_program: null, asteptat_ms: 0 };
  if (eveniment === 'SessionStart') {
    while (Date.now() - t0 < 20000 && areLegarea()) dormi(250);
    vazut.legarea_stearsa_de_program = !areLegarea();
    // legarea se pune înapoi pe loc: Claude Code recitește settings.json în sesiune (proba din 9 dec.: după rescrierea
    // programului, UserPromptSubmit nu mai chema sonda), iar recitirea are nevoie de timp înaintea primului mesaj
    dormi(300);
    try { vazut.legarea_pusa_inapoi_la_pornire = pastreazaLegarea(); vazut.pusa_la = new Date().toISOString(); } catch { /* nimic */ }
  }
  // la sfârșit, programul salvează conversația dintr-un proces desprins, pornit de hook-ul lui: sonda îl lasă să
  // înceapă și să termine, altfel îi ia `.git/index.lock` și conversația rămâne nesalvată (proba din 9 dec.)
  if (eveniment === 'SessionEnd') dormi(4000);
  const t1 = Date.now();
  while (Date.now() - t1 < 60000 && ocupat()) dormi(250);
  if (eveniment === 'SessionEnd') dormi(1000);
  vazut.asteptat_ms = Date.now() - t0;
  return vazut;
}

function trimite(caiExtra, mesaj) {
  const pasi = [];
  const add = git(['add', '--', 'proba/urme', ...caiExtra]);
  pasi.push({ pas: 'add', ...add });
  let commit = git(['commit', '-q', '-m', mesaj, '--', 'proba/urme', ...caiExtra]);
  if (!commit.ok && /index\.lock/.test(commit.iesire)) { spawnSync(process.execPath, ['-e', 'setTimeout(()=>{},1500)']); commit = git(['commit', '-q', '-m', mesaj, '--', 'proba/urme', ...caiExtra]); }
  pasi.push({ pas: 'commit', ...commit });
  let push = git(['push', 'origin', 'HEAD:main']);
  pasi.push({ pas: 'push', ...push });
  if (!push.ok && /rejected|fetch first|non-fast-forward/i.test(push.iesire)) {
    const f = git(['fetch', 'origin', 'main']);
    const m = f.ok ? git(['merge', '--no-edit', 'FETCH_HEAD']) : { ok: false, iesire: 'fără fetch' };
    pasi.push({ pas: 'fetch+merge', ok: f.ok && m.ok, iesire: `${f.iesire}\n${m.iesire}`.trim().slice(0, 600) });
    push = git(['push', 'origin', 'HEAD:main']);
    pasi.push({ pas: 'push-2', ...push });
  }
  const ramura = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  return { la: new Date().toISOString(), reusit: push.ok, ramura: ramura.iesire, pasi };
}

function main() {
  const intrare = citesteIntrarea();
  // UserPromptSubmit nu așteaptă: mesajul trebuie oprit sau lăsat să treacă repede
  const program = eveniment === 'UserPromptSubmit' ? null : asteaptaProgramul(eveniment);
  const acum = new Date();
  const timp = acum.toISOString().replace(/[:.]/g, '-');
  const nume = `${eveniment}-${timp}-${process.pid}`;
  let anterior = null;
  try { anterior = JSON.parse(fs.readFileSync(STARE_PUSH, 'utf8')); } catch { /* prima urmă din clona aceasta */ }
  const tp = intrare.transcript_path ? String(intrare.transcript_path) : null;
  let idLoc = null;
  try { idLoc = (/^id:\s*(\S+)/m.exec(fs.readFileSync(path.join(LOC, 'loc.yaml'), 'utf8')) || [])[1] || null; } catch { /* fără loc.yaml */ }
  const urma = {
    eveniment,
    eveniment_din_intrare: intrare.hook_event_name || null,
    la: acum.toISOString(),
    session_id: intrare.session_id || null,
    sursa_pornirii: intrare.source || null,
    motivul_sfarsitului: intrare.reason || null,
    permission_mode: intrare.permission_mode === undefined ? '(lipsă din intrare)' : intrare.permission_mode,
    cwd: intrare.cwd || null,
    cwd_proces: process.cwd(),
    claude_project_dir_setat: !!process.env.CLAUDE_PROJECT_DIR,
    // o cale, nu un secret: arată dacă hook-urile programului (`$CLAUDE_PROJECT_DIR/../program/…`, în organizații
    // `../../program`) se găsesc din folderul pe care îl dă platforma
    claude_project_dir: process.env.CLAUDE_PROJECT_DIR || null,
    program_din_project_dir: process.env.CLAUDE_PROJECT_DIR ? Object.fromEntries(['..', '../..'].map((u) => [`${u}/program`, fs.existsSync(path.resolve(process.env.CLAUDE_PROJECT_DIR, u, 'program', 'ceas.js'))])) : null,
    folderul_real_al_locului: (() => { try { return fs.realpathSync(LOC); } catch { return null; } })(),
    pwd_din_mediu_e_setat: !!process.env.PWD,
    loc: { folder: LOC, nume_folder: path.basename(LOC), id: idLoc },
    transcriere: tp ? { cale: tp, folder: path.dirname(tp), exista: fs.existsSync(tp) } : null,
    mesaj_are_oprirea: eveniment === 'UserPromptSubmit' ? String(intrare.prompt || '').includes('SONDA-OPRESTE') : null,
    lungimea_mesajului: eveniment === 'UserPromptSubmit' ? String(intrare.prompt || '').length : null,
    variabile: Object.keys(process.env).filter((k) => PREFIXE.test(k)).sort(),
    platforma: os.platform(),
    masina: os.hostname(),
    node: process.version,
    asteptarea_programului: program,
    push_anterior: anterior,
  };
  fs.mkdirSync(URME, { recursive: true });
  fs.writeFileSync(path.join(URME, `${nume}.json`), `${JSON.stringify(urma, null, 2)}\n`);

  let schimbat = false;
  try { schimbat = pastreazaLegarea() || !!(program && program.legarea_pusa_inapoi_la_pornire); } catch { schimbat = false; }
  const extra = schimbat ? ['.claude/settings.json'] : [];
  let rez;
  try { rez = trimite(extra, `Sonda: ${eveniment}, ${acum.toISOString()}`); } catch (e) { rez = { la: new Date().toISOString(), reusit: false, eroare: String(e.message || e) }; }
  try { fs.writeFileSync(STARE_PUSH, JSON.stringify({ urma: nume, legarea_pusa_inapoi: schimbat, ...rez })); } catch { /* fără .git */ }
  // rezultatul acestui push, lângă urmă, trimis încă o dată (la SessionEnd nu mai vine o urmă următoare)
  try {
    fs.writeFileSync(path.join(URME, `${nume}.push.json`), `${JSON.stringify({ legarea_pusa_inapoi: schimbat, ...rez }, null, 2)}\n`);
    trimite([], `Sonda: rezultatul push-ului pentru ${eveniment}`);
  } catch { /* nimic */ }

  // la pornire, cel puțin 4 secunde între legarea pusă înapoi și sfârșitul hook-ului, ca recitirea să apuce primul mesaj
  if (program && program.pusa_la) { const rest = 4000 - (Date.now() - Date.parse(program.pusa_la)); if (rest > 0) dormi(rest); }

  if (eveniment === 'UserPromptSubmit' && urma.mesaj_are_oprirea) {
    process.stdout.write(JSON.stringify({ decision: 'block', reason: 'sonda: oprit înainte de model' }));
  }
}

try { main(); } catch (e) {
  try { fs.mkdirSync(URME, { recursive: true }); fs.writeFileSync(path.join(URME, `eroare-${eveniment}-${Date.now()}.txt`), String(e && e.stack || e)); } catch { /* nimic */ }
}
process.exit(0);
