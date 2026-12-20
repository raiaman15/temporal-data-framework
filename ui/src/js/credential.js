/* Utilities > Credential rotation (spec: design/credential-rotation.md). A form, so it uses its own layout: numbered steps left, sticky summary right. */
(() => {
  const { I, esc, lamp, shell, BIND, render, head, S } = window.BX;
  const CREDS = [['Snowflake SVC_INGEST key pair', 82, 90, 'Key pair (RSA/EC/EdDSA)', 'Snowflake', 'ingest-api, ingest-bulk'], ['Snowflake SVC_DBT key pair', 41, 90, 'Key pair (RSA/EC/EdDSA)', 'Snowflake', 'dbt'], ['Snowflake SVC_REPORTING access token', 77, 75, 'Issued token', 'Snowflake', 'reporting'],
    ['Salesforce connected app secret', 121, 180, 'OAuth client secret', 'Salesforce', 'ingest-api'], ['Clari API token', 64, 90, 'Issued token', 'Clari', 'ingest-api'], ['CXSMAPI service token', 88, 75, 'Issued token', 'CXSMAPI', 'ingest-api'], ['OpenMetadata ingestion bot token', 93, 90, 'Issued token', 'OpenMetadata', 'ingest-api'],
    ['AWS s3-ingest access key', 15, 90, 'AWS IAM access key', 'AWS', 'ingest-bulk'], ['Postgres temporal_app login', 59, 90, 'Database login', 'Postgres', 'control plane'], ['Gainsight PX SFTP key', 140, 180, 'SSH key pair', 'Gainsight', 'ingest-files'], ['Control plane TLS certificate', 301, 365, 'TLS certificate', 'Internal', 'control plane']];
  const TYPES = ['Password', 'Passphrase', 'PIN', 'API token / random secret', 'UUID', 'SSH key pair', 'Key pair (RSA/EC/EdDSA)', 'Encryption or signing key', 'TLS certificate', 'PGP key pair', 'TOTP seed', 'Database login', 'AWS IAM access key', 'OAuth client secret', 'Issued token', 'Other (manual)'];
  const PROVIDER = ['AWS IAM access key', 'OAuth client secret', 'Issued token'];
  // option groups per type: [label, choices, default]
  const OPT = {
    'Password': [['System rules', ['Snowflake', 'PostgreSQL / RDS', 'MySQL', 'SQL Server', 'Oracle', 'AD / LDAP', 'Salesforce', 'Custom'], 'Snowflake'], ['Length', ['16', '20', '24', '32', '48', '64'], '32'], ['Symbols', ['All 32', 'Shell and connection safe', 'URL safe', 'None'], 'Shell and connection safe'], ['Avoid', ['Look-alike characters', 'Repeats', 'Nothing'], 'Look-alike characters']],
    'Passphrase': [['Words', ['4', '5', '6', '8', '10'], '6'], ['Word list', ['EFF long (7,776)', 'EFF short (1,296)', 'BIP-39 (2,048)'], 'EFF long (7,776)'], ['Separator', ['Hyphen', 'Space', 'Period', 'Underscore', 'Random digit', 'None'], 'Hyphen'], ['Capitals', ['None', 'First letter', 'Every word', 'Random'], 'None']],
    'PIN': [['Digits', ['4', '6', '8', '12'], '6'], ['Block weak PINs', ['Runs, repeats, pairs and years', 'Off'], 'Runs, repeats, pairs and years']],
    'API token / random secret': [['Random bytes', ['16', '24', '32', '48', '64'], '32'], ['Encoding', ['base62', 'hex lower', 'hex upper', 'base64', 'base64url, no padding', 'base32', 'base58'], 'base62'], ['Prefix', ['None', 'tok_', 'sk_', 'Custom'], 'None'], ['Checksum', ['None', 'CRC32 suffix'], 'None']],
    'UUID': [['Version', ['v4 random', 'v7 time-ordered'], 'v4 random'], ['Format', ['Standard', 'No hyphens', 'Uppercase', 'Braces', 'URN'], 'Standard']],
    'SSH key pair': [['Algorithm', ['Ed25519', 'ECDSA P-256', 'ECDSA P-384', 'RSA 3072', 'RSA 4096'], 'Ed25519'], ['Private format', ['OpenSSH', 'PEM', 'PKCS#8'], 'OpenSSH'], ['Passphrase', ['None', 'Generate', 'Enter it myself'], 'Generate'], ['Fingerprint', ['SHA256', 'MD5'], 'SHA256']],
    'Key pair (RSA/EC/EdDSA)': [['Algorithm', ['RSA 2048', 'RSA 3072', 'RSA 4096', 'EC P-256', 'EC P-384', 'Ed25519'], 'RSA 2048'], ['Private format', ['PKCS#8', 'PKCS#1', 'SEC1', 'DER', 'JWK'], 'PKCS#8'], ['Public format', ['SPKI PEM', 'One-line body (Snowflake RSA_PUBLIC_KEY)', 'JWK', 'OpenSSH'], 'One-line body (Snowflake RSA_PUBLIC_KEY)'], ['Encrypt private key', ['No', 'AES-256 with scrypt', 'AES-256 with PBKDF2'], 'No']],
    'Encryption or signing key': [['Kind', ['AES-256', 'AES-128', 'ChaCha20-Poly1305', 'HMAC-SHA256', 'JWT HS256', 'Fernet', 'Webhook whsec_'], 'AES-256'], ['Encoding', ['base64', 'base64url', 'hex', 'JWK'], 'base64'], ['Old versions', ['Keep for reading', 'Drop'], 'Keep for reading']],
    'TLS certificate': [['Issuer', ['Self-signed', 'Internal CA', 'CSR only'], 'Internal CA'], ['Key', ['EC P-256', 'EC P-384', 'RSA 2048', 'RSA 3072', 'Ed25519'], 'EC P-256'], ['Valid for', ['30 days', '90 days', '365 days', '825 days'], '365 days'], ['Output', ['PEM fields', 'PEM bundle', 'PKCS#12'], 'PEM fields']],
    'PGP key pair': [['Algorithm', ['Ed25519 + Cv25519', 'RSA 3072', 'RSA 4096'], 'Ed25519 + Cv25519'], ['Expires', ['1 year', '2 years', 'Never'], '2 years'], ['Output', ['Armored', 'Binary'], 'Armored']],
    'TOTP seed': [['Seed bytes', ['10', '20', '32', '64'], '20'], ['Algorithm', ['SHA1', 'SHA256', 'SHA512'], 'SHA1'], ['Digits and period', ['6 digits, 30 s', '8 digits, 30 s', '6 digits, 60 s'], '6 digits, 30 s']],
    'Database login': [['Engine', ['PostgreSQL', 'MySQL', 'SQL Server', 'Oracle', 'Redshift', 'MongoDB'], 'PostgreSQL'], ['Users', ['Same user', 'Two alternating users'], 'Same user'], ['Store as', ['RDS JSON', 'URL', 'Password only'], 'RDS JSON'], ['Password length', ['24', '32', '48'], '32']],
    'AWS IAM access key': [['IAM user', ['s3-ingest', 'dbt-runner', 'backup-writer'], 's3-ingest'], ['Old key', ['Deactivate after test', 'Deactivate now, delete in 7 days', 'Delete', 'Keep'], 'Deactivate after test'], ['Store as', ['JSON', 'Two fields', 'Credentials profile'], 'JSON']],
    'OAuth client secret': [['Provider', ['Salesforce', 'Entra ID', 'Okta', 'Google', 'Other'], 'Salesforce'], ['Old secret', ['Delete after test', 'Keep for 7 days'], 'Delete after test'], ['Store as', ['JSON', 'Secret only'], 'JSON']],
    'Issued token': [['Provider', ['Snowflake', 'OpenMetadata', 'GitHub', 'dbt Cloud', 'Slack', 'PagerDuty', 'Datadog', 'Other'], 'OpenMetadata'], ['Expires', ['30 days', '90 days', '1 year', 'Never'], '90 days'], ['Old token', ['Revoke after test', 'Revoke now', 'Keep'], 'Revoke after test']],
    'Other (manual)': [['Shape', ['Single line', 'Multi-line', 'JSON'], 'Single line'], ['Check', ['Matches type', 'Valid JSON', 'PEM', 'Regex', 'None'], 'None']],
  };
  const HIST = [['2 Dec 10:42', 'Snowflake SVC_DBT key pair', 'Aman', '1Password, DEV, PROD', 'ok', 'Test passed'], ['18 Nov 14:05', 'Postgres temporal_app login', 'Neha', '1Password, DEV, PROD', 'ok', 'Test passed'], ['9 Nov 09:30', 'AWS s3-ingest access key', 'Aman', '1Password, DEV, PROD', 'ok', 'Test passed'],
    ['27 Oct 16:12', 'Clari API token', 'Aman', '1Password, DEV, PROD', 'fail', 'Test failed, restored previous'], ['27 Oct 16:20', 'Clari API token', 'Aman', '1Password, DEV, PROD', 'ok', 'Test passed'], ['12 Oct 11:00', 'Control plane TLS certificate', 'Priya', '1Password, PROD', 'ok', 'Test passed']];
  const C = { tab: 'rotate', cred: 0, stores: { op: true, dev: true, prod: true }, type: null, src: 'gen', opt: {}, after: { hook: true, test: true, slack: true }, length: null, done: false, manual: '', run: null };
  const typeOf = () => C.type || CREDS[C.cred][3];
  const optv = (t, i) => (C.opt[t + i] != null ? C.opt[t + i] : OPT[t][i][2]);
  function strength() {
    const t = typeOf();
    if (t === 'Password') { const len = +optv(t, 1), pool = optv(t, 2) === 'None' ? 62 : optv(t, 2) === 'All 32' ? 94 : 80; return Math.round(len * Math.log2(pool)); }
    if (t === 'Passphrase') { const w = +optv(t, 0), n = optv(t, 1).includes('long') ? 7776 : optv(t, 1).includes('short') ? 1296 : 2048; return Math.round(w * Math.log2(n)); }
    if (t === 'PIN') return Math.round(+optv(t, 0) * 3.32);
    if (t === 'API token / random secret') return +optv(t, 0) * 8;
    if (t === 'UUID') return optv(t, 0).startsWith('v4') ? 122 : 74;
    if (t === 'Key pair (RSA/EC/EdDSA)') return { 'RSA 2048': 112, 'RSA 3072': 128, 'RSA 4096': 152, 'EC P-256': 128, 'EC P-384': 192, 'Ed25519': 128 }[optv(t, 0)];
    if (t === 'SSH key pair') return { 'Ed25519': 128, 'ECDSA P-256': 128, 'ECDSA P-384': 192, 'RSA 3072': 128, 'RSA 4096': 152 }[optv(t, 0)];
    return null;
  }
  function preview() {
    const t = typeOf();
    if (t === 'Password') return '•'.repeat(+optv(t, 1) > 24 ? 24 : +optv(t, 1)) + (+optv(t, 1) > 24 ? ' …' : '');
    if (t === 'API token / random secret') return (optv(t, 2) === 'None' ? '' : optv(t, 2)) + '•••• •••• •••• ••••';
    if (t === 'Passphrase') return Array.from({ length: +optv(t, 0) }, () => '••••').join(optv(t, 2) === 'Space' ? ' ' : '-');
    return 'Shown as a fingerprint only';
  }
  const plan = () => ['Write 1Password', 'Write AWS DEV', 'Write AWS PROD'].filter((_, i) => [C.stores.op, C.stores.dev, C.stores.prod][i]).concat(C.after.hook ? ['Update the system'] : [], C.after.test ? ['Test the new value'] : [], C.after.slack ? ['Post a note in Slack'] : []);
  function runlog() {
    const r = C.run, dry = r.mode === 'dry', fin = r.n >= r.steps.length;
    return `<div class="runlog"><div class="lab">${dry ? 'Dry run' : 'Rotating'}</div>${r.steps.map((s, i) => `<div class="item">${lamp(i < r.n ? 'ok' : i === r.n ? 'run' : 'idle', '', true)}<span>${dry ? 'Would ' + s.charAt(0).toLowerCase() + s.slice(1) : s}</span><span class="pn">${i < r.n ? (dry ? 'checked' : 'done') : i === r.n ? 'now' : ''}</span></div>`).join('')}
      ${fin ? `<p class="say done-note" style="--c:var(--lamp-go);margin-top:10px">${dry ? 'Dry run finished. Nothing was written.' : 'Rotated. The previous value stays readable until the test has passed.'}</p><div class="acts" style="flex-direction:column;margin-top:8px"><button class="btn pri" data-keep data-again>${dry ? 'Back to the form' : 'Rotate another'}</button></div>` : '<p class="pn" style="margin-top:8px">Leave this page open. If a step fails, the previous versions are restored.</p>'}</div>`;
  }
  function start(mode) {
    const steps = plan(); C.run = { mode, steps, n: 0 };
    const tick = () => { if (!C.run || C.run.steps !== steps) return; C.run.n++; if (S.route === 'cred') render(); if (C.run.n < steps.length) setTimeout(tick, 650); else window.BX.toast(mode === 'dry' ? 'Dry run finished. Nothing was written.' : 'Rotated ' + CREDS[C.cred][0] + '.'); };
    render(); setTimeout(tick, 650);
  }
  function body() {
    const cr = CREDS[C.cred], t = typeOf(), due = cr[1] >= cr[2] - 8, prov = PROVIDER.includes(t);
    const sel = (id, arr, v) => `<select id="${id}" class="fsel">${arr.map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    const seg = (k, arr, v) => `<div class="seg">${arr.map(([a, l]) => `<button data-seg="${k}:${a}" data-keep class="${v === a ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const st = [['op', '1Password', 'Data Platform vault / ' + cr[4] + ' / ' + cr[0].split(' ').slice(1, 3).join('_').toUpperCase(), 'Source'], ['dev', 'AWS Secrets Manager DEV', 'us-east-1 · dev/data-platform/' + cr[4].toLowerCase() + '/…', 'In sync'], ['prod', 'AWS Secrets Manager PROD', 'us-east-1 · prod/data-platform/' + cr[4].toLowerCase() + '/…', 'In sync']];
    const step = (n, h, sub, inner) => `<div class="step"><div class="sn">${n}</div><div class="sb"><h3>${h}</h3><div class="ss">${sub}</div>${inner}</div></div>`;
    const opts = C.src === 'man' ? `<label class="field">Paste the value<textarea id="mv" rows="3" placeholder="Paste here. It stays on this machine and is checked for format only." data-keep>${esc(C.manual)}</textarea></label>` :
      `<div class="grid2">${OPT[t].map(([l, ch], i) => `<label class="field">${l}${sel('o' + i, ch, optv(t, i))}</label>`).join('')}</div>`;
    const stepsList = plan();
    const bits = strength();
    return `<div class="credgrid"><div>
      ${step(1, 'Credential', 'Pick from all 126 credentials', `<label class="field">${sel('cc', CREDS.map((c) => c[0] + ' · ' + c[1] + ' days old' + (c[1] >= c[2] - 8 ? ' · due' : '')), cr[0] + ' · ' + cr[1] + ' days old' + (due ? ' · due' : ''))}</label>
        <p class="say" style="--c:var(--${due ? 'lamp-hold' : 'lamp-go'})">Last rotated ${cr[1]} days ago, policy every ${cr[2]} days${due ? ', so it is due now' : ''}. Used by ${cr[5]}.</p>`)}
      ${step(2, 'Where to update', 'Pick one or more stores', st.map(([k, n, d, s]) => `<label class="store"><input type="checkbox" class="chk" data-st="${k}" ${C.stores[k] ? 'checked' : ''}><span><b>${n}</b><br><span class="pn">${esc(d)}</span></span><span class="pn" style="margin-left:auto">${s}</span></label>`).join(''))}
      ${step(3, 'Type of value', 'Defaults to the current type', `<label class="field">${sel('ct', TYPES, t)}</label>${seg('src', [['gen', 'Generate randomly'], ['man', 'Enter it myself']].concat(prov ? [['prov', 'Get it from the provider']] : []), C.src === 'prov' && !prov ? 'gen' : C.src)}`)}
      ${step(4, 'How to generate it', C.src === 'man' ? 'A format check runs before anything is written' : C.src === 'prov' ? 'The provider issues it through its API' : 'Options for ' + t.toLowerCase(), C.src === 'prov' ? `<p class="say">The new value is requested from the provider and written straight to the stores. You never see it.</p>` : opts)}
      ${step(5, 'After writing', 'Optional', [['hook', 'Update the system', 'Runs this credential\'s apply hook, for example ALTER USER … SET RSA_PUBLIC_KEY_2'], ['test', 'Test the new value', 'Connects with it before the old one is retired'], ['slack', 'Post a note in Slack', 'Says who rotated what, never the value']].map(([k, n, d]) => `<label class="store"><input type="checkbox" class="chk" data-af="${k}" ${C.after[k] ? 'checked' : ''}><span><b>${n}</b><br><span class="pn">${d}</span></span></label>`).join(''))}
    </div>
    <aside class="summary"><h3>Summary</h3>
      <dl class="kv"><dt>Credential</dt><dd>${esc(cr[0])}</dd><dt>Type</dt><dd>${esc(t)}</dd><dt>Source</dt><dd>${C.src === 'gen' ? 'Generated here' : C.src === 'man' ? 'Entered by you' : 'From the provider'}</dd><dt>Strength</dt><dd>${bits ? bits + ' bits' + (t.includes('Key pair') ? ' equivalent' : '') : 'Set by the provider'}</dd><dt>Stores</dt><dd>${[C.stores.op && '1Password', C.stores.dev && 'AWS DEV', C.stores.prod && 'AWS PROD'].filter(Boolean).join(', ') || 'None picked'}</dd></dl>
      <div><div class="lab">Format preview, masked</div><div class="mask">${esc(preview())}</div></div>
      ${C.run ? runlog() : `<div><div class="lab">Steps, in order</div>${stepsList.map((s, i) => `<div class="item"><span class="mono" style="width:16px;color:var(--pencil)">${i + 1}</span><span>${s}</span></div>`).join('')}<p class="pn" style="margin-top:8px">If any step fails, the previous versions are restored and it stops.</p></div>
      <div class="acts" style="flex-direction:column"><button class="btn pri" data-keep data-go="real" ${!stepsList.length || (C.src === 'man' && !C.manual.trim()) ? 'disabled' : ''}>Rotate</button><button class="btn" data-keep data-go="dry" ${!stepsList.length ? 'disabled' : ''}>Dry run</button></div>${!stepsList.length ? '<p class="pn">Pick at least one store.</p>' : C.src === 'man' && !C.manual.trim() ? '<p class="pn">Paste the value to rotate.</p>' : ''}`}
      <p class="pn">Runs on this machine only. The value is never shown, logged, or sent to Temporal.</p></aside></div>`;
  }
  function history() {
    const g = 'grid-template-columns:120px minmax(0,1.4fr) 90px minmax(0,1fr) minmax(0,1fr)';
    return `<section class="blk"><h2>History <small>past rotations, from the store histories</small></h2><div class="row hd" style="${g}"><span>When</span><span>Credential</span><span>By</span><span>Where</span><span>Result</span></div>
      ${HIST.map(([w, n, by, wh, k, r]) => `<div class="row" style="${g};cursor:default"><span class="mono">${w}</span><span class="nm">${n}</span><span>${by}</span><span class="meta">${wh}</span>${lamp(k, r)}</div>`).join('')}<div class="pager"><span>6 of 48, newest first</span></div></section>`;
  }
  window.BX.V.cred = () => shell('<a href="#utilities">Utilities</a> / Credential rotation',
    head('Credential rotation', 'Rotate any credential in 1Password and AWS Secrets Manager DEV and PROD. Runs on your machine with your own sign-ins; values are never shown.', '', window.BX.runin(['<b>126</b> credentials, 9 due in 14 days', 'this one <b>' + CREDS[C.cred][1] + ' of ' + CREDS[C.cred][2] + ' days</b>', '<b>3</b> stores connected'])) +
    `<div class="seg tabsrow"><button data-ct="rotate" data-keep class="${C.tab === 'rotate' ? 'on' : ''}">Rotate</button><button data-ct="history" data-keep class="${C.tab === 'history' ? 'on' : ''}">History<span class="n">48</span></button></div>` + (C.tab === 'rotate' ? body() : history()));
  BIND.cred = ($) => {
    $('[data-ct]').forEach((b) => b.onclick = () => { C.tab = b.dataset.ct; render(); });
    $('[data-seg]').forEach((b) => b.onclick = () => { C.src = b.dataset.seg.split(':')[1]; render(); });
    $('[data-st]').forEach((c) => c.onchange = () => { C.stores[c.dataset.st] = c.checked; render(); });
    $('[data-af]').forEach((c) => c.onchange = () => { C.after[c.dataset.af] = c.checked; render(); });
    const cc = $('#cc')[0]; if (cc) cc.onchange = () => { C.cred = cc.selectedIndex; C.type = null; C.opt = {}; render(); };
    const ct = $('#ct')[0]; if (ct) ct.onchange = () => { C.type = ct.value; C.opt = {}; if (C.src === 'prov' && !PROVIDER.includes(ct.value)) C.src = 'gen'; render(); };
    for (let i = 0; i < 8; i++) { const o = $('#o' + i)[0]; if (o) o.onchange = () => { C.opt[typeOf() + i] = o.value; render(); }; }
    const mv = $('#mv')[0]; if (mv) mv.oninput = () => { C.manual = mv.value; const g = $('[data-go=real]')[0]; if (g) g.disabled = !mv.value.trim(); };
    $('[data-again]').forEach((b) => b.onclick = () => { C.run = null; render(); });
    $('[data-go]').forEach((b) => b.onclick = async () => {
      const steps = plan(), cr = CREDS[C.cred][0], dry = b.dataset.go === 'dry';
      if (dry) return start('dry');
      const v = await window.BX.dialog({ title: 'Rotate ' + cr + '?', body: 'Writes the new value to ' + steps.filter((s) => s.startsWith('Write')).map((s) => s.slice(6)).join(', ') + ' in this order. Nothing is shown or logged.', items: steps.map((s, i) => [i + 1 + '. ' + s]), danger: true, reason: true, label: 'Rotate now' });
      if (v) start('real');
    });
  };
})();
