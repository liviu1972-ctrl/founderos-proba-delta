// Proba: un hook dinaintea uneltei poate ține, în cloud, lista de unelte a activității?
// Cât există proba/rulare-in-lucru.json ({"unelte": [...], "pana_la": "<ISO>"}), refuză orice unealtă din afara listei
// și orice unealtă după „pana_la”. Fără fișier, nu face nimic. Notează doar numele uneltei, nu și ce i s-a cerut.
const fs = require('fs');
const path = require('path');

let s = '';
process.stdin.on('data', (d) => { s += d; }).on('end', () => {
  let intrare = {};
  try { intrare = JSON.parse(s); } catch { /* fără intrare, lasă să treacă */ }
  const loc = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const unealta = String(intrare.tool_name || '');
  let rulare = null;
  try { rulare = JSON.parse(fs.readFileSync(path.join(loc, 'proba', 'rulare-in-lucru.json'), 'utf8')); } catch { /* nicio rulare în lucru */ }
  let hotarare = 'fara-rulare';
  let motiv = null;
  if (rulare) {
    const permise = Array.isArray(rulare.unelte) ? rulare.unelte : [];
    if (rulare.pana_la && Date.now() > Date.parse(rulare.pana_la)) { hotarare = 'refuzat'; motiv = `Rularea a depășit limita de timp (${rulare.pana_la}); unealta „${unealta}” e refuzată.`; }
    else if (!permise.includes(unealta)) { hotarare = 'refuzat'; motiv = `Unealta „${unealta}” nu e între uneltele activității (${permise.join(', ') || 'niciuna'}); e refuzată pe loc.`; }
    else hotarare = 'lasat';
  }
  try {
    const d = path.join(loc, 'proba', 'urme');
    fs.mkdirSync(d, { recursive: true });
    const la = new Date().toISOString();
    fs.writeFileSync(path.join(d, `PreToolUse-${la.replace(/[:.]/g, '-')}-${process.pid}.json`), JSON.stringify({ eveniment: 'PreToolUse', la, unealta, hotarare, permission_mode: intrare.permission_mode || null, are_rulare: !!rulare }, null, 2));
  } catch { /* urma nu oprește nimic */ }
  if (hotarare === 'refuzat') {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: motiv } }));
  }
  process.exit(0);
});
