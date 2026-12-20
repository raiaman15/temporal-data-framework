class Utilities extends Base {
  init() {
    return { f: 'all' };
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
    const TL = { password: 'Password', passphrase: 'Passphrase', pin: 'PIN', api_token: 'API token', uuid: 'UUID', ssh: 'SSH key pair', keypair: 'Key pair', symmetric: 'Signing key', tls: 'TLS certificate', pgp: 'PGP key', totp: 'TOTP seed', db_login: 'Database login', aws_key: 'AWS access key', oauth: 'OAuth secret', issued: 'Issued token', manual: 'Other' };
    const f = this.state.f;
    let card;
    if (f === 'creds') {
      const rows = CREDS.slice().sort((a, b) => (b[4] / b[5]) - (a[4] / a[5])).map(([id, name, sys, type, age, pol, op, aws, jk, used]) => {
        const k = age >= pol ? 'fail' : age >= pol - 14 ? 'warn' : 'ok';
        return { name, k, status: k === 'fail' ? 'Overdue' : k === 'warn' ? 'Due soon' : 'OK', tip: 'Used by ' + used, cells: [sys, TL[type], '1Password, DEV, PROD', [age + ' / ' + pol + ' days', 'right']],
          p: { title: name, sub: sys + ' · ' + TL[type], k, status: k === 'fail' ? 'Overdue' : k === 'warn' ? 'Due soon' : 'OK', tone: k === 'ok' ? 'info' : 'warn',
            note: k === 'ok' ? 'Inside its rotation policy.' : 'Rotate it from Credential rotation; it runs on your machine.',
            facts: [['Age', age + ' days, policy ' + pol], ['1Password', op], ['AWS DEV and PROD', aws], ['Used by', used]], link: ['CredentialRotation', 'Rotate this credential'] } };
      });
      card = { kind: 'rows', title: 'All credentials', note: 'Most overdue first', total: 126, pagerNote: 'from 1Password and AWS Secrets Manager', tools: { search: 'Search credentials', filters: [['System', 'All'], ['Type', 'All'], ['Due', 'Any']] },
        cols: [['Credential'], ['System'], ['Type'], ['Stores'], ['Age', 'right'], ['Status']], rows };
    } else {
      const U = [
        ['Credential rotation', 'Rotate any credential in 1Password and AWS Secrets Manager DEV and PROD', 'warn', '9 due', ['CredentialRotation', 'Open credential rotation'], 'Last run 2 Dec by Aman'],
        ['Export Dagster run history', 'One-time export of old run history for the migration', 'idle', 'Not built yet', null, 'Next utility'],
      ];
      const rows = U.map(([name, what, k, status, link, last]) => ({ name, k, status, cells: [what, last],
        p: { title: name, sub: what, k, status, note: link ? 'Has its own screen. Runs on your machine with your own sign-ins.' : 'Gets its own screen after credential rotation is done.', facts: [['Runs on', 'Your machine only'], ['Last run', last]], link } }));
      card = { kind: 'rows', title: 'Utilities', note: 'Each utility has its own screen', cols: [['Utility'], ['What it does'], ['Last run'], ['Status']], rows };
    }
    return {
      title: 'Utilities', sub: 'Tools that run only on your machine, with your own sign-ins to 1Password and AWS. Nothing runs on shared workers.',
      tiles: [['Local runner', 'On', 'listens on this machine only', 'ok'], ['Credentials', '126', '9 due in the next 14 days', 'warn'], ['Stores', '3 connected', '1Password, AWS DEV, AWS PROD', 'ok']],
      seg: { key: 'f', opts: [['all', 'Utilities 2'], ['creds', 'Credentials 126']] },
      card,
    };
  }
}
Utilities.nav = 'internal';
Utilities.hero = 'credentials';
