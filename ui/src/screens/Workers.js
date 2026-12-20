class Workers extends Base {
  init() {
    return { view: 'q', ramp: '10', slots: '6' };
  }
  data() {

    const v = this.state.view;
    const q = [
      { name: 'ingest', meta: '3 workers · 9 tasks waiting · oldest 40 seconds', k: 'ok', status: 'Healthy',
        p: { title: 'Task queue: ingest', sub: 'Loads sources from APIs and S3 into RAW', k: 'ok', status: 'Healthy',
          facts: [['Workers', '3, all on v42'], ['Waiting', '9 tasks'], ['Oldest waiting', '40 seconds'], ['Rate', '38 tasks a minute']],
          itemsTitle: 'Workers', items: [['ingest-7f9c, v42', '6 of 8 slots busy', 'run', true], ['ingest-2b41, v42', '5 of 8 slots busy', 'run', true], ['ingest-c03d, v42', '4 of 8 slots busy', 'run', true]],
          ext: ['Open in Temporal UI', '/task-queues/ingest'] } },
      { name: 'dbt', meta: '2 workers · 5 tasks waiting · oldest 12 seconds', k: 'ok', status: 'Healthy',
        p: { title: 'Task queue: dbt', sub: 'dbt builds and tests', k: 'ok', status: 'Healthy',
          facts: [['Workers', '2, on v42 and v43'], ['Waiting', '5 tasks'], ['Oldest waiting', '12 seconds'], ['Rate', '11 tasks a minute']],
          itemsTitle: 'Workers', items: [['dbt-91aa, v42', '2 of 4 slots busy', 'run', true], ['dbt-5e07, v43', '1 of 4 slots busy', 'run', true]],
          ext: ['Open in Temporal UI', '/task-queues/dbt'] } },
      { name: 'backfill', meta: '1 worker · 120 tasks waiting · oldest 6 minutes', k: 'warn', status: 'Backed up',
        p: { title: 'Task queue: backfill', sub: 'Backfill partitions, low priority', k: 'warn', status: 'Backed up', tone: 'warn',
          note: 'Backfill tasks have low priority, so they wait while the ingest queue is busy. Add a worker to finish sooner, or let it catch up after 18:00.',
          facts: [['Workers', '1, on v41'], ['Waiting', '120 tasks'], ['Oldest waiting', '6 minutes'], ['Rate', '4 tasks a minute']],
          itemsTitle: 'Workers', items: [['backfill-a1f2, v41', '4 of 4 slots busy', 'warn', true]],
          ext: ['Open in Temporal UI', '/task-queues/backfill'] } },
    ];
    const RAMP = { '10': ['Ramp to 10%', 'v43 gets 10% of new runs. Runs already going stay on the version they started on.'],
      '50': ['Ramp to 50%', 'v43 gets half of new runs. Watch failures for a day before going further.'],
      '100': ['Make v43 current', 'All new runs use v43. v42 drains: its workers stay until its runs finish.'],
      back: ['Roll back to v42', 'New runs go back to v42 at once. Runs that started on v43 finish on v43.'] };
    const r = RAMP[this.state.ramp];
    const vers = [
      { name: 'v43', meta: 'Ramping · deployed today 11:02 by Aman · smoke tests 58 of 61 passed', k: 'warn', status: 'Ramp held at 10%',
        p: { title: 'Code version v43', sub: 'Worker deployment data-pipelines', k: 'warn', status: 'Ramp held at 10%', tone: 'warn', note: 'The ramp stops while smoke tests fail. ' + r[1],
          segs: [{ legend: 'Rollout', key: 'ramp', opts: [['10', '10%'], ['50', '50%'], ['100', 'Make current'], ['back', 'Roll back']] }],
          facts: [['Deployed', 'Today, 11:02'], ['Smoke tests', '58 of 61 passed'], ['Workers', '1 (dbt-5e07)'], ['Change', 'dbt 1.10 upgrade']],
          itemsTitle: 'Smoke tests that did not pass (one dev run per job)', items: [['ingest_gainsight_px', 'Timed out', 'fail', true], ['dbt_semantic', 'Compile error', 'fail', true], ['ingest_partner_api', '401 from source', 'fail', true]],
          reason: 'For example: tests passed in staging', primary: r[0], danger: this.state.ramp === 'back', ext: ['Open in Temporal UI', '/workers/deployments/data-pipelines'] } },
      { name: 'v42', meta: 'Current · gets 90% of new runs · 409 runs today', k: 'ok', status: 'Current',
        p: { title: 'Code version v42', sub: 'Worker deployment data-pipelines', k: 'ok', status: 'Current',
          facts: [['Current since', '9 Dec'], ['Runs today', '409'], ['Failed today', '3'], ['Workers', '5']] } },
      { name: 'v41', meta: 'Draining · 2 long backfill runs still pinned to it', k: 'idle', status: 'Draining',
        p: { title: 'Code version v41', sub: 'Worker deployment data-pipelines', k: 'idle', status: 'Draining',
          note: 'Keep the backfill-a1f2 worker until these 2 runs finish. After that the version can be shut down.',
          facts: [['Pinned runs', '2, in bf-1042'], ['Workers', '1'], ['New runs', 'None'], ['Safe to shut down', 'Not yet']] } },
    ];
    const lims = [
      { name: 'snowflake_load', meta: 'Loads into LOAD_WH · 4 of 6 slots in use', k: 'ok', status: '4 of 6',
        p: { title: 'Limit: snowflake_load', sub: 'Shared by every COPY INTO step on any pipeline', k: 'ok', status: '4 of ' + this.state.slots + ' in use',
          note: 'When all slots are busy, steps wait in line. Higher priority runs go first, so backfills wait behind hourly loads.',
          segs: [{ legend: 'Slots', key: 'slots', opts: [['4', '4'], ['6', '6'], ['8', '8']] }],
          facts: [['In use', '4'], ['Waiting', '0'], ['Busiest today', '6 at 06:00'], ['Warehouse', 'LOAD_WH, Medium']], reason: 'Why change it', primary: 'Save' } },
      { name: 'intercom_api', meta: 'Calls to Intercom · 180 of 300 a minute', k: 'ok', status: '60% used',
        p: { title: 'Limit: intercom_api', sub: 'Rate limit on the Intercom source', k: 'ok', status: '60% used', facts: [['Limit', '300 calls a minute'], ['Now', '180 a minute'], ['Set by', 'Intercom plan'], ['Applies to', 'ingest_intercom']] } },
      { name: 'clari_api', meta: 'Calls to Clari · not used while the schedule is paused', k: 'idle', status: 'Idle',
        p: { title: 'Limit: clari_api', sub: 'Rate limit on the Clari source', k: 'idle', status: 'Idle', facts: [['Limit', '100 calls per 10 seconds'], ['Now', '0'], ['Set by', 'Clari plan'], ['Applies to', 'ingest_clari']] } },
    ];
    const cards = { q: { kind: 'rows', title: 'Task queues', note: '6 workers online', rows: q },
      v: { kind: 'rows', title: 'Deployments', note: 'Each deploy runs a smoke test of every job in dev, then ramps with Temporal worker versioning', rows: vers },
      l: { kind: 'rows', title: 'Limits', note: 'Shared slots and source rate limits', rows: lims } };
    return {
      title: 'Workers', sub: 'Where runs execute: task queues and their workers, deployments with smoke tests, and shared limits.',
      tiles: [['Workers online', '6', 'on 3 task queues', 'ok'], ['Tasks waiting', '134', '120 are backfill', 'warn'], ['Latest deploy', 'v43 held at 10%', '3 smoke tests failed', 'warn']],
      seg: { key: 'view', opts: [['q', 'Task queues 3'], ['v', 'Deployments 3'], ['l', 'Limits 3']] },
      card: cards[v],
    };
  }
}
Workers.nav = 'workers';
Workers.hero = 'workers';
