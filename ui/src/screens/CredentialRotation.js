class CredentialRotation extends Base {
  init() {
    return { f: 'rotate' };
  }
  data() {
    // Credential registry: [id, name, system, default type, age days, policy days, 1Password item, AWS secret, JSON key, used by, apply-to-system hook]
    const CREDS = [
      ['sf_svc_ingest', 'Snowflake SVC_INGEST key pair', 'Snowflake', 'keypair', 82, 90, 'Snowflake / SVC_INGEST', 'data-platform/snowflake/svc_ingest', 'private_key', 'ingest-api, ingest-bulk workers', 'Set RSA_PUBLIC_KEY_2 on Snowflake user SVC_INGEST'],
      ['sf_svc_dbt', 'Snowflake SVC_DBT key pair', 'Snowflake', 'keypair', 41, 90, 'Snowflake / SVC_DBT', 'data-platform/snowflake/svc_dbt', 'private_key', 'dbt worker', 'Set RSA_PUBLIC_KEY_2 on Snowflake user SVC_DBT'],
      ['sf_reporting_pat', 'Snowflake SVC_REPORTING access token', 'Snowflake', 'issued', 77, 90, 'Snowflake / SVC_REPORTING PAT', 'data-platform/snowflake/svc_reporting', 'token', 'Cube and dashboards', null],
      ['sfdc_oauth', 'Salesforce connected app secret', 'Salesforce', 'oauth', 121, 180, 'Salesforce / TDF ingest app', 'data-platform/salesforce/oauth', 'client_secret', 'ingest_salesforce', null],
      ['clari_token', 'Clari API token', 'Clari', 'issued', 64, 180, 'Clari / API token', 'data-platform/clari/api', 'token', 'ingest_clari', null],
      ['cxsmapi_token', 'CXSMAPI service token', 'CXSMAPI', 'api_token', 88, 90, 'CXSMAPI / service token', 'data-platform/cxsmapi/token', 'token', 'ingest_cxsmapi', 'Register the new token in CXSMAPI (both stay valid for 24 hours)'],
      ['om_bot', 'OpenMetadata ingestion bot token', 'OpenMetadata', 'issued', 93, 90, 'OpenMetadata / ingestion-bot', 'data-platform/openmetadata/bot', 'jwt', 'catalog sync', null],
      ['aws_s3_ingest', 'AWS s3-ingest access key', 'AWS IAM', 'aws_key', 15, 90, 'AWS / svc-s3-ingest', 'data-platform/aws/svc-s3-ingest', 'aws_secret_access_key', 'ingest-files workers', null],
      ['pg_temporal', 'Postgres temporal_app login', 'PostgreSQL', 'db_login', 59, 90, 'Postgres / temporal_app', 'data-platform/rds/temporal_app', 'password', 'Temporal server, state store', 'Run ALTER ROLE temporal_app on the database'],
      ['gx_sftp', 'Gainsight PX SFTP key', 'Gainsight PX', 'ssh', 140, 365, 'Gainsight PX / SFTP', 'data-platform/gainsight/sftp', 'private_key', 'ingest_gainsight_px', null],
      ['webhook_secret', 'Ingest webhook signing secret', 'Framework API', 'symmetric', 33, 180, 'Framework API / webhook secret', 'data-platform/api/webhook', 'secret', 'Framework API', null],
      ['api_tls', 'Control plane TLS certificate', 'Framework API', 'tls', 301, 365, 'Framework API / TLS', 'data-platform/api/tls', 'certificate', 'Framework API, UI', null],
      ['partner_pgp', 'Partner export PGP key', 'Exports', 'pgp', 200, 730, 'Exports / partner PGP', 'data-platform/exports/pgp', 'private_key', 'export_partner_files', null],
      ['sf_breakglass', 'Snowflake break-glass admin password', 'Snowflake', 'password', 45, 90, 'Snowflake / BREAKGLASS_ADMIN', 'data-platform/snowflake/breakglass', 'password', 'People only, sealed', 'Run ALTER USER BREAKGLASS_ADMIN SET PASSWORD'],
      ['sf_breakglass_totp', 'Snowflake break-glass MFA seed', 'Snowflake', 'totp', 45, 365, 'Snowflake / BREAKGLASS_ADMIN', 'data-platform/snowflake/breakglass_mfa', 'totp_seed', 'People only, sealed', null],
      ['backup_pass', 'State store backup passphrase', 'Backups', 'passphrase', 170, 365, 'Backups / restic', 'data-platform/backups/restic', 'passphrase', 'nightly backup job', null],
    ];
    const TYPES = [
      ['password', 'Password'], ['passphrase', 'Passphrase (random words)'], ['pin', 'PIN or numeric code'],
      ['api_token', 'API token or random secret'], ['uuid', 'UUID'],
      ['ssh', 'SSH key pair'], ['keypair', 'Key pair (RSA, EC, Ed25519) for apps such as Snowflake or JWT'],
      ['symmetric', 'Encryption or signing key (AES, HMAC, Fernet, JWT secret)'], ['tls', 'TLS certificate and private key'],
      ['pgp', 'PGP key pair'], ['totp', 'TOTP seed for two-factor sign-in'],
      ['db_login', 'Database login (user and password)'], ['aws_key', 'AWS IAM access key'], ['oauth', 'OAuth client secret'],
      ['issued', 'Token issued by a service (access token, bot token)'], ['manual', 'Other value, entered by hand'],
    ];
    const v = (k, d) => this.v(k, d), on = (k, d) => this.isOn(k, d);
    const L2 = Math.log2;
    const mask = (s, keep) => s.slice(0, keep) + '\u2022'.repeat(Math.max(4, s.length - keep - 2)) + s.slice(-2);
    const pick = (alpha, n, seed) => { let o = '', x = seed || 7; for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) % 2147483648; o += alpha[x % alpha.length]; } return o; };
    const A = { up: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lo: 'abcdefghijklmnopqrstuvwxyz', dg: '0123456789', amb: '0Oo1lI|' };
    const SYM = { all: '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~', url: '-._~', shell: '!#%+-=?^_', custom: null };
    const days = (n) => n + ' days';

    const id = v('cred', 'sf_svc_ingest');
    const C = CREDS.find((c) => c[0] === id) || CREDS[0];
    const [, cname, csys, ctype, cage, cpol, cop, caws, cjson, cused, chook] = C;
    const vt = v('vt', ctype);
    const issuedType = ['aws_key', 'oauth', 'issued'].includes(vt);
    const src = vt === 'manual' ? 'manual' : v('src', issuedType ? 'issued' : 'gen');
    const due = cage >= cpol - 14;

    // ---------- per-type generation options ----------
    let F = [], fmt = '', bits = 0, preview = '', made = 'Generate on this machine';
    if (vt === 'password' || vt === 'db_login') {
      const pre = vt === 'db_login' ? ({ postgres: 'postgres', mysql: 'mysql', sqlserver: 'sqlserver', oracle: 'oracle', redshift: 'postgres', mongodb: 'none' })[v('db_eng', 'postgres')] : v('pw_preset', csys === 'Snowflake' ? 'snowflake' : 'none');
      const P = { none: [32, 'all', false, ''], snowflake: [32, 'shell', false, 'Snowflake: 8 to 256 characters with an uppercase letter, a lowercase letter and a digit.'],
        postgres: [32, 'shell', false, 'PostgreSQL and RDS: leaves out / " @ : and space, which break connection strings.'], mysql: [32, 'shell', false, 'MySQL: at most 32 characters; leaves out / " @ and space.'],
        sqlserver: [32, 'shell', false, 'SQL Server: 8 to 128 characters with three of the four character sets.'], oracle: [30, 'shell', true, 'Oracle: at most 30 characters, must start with a letter; leaves out " and @.'],
        ad: [24, 'all', false, 'Active Directory: three of four character sets, no part of the user name.'], salesforce: [24, 'url', false, 'Salesforce: at least 8 characters with a letter and a digit.'] }[pre] || [32, 'all', false, ''];
      const len = v('pw_len', P[0]), sets = ['up', 'lo', 'dg', 'sy'].filter((s) => on('pw_' + s, true)), sym = v('pw_sym', P[1]);
      const symc = sym === 'custom' ? v('pw_symc', '!@#%^*-_=+') : SYM[sym];
      let alpha = sets.map((s) => (s === 'sy' ? symc : A[s])).join('');
      if (on('pw_amb', true)) alpha = alpha.split('').filter((ch) => !A.amb.includes(ch)).join('');
      bits = Math.round(len * L2(Math.max(2, alpha.length)));
      preview = mask(pick(alpha || 'x', len, 11), 3);
      fmt = len + ' characters, ' + (sets.length ? sets.map((s) => ({ up: 'A-Z', lo: 'a-z', dg: '0-9', sy: 'symbols' })[s]).join(' ') : 'no sets');
      if (vt === 'db_login') {
        const eng = v('db_eng', 'postgres'), strat = v('db_strat', 'alt'), user = v('db_user', 'temporal_app');
        F.push({ t: 'select', key: 'db_eng', label: 'Database', def: 'postgres', opts: [['postgres', 'PostgreSQL / Aurora PostgreSQL'], ['mysql', 'MySQL / Aurora MySQL / MariaDB'], ['sqlserver', 'SQL Server'], ['oracle', 'Oracle'], ['redshift', 'Amazon Redshift'], ['mongodb', 'MongoDB / DocumentDB']] });
        F.push({ t: 'seg', key: 'db_strat', label: 'Rotation style', def: 'alt', opts: [['single', 'Same user, new password'], ['alt', 'Two users, take turns']],
          help: strat === 'alt' ? 'Clones ' + user + ' as ' + user + '_clone and switches between them, so open connections never break.' : 'Changes the password in place. Connections using the old one fail at next sign-in.' });
        F.push({ t: 'text', key: 'db_user', label: 'User', def: 'temporal_app', mono: true });
        F.push({ t: 'text', key: 'db_host', label: 'Host and port', def: 'tdf-prod.cluster-xxxx.us-east-1.rds.amazonaws.com:5432', mono: true });
        F.push({ t: 'step', key: 'pw_len', label: 'Password length', def: P[0], min: 16, max: 128, step: 4, unit: 'characters' });
        F.push({ t: 'select', key: 'db_store', label: 'Store as', def: 'json', opts: [['json', 'JSON: engine, host, port, username, password, dbname (AWS RDS format)'], ['url', 'Connection URL'], ['pw', 'Password only']] });
        F.push({ t: 'note', note: P[3] || 'No extra rules for this database.', tone: 'idle' });
        fmt = (strat === 'alt' ? 'Two users, ' : 'Same user, ') + len + '-character password, ' + ({ json: 'RDS JSON', url: 'URL', pw: 'password only' })[v('db_store', 'json')];
        preview = v('db_store', 'json') === 'url' ? eng + '://' + user + ':' + mask(pick(alpha || 'x', len, 11), 3) + '@tdf-prod…:5432/temporal' : '{"engine": "' + eng + '", "username": "' + user + (strat === 'alt' ? '_clone' : '') + '", "password": "' + mask(pick(alpha || 'x', len, 11), 3) + '", "host": "tdf-prod…", "port": 5432, "dbname": "temporal"}';
      } else {
        F.push({ t: 'select', key: 'pw_preset', label: 'Rules of the system it is for', def: csys === 'Snowflake' ? 'snowflake' : 'none', opts: [['none', 'No extra rules'], ['snowflake', 'Snowflake'], ['postgres', 'PostgreSQL / RDS'], ['mysql', 'MySQL'], ['sqlserver', 'SQL Server'], ['oracle', 'Oracle'], ['ad', 'Active Directory / LDAP'], ['salesforce', 'Salesforce']] });
        F.push({ t: 'step', key: 'pw_len', label: 'Length', def: P[0], min: 8, max: 128, step: 1, unit: 'characters' });
        F.push({ t: 'chips', label: 'Use these characters', wide: true, items: [{ key: 'pw_up', t: 'Uppercase A-Z', def: true }, { key: 'pw_lo', t: 'Lowercase a-z', def: true }, { key: 'pw_dg', t: 'Digits 0-9', def: true }, { key: 'pw_sy', t: 'Symbols', def: true }] });
        if (on('pw_sy', true)) F.push({ t: 'select', key: 'pw_sym', label: 'Which symbols', def: P[1], opts: [['all', 'All 32 printable symbols'], ['shell', 'Safe in shells and connection strings  ! # % + - = ? ^ _'], ['url', 'Safe in URLs  - . _ ~'], ['custom', 'Only these…']] });
        if (on('pw_sy', true) && sym === 'custom') F.push({ t: 'text', key: 'pw_symc', label: 'Allowed symbols', def: '!@#%^*-_=+', mono: true });
        F.push({ t: 'step', key: 'pw_min', label: 'At least', def: 1, min: 0, max: 4, unit: 'of each chosen set' });
        F.push({ t: 'switch', key: 'pw_amb', sw: 'Leave out look-alike characters', def: true, on: 'No 0 O o 1 l I |, so it can be read aloud or typed.', off: 'Every character in the chosen sets can appear.' });
        F.push({ t: 'switch', key: 'pw_first', sw: 'Start with a letter', def: P[2], on: 'Needed by Oracle and some older tools.', off: 'Any character can come first.' });
        F.push({ t: 'switch', key: 'pw_rep', sw: 'No character twice in a row', def: false, on: 'Avoids aa, 11 and similar.', off: 'Repeats allowed (they are rare).' });
        if (P[3]) F.push({ t: 'note', note: P[3], tone: 'idle' });
      }
    } else if (vt === 'passphrase') {
      const n = v('pp_words', 6), list = v('pp_list', 'eff_large'), size = { eff_large: 7776, eff_short: 1296, bip39: 2048 }[list];
      const sep = v('pp_sep', '-'), cs = v('pp_case', 'first');
      bits = Math.round(n * L2(size) + (on('pp_num', true) ? L2(10) : 0) + (on('pp_sym', false) ? 3 : 0));
      const W = ['correct', 'glider', 'umbrella', 'pickle', 'orbit', 'velvet', 'harbor', 'tundra', 'mosaic', 'falcon', 'quartz', 'lantern'];
      let words = W.slice(0, n).map((w, i) => cs === 'each' || (cs === 'first' && i === 0) ? w[0].toUpperCase() + w.slice(1) : cs === 'random' && i % 2 ? w.toUpperCase() : w);
      const j = sep === 'digit' ? '7' : sep === 'none' ? '' : sep === 'space' ? ' ' : sep;
      preview = words.slice(0, 2).join(j) + j + '\u2022\u2022\u2022\u2022' + j + '\u2022\u2022\u2022\u2022' + (on('pp_num', true) ? j + '\u2022' : '') + (on('pp_sym', false) ? '!' : '');
      fmt = n + ' words from ' + size.toLocaleString('en-US') + ', "' + (sep === 'space' ? 'space' : sep) + '" between';
      F.push({ t: 'step', key: 'pp_words', label: 'Words', def: 6, min: 3, max: 12, unit: 'words' });
      F.push({ t: 'select', key: 'pp_list', label: 'Word list', def: 'eff_large', opts: [['eff_large', 'EFF long list (7,776 words)'], ['eff_short', 'EFF short list (1,296 words, easier to type)'], ['bip39', 'BIP-39 English (2,048 words)']] });
      F.push({ t: 'seg', key: 'pp_sep', label: 'Between words', def: '-', opts: [['-', 'Hyphen'], ['space', 'Space'], ['.', 'Period'], ['_', 'Underscore'], ['digit', 'Random digit'], ['none', 'Nothing']] });
      F.push({ t: 'select', key: 'pp_case', label: 'Capitals', def: 'first', opts: [['lower', 'all lowercase'], ['first', 'Capitalize the first word'], ['each', 'Capitalize Every Word'], ['random', 'RANDOM words in capitals']] });
      F.push({ t: 'switch', key: 'pp_num', sw: 'Add a number', def: true, on: 'One random digit at the end.', off: 'Words only.' });
      F.push({ t: 'switch', key: 'pp_sym', sw: 'Add a symbol', def: false, on: 'One symbol at the end, for systems that require one.', off: 'No symbol.' });
    } else if (vt === 'pin') {
      const n = v('pin_len', 6); bits = Math.round(n * L2(10)); preview = '\u2022'.repeat(n); fmt = n + ' digits';
      F.push({ t: 'step', key: 'pin_len', label: 'Digits', def: 6, min: 4, max: 12, unit: 'digits' });
      F.push({ t: 'switch', key: 'pin_weak', sw: 'Block weak PINs', def: true, on: 'No runs (1234), repeats (1111), pairs (1212) or years (1984).', off: 'Any digits allowed.' });
    } else if (vt === 'api_token') {
      const nb = v('tk_bytes', 32), enc = v('tk_enc', 'base62'), pre = v('tk_prefix', 'cxs_live_'), crc = on('tk_crc', true), grp = v('tk_group', 'none');
      const E = { base62: [L2(62), A.up + A.lo + A.dg], hex: [4, '0123456789abcdef'], HEX: [4, '0123456789ABCDEF'], b64: [6, A.up + A.lo + A.dg + '+/'], b64u: [6, A.up + A.lo + A.dg + '-_'], b32: [5, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'], b58: [L2(58), '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'] }[enc];
      const n = Math.ceil(nb * 8 / E[0]); bits = nb * 8;
      let body = pick(E[1], n, 5); if (grp !== 'none') body = body.match(new RegExp('.{1,' + grp + '}', 'g')).join('-');
      preview = pre + mask(body, 4) + (crc ? '_' + pick(A.up + A.lo + A.dg, 6, 9) : '') + (enc === 'b64' && nb % 3 ? '='.repeat(3 - nb % 3) : '');
      fmt = (pre ? pre + ' + ' : '') + n + ' ' + ({ base62: 'base62', hex: 'hex', HEX: 'HEX', b64: 'base64', b64u: 'base64url', b32: 'base32', b58: 'base58' })[enc] + ' characters' + (crc ? ' + checksum' : '');
      F.push({ t: 'step', key: 'tk_bytes', label: 'Randomness', def: 32, min: 16, max: 64, step: 8, unit: 'bytes (' + nb * 8 + ' bits)' });
      F.push({ t: 'select', key: 'tk_enc', label: 'Characters', def: 'base62', opts: [['base62', 'Letters and digits (base62)'], ['hex', 'Hex, lowercase'], ['HEX', 'Hex, uppercase'], ['b64', 'Base64'], ['b64u', 'Base64 URL-safe, no padding'], ['b32', 'Base32 (RFC 4648)'], ['b58', 'Base58 (no 0 O I l)']] });
      F.push({ t: 'text', key: 'tk_prefix', label: 'Prefix', def: 'cxs_live_', mono: true, help: 'A fixed prefix lets secret scanners spot leaked tokens.' });
      F.push({ t: 'select', key: 'tk_group', label: 'Grouping', def: 'none', opts: [['none', 'One block'], ['4', 'Hyphen every 4 characters'], ['8', 'Hyphen every 8 characters']] });
      F.push({ t: 'switch', key: 'tk_crc', sw: 'Add a checksum', def: true, on: 'Adds 6 characters of CRC32, so a typo or fake token is caught before any call.', off: 'Random part only.' });
    } else if (vt === 'uuid') {
      const ver = v('uu_ver', 'v4'), f = v('uu_fmt', 'std'); bits = ver === 'v4' ? 122 : 74;
      const base = (ver === 'v4' ? '3f6c2a1e-9d4b-4c7e-b2a8-5e1f7d9c0b2d' : '0193d2a6-7c41-7e09-a3b8-6f2c9e1d4a57');
      let u = f === 'nohyph' ? base.replace(/-/g, '') : f === 'upper' ? base.toUpperCase() : f === 'braces' ? '{' + base + '}' : f === 'urn' ? 'urn:uuid:' + base : base;
      preview = mask(u, 8); fmt = 'UUID ' + ver + ', ' + ({ std: 'standard', nohyph: 'no hyphens', upper: 'uppercase', braces: 'in braces', urn: 'URN' })[f];
      F.push({ t: 'seg', key: 'uu_ver', label: 'Version', def: 'v4', opts: [['v4', 'v4 random'], ['v7', 'v7 time-ordered']], help: ver === 'v7' ? 'Sorts by creation time; only 74 bits are random.' : '122 random bits.' });
      F.push({ t: 'select', key: 'uu_fmt', label: 'Format', def: 'std', opts: [['std', '8-4-4-4-12, lowercase'], ['nohyph', 'No hyphens'], ['upper', 'Uppercase'], ['braces', 'In braces {…}'], ['urn', 'URN (urn:uuid:…)']] });
    } else if (vt === 'ssh') {
      const alg = v('ssh_alg', 'ed25519'), pf = v('ssh_pfmt', 'openssh'), pp = v('ssh_pp', 'none'), cm = v('ssh_comment', 'svc_sftp@tdf 2026-12-17');
      const nm = { ed25519: ['ssh-ed25519', 'AAAAC3NzaC1lZDI1NTE5AAAAI', 128], ecdsa256: ['ecdsa-sha2-nistp256', 'AAAAE2VjZHNhLXNoYTItbmlzdHAyNTY', 128], ecdsa384: ['ecdsa-sha2-nistp384', 'AAAAE2VjZHNhLXNoYTItbmlzdHAzODQ', 192], ecdsa521: ['ecdsa-sha2-nistp521', 'AAAAE2VjZHNhLXNoYTItbmlzdHA1MjE', 256], rsa3072: ['ssh-rsa', 'AAAAB3NzaC1yc2EAAAADAQABAAABgQ', 128], rsa4096: ['ssh-rsa', 'AAAAB3NzaC1yc2EAAAADAQABAAACAQ', 152] }[alg];
      bits = nm[2];
      const pub = v('ssh_pub', 'authorized');
      preview = (pub === 'authorized' ? nm[0] + ' ' + nm[1] + '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022 ' + cm : pub === 'rfc4716' ? '---- BEGIN SSH2 PUBLIC KEY ----\nComment: "' + cm + '"\n' + nm[1] + '\u2022\u2022\u2022\u2022\n---- END SSH2 PUBLIC KEY ----' : '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA\u2022\u2022\u2022\u2022\n-----END PUBLIC KEY-----') + '\n' + (v('ssh_fp', 'sha256') === 'sha256' ? 'SHA256:\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022' : 'MD5:\u2022\u2022:\u2022\u2022:\u2022\u2022');
      fmt = nm[0] + ', ' + ({ openssh: 'OpenSSH', pem: 'PEM', pkcs8: 'PKCS#8' })[pf] + ' private key' + (pp === 'none' ? '' : ', passphrase');
      F.push({ t: 'select', key: 'ssh_alg', label: 'Algorithm', def: 'ed25519', opts: [['ed25519', 'Ed25519 (recommended)'], ['ecdsa256', 'ECDSA P-256'], ['ecdsa384', 'ECDSA P-384'], ['ecdsa521', 'ECDSA P-521'], ['rsa3072', 'RSA 3072'], ['rsa4096', 'RSA 4096 (old servers)']] });
      F.push({ t: 'select', key: 'ssh_pfmt', label: 'Private key format', def: 'openssh', opts: alg === 'ed25519' ? [['openssh', 'OpenSSH (default)'], ['pkcs8', 'PKCS#8 PEM']] : [['openssh', 'OpenSSH (default)'], ['pem', alg.startsWith('rsa') ? 'PEM, PKCS#1 (older tools)' : 'PEM, SEC1 (older tools)'], ['pkcs8', 'PKCS#8 PEM']] });
      F.push({ t: 'seg', key: 'ssh_pp', label: 'Passphrase on the private key', def: 'none', opts: [['none', 'None'], ['gen', 'Generate one'], ['enter', 'Enter one']], help: pp === 'none' ? 'Fine for service accounts whose key lives only in secret stores.' : 'Stored as a separate field next to the key.' });
      if (pp !== 'none' && pf === 'openssh') F.push({ t: 'step', key: 'ssh_rounds', label: 'Key derivation rounds (bcrypt)', def: 64, min: 16, max: 256, step: 16, unit: 'rounds' });
      F.push({ t: 'text', key: 'ssh_comment', label: 'Comment', def: 'svc_sftp@tdf 2026-12-17', mono: true });
      F.push({ t: 'select', key: 'ssh_pub', label: 'Public key format', def: 'authorized', opts: [['authorized', 'authorized_keys line'], ['rfc4716', 'RFC 4716 (SSH2, for some SFTP vendors)'], ['pem', 'PEM (SPKI)']] });
      F.push({ t: 'select', key: 'ssh_fp', label: 'Fingerprint', def: 'sha256', opts: [['sha256', 'SHA256 (base64)'], ['md5', 'MD5 (legacy, colon hex)']] });
      F.push({ t: 'switch', key: 'ssh_cert', sw: 'Sign it as an OpenSSH certificate', def: false, on: 'Signed with the SSH user CA key from 1Password (Infra / SSH user CA).', off: 'Plain key pair; add the public key to the server yourself or with step 5.' });
      if (on('ssh_cert', false)) { F.push({ t: 'text', key: 'ssh_princ', label: 'Principals', def: 'sftp-gainsight', mono: true }); F.push({ t: 'select', key: 'ssh_valid', label: 'Certificate valid for', def: '30', opts: [['1', '1 day'], ['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['365', '1 year']] }); }
    } else if (vt === 'keypair') {
      const alg = v('kp_alg', 'rsa2048'), rsa = alg.startsWith('rsa'), ec = alg.startsWith('p');
      const pf = v('kp_pfmt', 'pkcs8'), enc = v('kp_enc', 'none'), pub = v('kp_pub', csys === 'Snowflake' ? 'body' : 'spki'), fp = v('kp_fp', csys === 'Snowflake' ? 'sha256b64' : 'sha256hex');
      bits = { rsa2048: 112, rsa3072: 128, rsa4096: 152, p256: 128, p384: 192, p521: 256, ed25519: 128, ed448: 224 }[alg];
      const pemName = pf === 'pkcs1' ? 'RSA PRIVATE KEY' : pf === 'sec1' ? 'EC PRIVATE KEY' : enc === 'aes' ? 'ENCRYPTED PRIVATE KEY' : 'PRIVATE KEY';
      preview = (pf === 'jwk' ? '{"kty": "' + (rsa ? 'RSA' : ec ? 'EC' : 'OKP') + '", "d": "\u2022\u2022\u2022\u2022", …}' : pf === 'der' ? 'MIIEvQIBADANBgkqhkiG9w0B\u2022\u2022\u2022\u2022' : '-----BEGIN ' + pemName + '-----\nMIIEvQIBADANBgkqhkiG9w0B\u2022\u2022\u2022\u2022\n-----END ' + pemName + '-----') +
        '\n' + (pub === 'body' ? 'RSA_PUBLIC_KEY = MIIBIjANBgkqhkiG9w0B\u2022\u2022\u2022\u2022' : pub === 'jwk' ? 'public JWK {"kty": …, "n": "\u2022\u2022\u2022\u2022"}' : pub === 'ssh' ? 'ssh-rsa AAAAB3Nza\u2022\u2022\u2022\u2022' : '-----BEGIN PUBLIC KEY----- \u2022\u2022\u2022\u2022') +
        '\n' + (fp === 'sha256b64' ? 'RSA_PUBLIC_KEY_FP = SHA256:\u2022\u2022\u2022\u2022' : fp === 'jwkthumb' ? 'kid = \u2022\u2022\u2022\u2022 (RFC 7638)' : 'sha256 = \u2022\u2022\u2022\u2022');
      fmt = ({ rsa2048: 'RSA 2048', rsa3072: 'RSA 3072', rsa4096: 'RSA 4096', p256: 'EC P-256', p384: 'EC P-384', p521: 'EC P-521', ed25519: 'Ed25519', ed448: 'Ed448' })[alg] + ', ' + ({ pkcs8: 'PKCS#8', pkcs1: 'PKCS#1', sec1: 'SEC1', der: 'DER', jwk: 'JWK' })[pf] + (enc === 'aes' ? ' encrypted' : '');
      F.push({ t: 'select', key: 'kp_alg', label: 'Algorithm', def: 'rsa2048', opts: [['rsa2048', 'RSA 2048 (Snowflake minimum)'], ['rsa3072', 'RSA 3072'], ['rsa4096', 'RSA 4096'], ['p256', 'EC P-256 (ES256)'], ['p384', 'EC P-384 (ES384)'], ['p521', 'EC P-521 (ES512)'], ['ed25519', 'Ed25519 (EdDSA)'], ['ed448', 'Ed448']],
        help: csys === 'Snowflake' && !rsa ? 'Snowflake key-pair sign-in needs RSA.' : rsa ? 'Public exponent 65537.' : '' });
      F.push({ t: 'select', key: 'kp_pfmt', label: 'Private key format', def: 'pkcs8', opts: [['pkcs8', 'PKCS#8 PEM (Snowflake and most libraries)']].concat(rsa ? [['pkcs1', 'PKCS#1 PEM (RSA only)']] : ec ? [['sec1', 'SEC1 PEM (EC only)']] : [], [['der', 'DER, base64 on one line'], ['jwk', 'JWK (JSON)']]) });
      F.push({ t: 'seg', key: 'kp_enc', label: 'Encrypt the private key', def: 'none', opts: [['none', 'No'], ['aes', 'Yes, AES-256']], help: enc === 'aes' ? 'PKCS#8 encrypted (PBES2). The passphrase is stored as its own field.' : 'The stores already encrypt it; most apps expect it plain.' });
      if (enc === 'aes') { F.push({ t: 'seg', key: 'kp_pp', label: 'Passphrase', def: 'gen', opts: [['gen', 'Generate one'], ['enter', 'Enter one']] }); F.push({ t: 'select', key: 'kp_kdf', label: 'Key derivation', def: 'scrypt', opts: [['scrypt', 'scrypt (N=2^17)'], ['pbkdf2', 'PBKDF2-SHA256, 600,000 rounds']] }); }
      F.push({ t: 'select', key: 'kp_pub', label: 'Public key format', def: csys === 'Snowflake' ? 'body' : 'spki', opts: [['spki', 'PEM with header (SPKI)'], ['body', 'One line, no header (Snowflake RSA_PUBLIC_KEY)'], ['jwk', 'JWK (for a JWKS endpoint)'], ['ssh', 'OpenSSH line']] });
      F.push({ t: 'select', key: 'kp_fp', label: 'Fingerprint', def: csys === 'Snowflake' ? 'sha256b64' : 'sha256hex', opts: [['sha256b64', 'SHA256 of DER, base64 (Snowflake RSA_PUBLIC_KEY_FP)'], ['sha256hex', 'SHA256, hex'], ['jwkthumb', 'JWK thumbprint (RFC 7638), used as kid']] });
      F.push({ t: 'chips', label: 'Save these fields', wide: true, items: [{ key: 'kp_s_priv', t: 'Private key', def: true }, { key: 'kp_s_pub', t: 'Public key', def: true }, { key: 'kp_s_fp', t: 'Fingerprint', def: true }, { key: 'kp_s_pp', t: 'Passphrase', def: enc === 'aes' }] });
    } else if (vt === 'symmetric') {
      const k = v('sy_kind', 'whsec');
      const K = { aes256: [32, 'AES-256 key'], aes128: [16, 'AES-128 key'], chacha: [32, 'ChaCha20-Poly1305 key'], hmac256: [32, 'HMAC-SHA256 secret'], hmac512: [64, 'HMAC-SHA512 secret'], jwt256: [32, 'JWT HS256 secret'], jwt384: [48, 'JWT HS384 secret'], jwt512: [64, 'JWT HS512 secret'], fernet: [32, 'Fernet key'], django: [37, 'Django SECRET_KEY'], whsec: [32, 'Webhook signing secret'] }[k];
      const fixed = ['fernet', 'django', 'whsec'].includes(k), enc = fixed ? null : v('sy_enc', 'b64');
      bits = K[0] * 8 > 256 ? 256 : K[0] * 8;
      preview = k === 'fernet' ? mask(pick(A.up + A.lo + A.dg + '-_', 43, 3) + '=', 4) : k === 'django' ? mask(pick(A.lo + A.dg + '!@#$%^&*(-_=+)', 50, 3), 4) : k === 'whsec' ? 'whsec_' + mask(pick(A.up + A.lo + A.dg + '+/', 43, 3) + '=', 4) : enc === 'hex' ? mask(pick('0123456789abcdef', K[0] * 2, 3), 4) : enc === 'jwk' ? '{"kty": "oct", "kid": "' + v('sy_kid', 'v8') + '", "k": "\u2022\u2022\u2022\u2022"}' : mask(pick(A.up + A.lo + A.dg + (enc === 'b64u' ? '-_' : '+/'), Math.ceil(K[0] * 4 / 3), 3), 4);
      fmt = K[1] + ', ' + K[0] + ' bytes' + (enc ? ', ' + ({ b64: 'base64', b64u: 'base64url', hex: 'hex', jwk: 'JWK' })[enc] : '');
      F.push({ t: 'select', key: 'sy_kind', label: 'Kind of key', def: 'whsec', wide: true, opts: [['aes256', 'AES-256 key (32 bytes), for AES-GCM'], ['aes128', 'AES-128 key (16 bytes)'], ['chacha', 'ChaCha20-Poly1305 key (32 bytes)'], ['hmac256', 'HMAC-SHA256 secret (32 bytes)'], ['hmac512', 'HMAC-SHA512 secret (64 bytes)'], ['jwt256', 'JWT HS256 secret (32 bytes)'], ['jwt384', 'JWT HS384 secret (48 bytes)'], ['jwt512', 'JWT HS512 secret (64 bytes)'], ['fernet', 'Fernet key (Python cryptography)'], ['django', 'Django SECRET_KEY (50 characters)'], ['whsec', 'Webhook signing secret (whsec_ + base64)']] });
      if (!fixed) F.push({ t: 'select', key: 'sy_enc', label: 'Encoding', def: 'b64', opts: [['b64', 'Base64'], ['b64u', 'Base64 URL-safe'], ['hex', 'Hex'], ['jwk', 'JWK (kty oct)']] });
      else F.push({ t: 'note', note: k === 'fernet' ? 'Fernet keys are always 32 bytes in URL-safe base64.' : k === 'django' ? 'Django keys are 50 characters from its own alphabet.' : 'Same shape as Stripe and Svix: whsec_ plus 32 random bytes in base64.', tone: 'idle' });
      F.push({ t: 'text', key: 'sy_kid', label: 'Key version label', def: 'v8', mono: true, help: 'Stored with the key, so data signed or encrypted with older keys still works.' });
      F.push({ t: 'switch', key: 'sy_keep', sw: 'Keep older versions for reading', def: true, on: 'Older keys stay in a key ring field; only the new one signs or encrypts.', off: 'Only the new key is kept. Data from older keys can no longer be read.' });
    } else if (vt === 'tls') {
      const mode = v('tls_mode', 'ca'), alg = v('tls_alg', 'p256'), out = v('tls_out', 'pem'), d = v('tls_days', '365');
      bits = { p256: 128, p384: 192, rsa2048: 112, rsa3072: 128, rsa4096: 152, ed25519: 128 }[alg];
      preview = mode === 'csr' ? '-----BEGIN CERTIFICATE REQUEST-----\nMIIBNDCB3AIBADBQMQswCQYD\u2022\u2022\u2022\u2022\n-----END CERTIFICATE REQUEST-----' : '-----BEGIN CERTIFICATE-----\nMIIBtjCCAV2gAwIBAgIU\u2022\u2022\u2022\u2022\n-----END CERTIFICATE-----\n' + (out === 'p12' ? 'bundle.p12 (password in its own field)' : '-----BEGIN PRIVATE KEY----- \u2022\u2022\u2022\u2022');
      fmt = ({ self: 'Self-signed', csr: 'CSR', ca: 'Internal CA' })[mode] + ', ' + ({ p256: 'EC P-256', p384: 'EC P-384', rsa2048: 'RSA 2048', rsa3072: 'RSA 3072', rsa4096: 'RSA 4096', ed25519: 'Ed25519' })[alg] + ', ' + d + ' days';
      F.push({ t: 'seg', key: 'tls_mode', label: 'Who signs it', def: 'ca', wide: true, opts: [['self', 'Self-signed'], ['ca', 'Internal CA (from 1Password)'], ['csr', 'Make a CSR to sign elsewhere']], help: mode === 'csr' ? 'Stores the key now and the CSR for your CA. Paste the signed certificate later to finish.' : '' });
      F.push({ t: 'select', key: 'tls_alg', label: 'Key algorithm', def: 'p256', opts: [['p256', 'EC P-256 (recommended)'], ['p384', 'EC P-384'], ['rsa2048', 'RSA 2048'], ['rsa3072', 'RSA 3072'], ['rsa4096', 'RSA 4096'], ['ed25519', 'Ed25519 (limited client support)']] });
      F.push({ t: 'select', key: 'tls_days', label: 'Valid for', def: '365', opts: [['30', '30 days'], ['90', '90 days'], ['365', '1 year'], ['397', '397 days (public CA maximum)'], ['825', '825 days (internal only)']] });
      F.push({ t: 'text', key: 'tls_cn', label: 'Common name', def: 'control-plane.internal.example', mono: true });
      F.push({ t: 'text', key: 'tls_org', label: 'Organization and country', def: 'Data Platform, US' });
      F.push({ t: 'text', key: 'tls_san', label: 'Other names (SAN)', def: 'DNS:control-plane.internal.example, DNS:tdf-api, IP:10.20.0.15', mono: true, wide: true });
      F.push({ t: 'seg', key: 'tls_use', label: 'Used for', def: 'server', opts: [['server', 'Server'], ['client', 'Client (mTLS)'], ['both', 'Both']] });
      F.push({ t: 'select', key: 'tls_out', label: 'Save as', def: 'pem', opts: [['pem', 'PEM: certificate, key and chain as separate fields'], ['bundle', 'One PEM bundle'], ['p12', 'PKCS#12 (.p12) with a generated password']] });
    } else if (vt === 'pgp') {
      const alg = v('pg_alg', 'ed25519'); bits = alg === 'ed25519' ? 128 : alg === 'rsa3072' ? 128 : 152;
      preview = '-----BEGIN PGP PRIVATE KEY BLOCK-----\nlFgEZ2F\u2022\u2022\u2022\u2022\n-----END PGP PRIVATE KEY BLOCK-----\n' + v('pg_uid', 'TDF Partner Export <data-exports@example.com>');
      fmt = ({ ed25519: 'Ed25519 + Cv25519', rsa3072: 'RSA 3072', rsa4096: 'RSA 4096' })[alg] + ', expires ' + ({ '1y': 'in 1 year', '2y': 'in 2 years', never: 'never' })[v('pg_exp', '2y')];
      F.push({ t: 'select', key: 'pg_alg', label: 'Algorithm', def: 'ed25519', opts: [['ed25519', 'Ed25519 sign + Cv25519 encrypt (modern)'], ['rsa3072', 'RSA 3072'], ['rsa4096', 'RSA 4096 (older partners)']] });
      F.push({ t: 'select', key: 'pg_exp', label: 'Expires', def: '2y', opts: [['1y', 'In 1 year'], ['2y', 'In 2 years'], ['never', 'Never']] });
      F.push({ t: 'text', key: 'pg_uid', label: 'User ID', def: 'TDF Partner Export <data-exports@example.com>', wide: true });
      F.push({ t: 'chips', label: 'Subkeys', items: [{ key: 'pg_sign', t: 'Sign', def: true }, { key: 'pg_encr', t: 'Encrypt', def: true }] });
      F.push({ t: 'seg', key: 'pg_pp', label: 'Passphrase', def: 'gen', opts: [['gen', 'Generate one'], ['enter', 'Enter one']] });
      F.push({ t: 'select', key: 'pg_out', label: 'Save as', def: 'armor', opts: [['armor', 'ASCII armored'], ['bin', 'Binary, base64']] });
      F.push({ t: 'switch', key: 'pg_rev', sw: 'Save a revocation certificate', def: true, on: 'Lets you cancel the key later even if it is lost.', off: 'No revocation certificate.' });
    } else if (vt === 'totp') {
      const nb = v('to_bytes', 20), alg = v('to_alg', 'SHA1'), dg = v('to_dig', '6'), per = v('to_per', '30'); bits = nb * 8;
      preview = 'otpauth://totp/' + v('to_issuer', 'Snowflake') + ':' + v('to_acct', 'BREAKGLASS_ADMIN') + '?secret=' + '\u2022'.repeat(8) + '&algorithm=' + alg + '&digits=' + dg + '&period=' + per;
      fmt = nb + '-byte base32 seed, ' + alg + ', ' + dg + ' digits, ' + per + ' s';
      F.push({ t: 'step', key: 'to_bytes', label: 'Seed length', def: 20, min: 10, max: 64, step: 2, unit: 'bytes, shown as base32' });
      F.push({ t: 'seg', key: 'to_alg', label: 'Hash', def: 'SHA1', opts: [['SHA1', 'SHA1 (most apps)'], ['SHA256', 'SHA256'], ['SHA512', 'SHA512']] });
      F.push({ t: 'seg', key: 'to_dig', label: 'Code length', def: '6', opts: [['6', '6 digits'], ['8', '8 digits']] });
      F.push({ t: 'seg', key: 'to_per', label: 'New code every', def: '30', opts: [['30', '30 seconds'], ['60', '60 seconds']] });
      F.push({ t: 'text', key: 'to_issuer', label: 'Issuer', def: 'Snowflake' });
      F.push({ t: 'text', key: 'to_acct', label: 'Account', def: 'BREAKGLASS_ADMIN', mono: true });
      F.push({ t: 'note', note: '1Password saves it as a one-time password field, so it shows live codes. The service must be given the new seed in step 5.', tone: 'idle' });
    } else if (vt === 'aws_key') {
      bits = 240; made = 'Create a new key in AWS IAM';
      preview = '{"aws_access_key_id": "AKIA' + '\u2022'.repeat(12) + '", "aws_secret_access_key": "' + '\u2022'.repeat(12) + '"}';
      fmt = 'IAM user ' + v('aw_user', 'svc-s3-ingest') + ', ' + ({ json: 'JSON', fields: '2 fields', profile: 'credentials file' })[v('aw_fmt', 'json')];
      F.push({ t: 'text', key: 'aw_user', label: 'IAM user', def: 'svc-s3-ingest', mono: true, help: 'DEV and PROD each get a key from their own AWS account.' });
      F.push({ t: 'select', key: 'aw_old', label: 'Old key', def: 'deact', opts: [['deact', 'Deactivate after the new key passes the test'], ['deact7', 'Deactivate now, delete after 7 days'], ['del', 'Delete after the new key passes the test'], ['keep', 'Leave active (not recommended)']] });
      F.push({ t: 'select', key: 'aw_fmt', label: 'Store as', def: 'json', opts: [['json', 'JSON: aws_access_key_id, aws_secret_access_key'], ['fields', 'Two separate fields'], ['profile', 'AWS credentials file profile']] });
      F.push({ t: 'note', note: 'IAM allows two keys per user. If there are already two, the inactive one is deleted first.', tone: 'idle' });
    } else if (vt === 'oauth') {
      const pr = v('oa_prov', 'salesforce'), api = ['entra', 'okta'].includes(pr); bits = 256; made = api ? 'Create a new secret with the provider' : 'Paste the secret from the provider';
      preview = '{"client_id": "' + v('oa_client', '3MVG9pRzvMkjMb6l') + '", "client_secret": "' + '\u2022'.repeat(16) + '", "token_url": "…/oauth2/token"}';
      fmt = ({ salesforce: 'Salesforce', entra: 'Microsoft Entra ID', okta: 'Okta', google: 'Google Cloud', generic: 'Other' })[pr] + (api ? ', via API' : ', pasted');
      F.push({ t: 'select', key: 'oa_prov', label: 'Provider', def: 'salesforce', opts: [['salesforce', 'Salesforce connected app'], ['entra', 'Microsoft Entra ID app'], ['okta', 'Okta app'], ['google', 'Google Cloud OAuth client'], ['generic', 'Other']],
        help: api ? 'Created through the provider API with your own sign-in.' : 'This provider has no API for it: copy the new secret from its console when asked.' });
      F.push({ t: 'text', key: 'oa_client', label: 'Client ID', def: '3MVG9pRzvMkjMb6l', mono: true });
      if (pr === 'entra') F.push({ t: 'select', key: 'oa_exp', label: 'Secret expires', def: '12', opts: [['6', 'In 6 months'], ['12', 'In 12 months'], ['24', 'In 24 months (maximum)']] });
      F.push({ t: 'select', key: 'oa_old', label: 'Old secret', def: 'after', opts: [['after', 'Remove after the new one passes the test'], ['7', 'Remove after 7 days'], ['keep', 'Keep']] });
      F.push({ t: 'select', key: 'oa_fmt', label: 'Store as', def: 'json', opts: [['json', 'JSON: client_id, client_secret, token_url'], ['secret', 'Secret only']] });
    } else if (vt === 'issued') {
      const pr = v('is_prov', csys === 'Snowflake' ? 'sf_pat' : csys === 'OpenMetadata' ? 'om_bot' : 'other'); bits = 256; made = pr === 'other' ? 'Paste the token from the service' : 'Ask the service for a new token';
      const P = { sf_pat: ['Snowflake access token', 'ALTER USER … ADD PROGRAMMATIC ACCESS TOKEN, with your own Snowflake sign-in', 'ROLE_REPORTING'], om_bot: ['OpenMetadata bot token', 'Bot token API, with your admin sign-in', 'ingestion-bot'],
        github: ['GitHub fine-grained token', 'Must be made in GitHub settings: you paste it', 'contents:read'], dbt: ['dbt Cloud service token', 'dbt Cloud API', 'Job Admin'], slack: ['Slack bot token', 'Slack app settings: you paste it', 'chat:write'],
        pagerduty: ['PagerDuty API key', 'PagerDuty API', 'read-only'], datadog: ['Datadog API key', 'Datadog API', 'org key'], other: ['Other', 'You paste it', ''] }[pr];
      preview = ({ sf_pat: 'eyJraWQiOi\u2022\u2022\u2022\u2022', om_bot: 'eyJraWQiOi\u2022\u2022\u2022\u2022', github: 'github_pat_11A\u2022\u2022\u2022\u2022', dbt: 'dbtc_\u2022\u2022\u2022\u2022', slack: 'xoxb-\u2022\u2022\u2022\u2022', pagerduty: 'u+\u2022\u2022\u2022\u2022', datadog: '\u2022\u2022\u2022\u2022 (32 hex)', other: '\u2022\u2022\u2022\u2022' })[pr];
      fmt = P[0] + ', expires in ' + v('is_exp', '90') + ' days';
      F.push({ t: 'select', key: 'is_prov', label: 'Service', def: pr, opts: [['sf_pat', 'Snowflake programmatic access token'], ['om_bot', 'OpenMetadata bot token (JWT)'], ['github', 'GitHub fine-grained token'], ['dbt', 'dbt Cloud service token'], ['slack', 'Slack bot token'], ['pagerduty', 'PagerDuty API key'], ['datadog', 'Datadog API key'], ['other', 'Other service (paste)']], help: P[1] + '.' });
      F.push({ t: 'select', key: 'is_exp', label: 'Expires in', def: '90', opts: [['30', '30 days'], ['60', '60 days'], ['90', '90 days'], ['180', '180 days'], ['365', '1 year']] });
      F.push({ t: 'text', key: 'is_scope', label: 'Role or scopes', def: P[2], mono: true });
      F.push({ t: 'select', key: 'is_old', label: 'Old token', def: 'after', opts: [['after', 'Revoke after the new one passes the test'], ['7', 'Revoke after 7 days'], ['keep', 'Let it expire on its own']] });
    }

    // Manual entry replaces the generator options
    if (src === 'manual') {
      F = [{ t: 'select', key: 'mn_kind', label: 'Shape of the value', def: ['ssh', 'keypair', 'tls', 'pgp'].includes(vt) ? 'multi' : 'line', opts: [['line', 'Single line'], ['multi', 'Several lines (key or certificate)'], ['json', 'JSON']] },
        { t: 'select', key: 'mn_check', label: 'Check before saving', def: 'type', opts: [['type', 'It matches the chosen type'], ['json', 'It is valid JSON'], ['pem', 'It is valid PEM'], ['regex', 'It matches a pattern'], ['none', 'No check']] },
        v('mn_check', 'type') === 'regex' ? { t: 'text', key: 'mn_re', label: 'Pattern', def: '^[A-Za-z0-9_-]{40}$', mono: true } : null,
        { t: 'text', key: 'mn_val', label: 'Value', def: '', ph: 'Paste here. It is hidden and never shown again.', mono: true, wide: true },
        { t: 'note', note: 'Pasted values stay on this machine until they are written to the stores. They are not kept in history or logs.', tone: 'idle' }];
      preview = '\u2022'.repeat(24); fmt = 'Entered by hand'; made = 'Check the value on this machine'; bits = 0;
    }

    // ---------- stores and steps ----------
    const D = [['d_op', '1Password', 'Data Platform vault / ' + cop, true], ['d_dev', 'AWS Secrets Manager DEV', 'us-east-1 · ' + caws.replace('data-platform', 'dev/data-platform'), true], ['d_prod', 'AWS Secrets Manager PROD', 'us-east-1 · ' + caws.replace('data-platform', 'prod/data-platform'), true]];
    const chosen = D.filter((d) => on(d[0], d[3]));
    const hook = chook && on('apply', true), test = on('verify', true);
    const steps = [[made, fmt]].concat(chosen.map((d) => ['Write to ' + d[1].replace('AWS Secrets Manager', 'AWS'), d[0] === 'd_op' ? 'New item version; history keeps the old one' : 'New version as AWSCURRENT; old one becomes AWSPREVIOUS']));
    if (hook) steps.push(['Update ' + csys, chook]);
    if (test) steps.push(['Test it', 'Sign in or call ' + csys + ' with the new value']);
    if (on('notify', true)) steps.push(['Tell the team', 'Post in #data-platform without the value']);

    const sections = [
      { title: 'Credential', sub: 'Pick from all 126 credentials', fields: [
        { t: 'select', key: 'cred', label: 'Credential to rotate', def: 'sf_svc_ingest', wide: true, reset: { vt: undefined, src: undefined }, opts: CREDS.map((c) => [c[0], c[1] + '  ·  ' + c[4] + ' days old' + (c[4] >= c[5] - 14 ? '  ·  due' : '')]) },
        { t: 'note', note: 'Last rotated ' + cage + ' days ago, policy every ' + cpol + ' days' + (due ? ', so it is due now' : '') + '. Used by ' + cused + '.', tone: due ? 'warn' : 'idle' }] },
      { title: 'Where to update', sub: 'Pick one or more stores', fields: [
        { t: 'checks', items: D.map(([key, t, sub, def], n) => ({ key, t, sub, def, tag: n ? ['In sync', 'ok'] : ['Source', 'run'] })) },
        on('d_dev', true) || on('d_prod', true) ? { t: 'select', key: 'aws_shape', label: 'Format in AWS', def: 'json', opts: [['json', 'JSON with named keys'], ['plain', 'Plain text (single values only)']] } : null,
        on('d_dev', true) || on('d_prod', true) ? { t: 'text', key: 'aws_jkey', label: 'Main JSON key', def: cjson, mono: true } : null] },
      { title: 'Type of value', sub: 'Defaults to what this credential holds today', fields: [
        { t: 'select', key: 'vt', label: 'Type', def: ctype, wide: true, reset: { src: undefined }, opts: TYPES, help: vt !== ctype ? 'Changes the type from ' + TYPES.find((t) => t[0] === ctype)[1] + '. Apps that read it may need a change too.' : '' },
        vt === 'manual' ? null : { t: 'seg', key: 'src', label: 'New value', def: issuedType ? 'issued' : 'gen', wide: true, opts: issuedType ? [['issued', 'Get it from the provider'], ['manual', 'Paste it myself']] : [['gen', 'Generate randomly'], ['manual', 'Enter it myself']] }] },
      { title: src === 'manual' ? 'Enter the value' : src === 'issued' ? 'How to get the new value' : 'How to generate it', sub: src === 'gen' ? 'Made on this machine with Python secrets and cryptography' : '', fields: F },
      { title: 'After writing', sub: 'Native version history keeps the old value for rollback', fields: [
        chook ? { t: 'switch', key: 'apply', sw: 'Update ' + csys, def: true, on: chook + '.', off: 'You update ' + csys + ' yourself.' } : null,
        { t: 'switch', key: 'verify', sw: 'Test the new value', def: true, on: 'Signs in or calls ' + csys + ' with it; stops and rolls back on failure.', off: 'No test. Not recommended for PROD.' },
        { t: 'switch', key: 'notify', sw: 'Tell the team in Slack', def: true, on: 'Posts who rotated what and where. Never the value.', off: 'No message.' }] },
    ];
    const prod = on('d_prod', true);
    const hist = [
      ['Snowflake SVC_DBT key pair', 'Key pair', '1Password, DEV, PROD', 'Aman', '6 Nov 10:12', 'ok', 'Rotated'],
      ['AWS s3-ingest access key', 'AWS access key', '1Password, DEV, PROD', 'Aman', '2 Dec 16:40', 'ok', 'Rotated'],
      ['Ingest webhook signing secret', 'Signing key', '1Password, DEV, PROD', 'Engineer 2', '14 Nov 09:05', 'ok', 'Rotated'],
      ['Postgres temporal_app login', 'Database login', '1Password, PROD', 'Engineer 3', '19 Oct 18:22', 'fail', 'Rolled back'],
      ['Postgres temporal_app login', 'Database login', '1Password, PROD', 'Engineer 3', '19 Oct 18:31', 'ok', 'Rotated'],
      ['Snowflake break-glass admin password', 'Password', '1Password', 'Aman', '2 Nov 11:00', 'ok', 'Rotated'],
      ['Clari API token', 'Issued token', '1Password, DEV, PROD', 'Engineer 2', '14 Oct 14:47', 'ok', 'Rotated'],
      ['Control plane TLS certificate', 'TLS certificate', '1Password, DEV, PROD', 'Aman', '20 Feb 2026', 'ok', 'Rotated'],
    ];
    const f = this.state.f;
    const card = f === 'history'
      ? { kind: 'rows', title: 'Rotation history', note: 'Values are never stored here', total: 48, tools: { search: 'Search credentials', filters: [['Store', 'All'], ['Result', 'All']] }, cols: [['Credential'], ['Type'], ['Stores'], ['By'], ['When'], ['Result']],
        rows: hist.map(([name, type, st, by, at, k, status]) => ({ name, k, status, cells: [type, st, by, at], p: { title: name, sub: 'Rotated ' + at + ' by ' + by, k, status, facts: [['Type', type], ['Stores', st], ['Ran on', by + '\u2019s machine'], ['Tested', k === 'ok' ? 'Passed' : 'Failed, old value restored']] } })) }
      : { kind: 'form', title: 'Rotate ' + cname, note: 'Runs on this machine only', form: { sections,
        sumTitle: 'Summary', facts: [['Credential', cname], ['Type', (TYPES.find((t) => t[0] === vt) || TYPES[0])[1].replace(/ \(.*\)/, '').replace(/ for apps.*/, '')], ['Format', fmt], ['Strength', bits ? '~' + bits + ' bits' : 'Unknown (entered by hand)'], ['Stores', chosen.length ? chosen.map((d) => d[1].replace('AWS Secrets Manager', 'AWS')).join(', ') : 'None picked'], ['Runs on', 'This Mac, not on workers']],
        prevLabel: 'Format preview (not the real value)', preview, stepsLabel: 'What happens', steps,
        msg: !chosen.length ? ['Pick at least one store.', 'warn'] : prod ? ['PROD is selected. 1Password and AWS ask you to approve before anything is written.', 'warn'] : ['Values never leave this machine except into the stores you picked, and never enter Temporal history.', 'idle'],
        done: { dry: ['Dry run passed: access to ' + chosen.length + ' stores and the format are fine. Nothing was written.', 'info'], go: ['Rotated in ' + chosen.length + ' stores' + (test ? ', test passed' : '') + '. The old value is kept as AWSPREVIOUS and in 1Password history.', 'ok'] },
        dryLabel: 'Dry run', goLabel: chosen.length > 1 ? 'Rotate in ' + chosen.length + ' stores' : 'Rotate', danger: false } };
    return {
      crumb: ['Utilities', 'Utilities'], title: 'Credential rotation',
      sub: 'Rotate any credential in 1Password and AWS Secrets Manager DEV and PROD. Runs on your machine with your own sign-ins; values are never shown.',
      tiles: [['Credentials', '126', '9 due in the next 14 days', 'warn'], ['This one', cage + ' of ' + cpol + ' days', due ? 'Due now' : 'Within policy', due ? 'warn' : 'ok'], ['Stores', '3 connected', '1Password, AWS DEV, AWS PROD', 'ok']],
      seg: { key: 'f', opts: [['rotate', 'Rotate'], ['history', 'History 48']] },
      card,
    };
  }
}
CredentialRotation.nav = 'internal';
CredentialRotation.hero = 'credentials';
