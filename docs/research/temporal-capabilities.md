# Temporal capabilities a data-pipeline UI can expose (research, 16 Dec 2026)

Scope: what a local FastAPI app can do against a self-hosted Temporal cluster using only Temporal's APIs (Python SDK `Client`, raw gRPC `WorkflowService` / `OperatorService` via `client.workflow_service` / `client.operator_service`, or the frontend HTTP/JSON API).

## 0. Versions this was checked against

| Component | Latest seen | How verified |
|---|---|---|
| Temporal Server (OSS) | **v1.32.3** (v1.32.0 released 11 Sep 2026). No public v1.33.x OSS tag yet; `v1.33.0-1xx.x` tags exist but look like Cloud/internal builds. | `git ls-remote` on temporalio/temporal; GitHub release pages |
| API protos (temporalio/api) | master @ 14 Dec 2026 | cloned repo; RPC list below comes straight from `service.proto` |
| Python SDK | **1.38.0** (PyPI and repo main) | pypi.org, cloned temporalio/sdk-python |
| Temporal CLI | v1.10.x | git tags, `internal/temporalcli/commands.yaml` |
| Temporal Web UI | v2.60.1 | git tags, `src/routes` in temporalio/ui |

Important caveats for a UI builder:
- The Python SDK's high-level `WorkflowHandle` only has `describe, fetch_history(_events), query, signal, start_update/execute_update, cancel, terminate, result`. **Reset, delete, pause/unpause, update-options, activity pause/reset/update-options, batch ops, task-queue describe/config, worker list, deployments, workflow rules, namespaces** all need raw RPCs (`client.workflow_service.<rpc>(request_proto)` / `client.operator_service.<rpc>`). This is stable and supported; it's just lower-level.
- Many newer features need a **dynamic config flag** turned on in the self-hosted cluster (listed per feature; defaults verified in server `v1.32.3` source `common/dynamicconfig/constants.go` and `chasm/lib/*/config.go`). The UI should detect "feature disabled" errors (typically `Unimplemented` / `PermissionDenied` / `FailedPrecondition`) and grey out the action instead of crashing. `GetSystemInfo` returns a `capabilities` struct that can help feature-detect.

Sources: https://github.com/temporalio/temporal/releases , https://github.com/temporalio/temporal/releases/tag/v1.32.0 , https://github.com/temporalio/api (service.proto), https://pypi.org/project/temporalio/

---

## 1. Full RPC inventory (from temporalio/api, Dec 2026)

**WorkflowService** (client-facing; worker-only Poll*/Respond*/Record* omitted):
RegisterNamespace, DescribeNamespace, ListNamespaces, UpdateNamespace, DeprecateNamespace(deprecated), StartWorkflowExecution, ExecuteMultiOperation, GetWorkflowExecutionHistory, GetWorkflowExecutionHistoryReverse, RequestCancelWorkflowExecution, SignalWorkflowExecution, SignalWithStartWorkflowExecution, ResetWorkflowExecution, TerminateWorkflowExecution, DeleteWorkflowExecution, ListOpen/ClosedWorkflowExecutions (legacy), ListWorkflowExecutions, ListArchivedWorkflowExecutions, ScanWorkflowExecutions (deprecated, now an alias of List), CountWorkflowExecutions, GetSearchAttributes, ResetStickyTaskQueue, ShutdownWorker, QueryWorkflow, DescribeWorkflowExecution, DescribeTaskQueue, GetClusterInfo, GetSystemInfo, ListTaskQueuePartitions, CreateSchedule, DescribeSchedule, UpdateSchedule, PatchSchedule, ListScheduleMatchingTimes, DeleteSchedule, ListSchedules, CountSchedules, Update/GetWorkerBuildIdCompatibility (deprecated), Update/GetWorkerVersioningRules (deprecated), GetWorkerTaskReachability (deprecated), DescribeDeployment / ListDeployments / GetDeploymentReachability / Get/SetCurrentDeployment (deprecated "deployments" pre-release), DescribeWorkerDeploymentVersion, SetWorkerDeploymentCurrentVersion, DescribeWorkerDeployment, DeleteWorkerDeployment, DeleteWorkerDeploymentVersion, SetWorkerDeploymentRampingVersion, ListWorkerDeployments, CreateWorkerDeployment*, CreateWorkerDeploymentVersion*, Update/ValidateWorkerDeploymentVersionComputeConfig*, UpdateWorkerDeploymentVersionMetadata, SetWorkerDeploymentManager*, UpdateWorkflowExecution, PollWorkflowExecutionUpdate, StartBatchOperation, StopBatchOperation, DescribeBatchOperation, ListBatchOperations, UpdateActivityOptions, UpdateWorkflowExecutionOptions, PauseActivity, UnpauseActivity, ResetActivity, CreateWorkflowRule, DescribeWorkflowRule, DeleteWorkflowRule, ListWorkflowRules, TriggerWorkflowRule, RecordWorkerHeartbeat, ListWorkers, CountWorkers, DescribeWorker, UpdateTaskQueueConfig, FetchWorkerConfig, UpdateWorkerConfig, PauseWorkflowExecution, UnpauseWorkflowExecution, Start/Describe/Poll/List/Count/RequestCancel/Terminate/Delete/Pause/Reset/Unpause ActivityExecution + UpdateActivityExecutionOptions (standalone activities), Start/Describe/Poll/List/Count/RequestCancel/Terminate/Delete NexusOperationExecution (standalone Nexus), PollWorkflowExecutionTimeSkipping.
(* = marked "Experimental" in the proto comments.)

**OperatorService**: AddSearchAttributes, RemoveSearchAttributes, ListSearchAttributes, DeleteNamespace, SoftDeleteNamespace, RestoreNamespace, DescribeNamespaceRestore, AddOrUpdateRemoteCluster, RemoveRemoteCluster, ListClusters, GetNexusEndpoint, CreateNexusEndpoint, UpdateNexusEndpoint, DeleteNexusEndpoint, ListNexusEndpoints.
(Note: SoftDelete/Restore namespace RPCs exist in the protos; whether OSS v1.32 implements them is **unconfirmed**.)

Source: https://github.com/temporalio/api/blob/master/temporal/api/workflowservice/v1/service.proto , https://github.com/temporalio/api/blob/master/temporal/api/operatorservice/v1/service.proto

---

## 2. Capability catalogue

Legend: **OSS** = works on self-hosted. Maturity as stated by Temporal; "n/s" = not stated in docs I could find.

### 2.1 Workflow executions: list, count, describe, history

| Capability | What it is | API | OSS | Maturity / version | Why a pipeline operator wants it |
|---|---|---|---|---|---|
| List with List Filter | SQL-like filter over executions (`WorkflowType='ingest' AND ExecutionStatus='Failed' AND StartTime > ...`) | `ListWorkflowExecutions` / Py `client.list_workflows(query)` | Yes (needs advanced visibility: SQL v8+/PG/ES) | GA. v1.32 made the "unified query converter" default with **breaking changes** (type-mismatch comparisons and Text-vs-empty-string now error). `NOW() - '24h'` relative time needs Server **1.33+** (not yet in OSS) | The Runs page; every filter chip = a List Filter fragment |
| Operators | `= != > >= < <=`, `AND OR NOT ()`, `BETWEEN`, `IN / NOT IN`, `STARTS_WITH / NOT STARTS_WITH` (Keyword), `IS NULL / IS NOT NULL`; ORDER BY limited (not on Cloud) | — | Yes | GA | Build a query builder that compiles to List Filter |
| Count + group-by | Approximate count; `GROUP BY ExecutionStatus` returns per-group counts | `CountWorkflowExecutions` / Py `client.count_workflows(query)` | Yes | GA | Status tiles ("12 failed in last 24h"), asset health badges, cheap dashboards |
| Describe | Status, times, history length/size, pending activities, pending children, pending Nexus ops, callbacks, pause info, reset info, versioning info | `DescribeWorkflowExecution` / Py `handle.describe()` | Yes | GA | Run detail header + "what is it waiting on now" |
| Pending activities | Per activity: state (SCHEDULED/STARTED/CANCEL_REQUESTED/**PAUSED**/PAUSE_REQUESTED), attempt, last failure, last heartbeat time + details, next attempt time, current retry interval, last worker identity, pause info | part of Describe | Yes | GA | Shows "step X retrying, attempt 7, next try in 4m, last error ..." |
| Event history | Full or reverse history, long-poll for new events | `GetWorkflowExecutionHistory(Reverse)` / Py `handle.fetch_history_events()` | Yes | GA | Run timeline/Gantt of steps, raw debug view, JSON download |
| Stack trace | Built-in query `__stack_trace` (Python returns task stack) | `QueryWorkflow` with `__stack_trace` / CLI `temporal workflow stack` | Yes | GA (needs a live worker) | "Why is this stuck?" button |
| Workflow metadata query | Built-in query `__temporal_workflow_metadata` returns definition (handlers) + current details | `QueryWorkflow` / CLI `temporal workflow metadata` | Yes | n/s | Auto-discover a workflow's signals/queries/updates to render action forms |
| Archived executions | List closed executions after retention, from archive store | `ListArchivedWorkflowExecutions`; CLI `workflow list --archived` (experimental) | Yes, if archival configured (s3/gcs; `filestore` APIs don't work) | **Experimental** | Long-term audit of old pipeline runs |
| Default search attributes useful for pipelines | `WorkflowId, WorkflowType, ExecutionStatus (incl. Paused), StartTime, CloseTime, ExecutionTime, ExecutionDuration, TaskQueue, HistoryLength, RootWorkflowId, ParentWorkflowId, TemporalScheduledById, TemporalScheduledStartTime, TemporalSchedulePaused, TemporalWorkerDeploymentVersion, TemporalWorkflowVersioningBehavior (1.30+), BuildIds` | — | Yes | GA (some per-version) | `TemporalScheduledById` = "runs of this schedule"; `RootWorkflowId` = "all sub-runs of this backfill" |

Sources: https://docs.temporal.io/list-filter , https://docs.temporal.io/web-ui , https://github.com/temporalio/temporal/releases/tag/v1.32.0 , proto `CountWorkflowExecutionsResponse`, `PendingActivityInfo`.

### 2.2 Messaging: signals, queries, updates, *-with-start

| Capability | API | OSS | Maturity | Pipeline value |
|---|---|---|---|---|
| Signal | `SignalWorkflowExecution` / `handle.signal()` | Yes | GA | "Approve", "skip partition", "add more input files" to a running pipeline |
| Signal-with-start | `SignalWithStartWorkflowExecution` / `client.start_workflow(..., start_signal=...)` | Yes | GA | Idempotent "ensure the per-asset coordinator is running and give it this event" (sensor-like) |
| Query | `QueryWorkflow` / `handle.query()` | Yes | GA (rejected while workflow is Paused) | Live progress ("partition 34/120") without touching history |
| Update (sync, validated, returns value) | `UpdateWorkflowExecution`, `PollWorkflowExecutionUpdate` / `handle.execute_update()`, `start_update(wait_for_stage=ACCEPTED)` | Yes (`frontend.enableUpdateWorkflowExecution` default true) | **GA** (announced Jan 2025) | Safe operator commands with validation + result (e.g. "change concurrency to 4" → returns new config) |
| Update-with-start | `ExecuteMultiOperation` / `client.start_update_with_start_workflow()`, `execute_update_with_start_workflow()` with `WithStartWorkflowOperation` (must set `id_conflict_policy`) | Yes | **GA since OSS v1.28.0** (Jul 2025) | "Trigger or join the running materialization and get a handle back" in one round trip |
| Dynamic handlers | `dynamic=True` | Yes | GA | Generic UI forms for arbitrary signal/update names |

Sources: https://docs.temporal.io/develop/python/workflows/message-passing , https://community.temporal.io/t/update-with-start-is-now-in-ga-make-your-workflow-updates-even-cleaner/17897 , https://temporal.io/blog/announcing-a-new-operation-workflow-update

### 2.3 Lifecycle controls: cancel, terminate, reset, delete, pause

| Capability | What | API | OSS | Maturity | Pipeline value |
|---|---|---|---|---|---|
| Cancel | Graceful; workflow code gets CancelledError and can clean up | `RequestCancelWorkflowExecution` / `handle.cancel()` | Yes | GA | "Stop this backfill cleanly" |
| Terminate | Hard stop, no cleanup | `TerminateWorkflowExecution` / `handle.terminate()` | Yes | GA | Kill a runaway job |
| Reset | Rewind to a workflow-task event and re-run from there; keeps history up to that point | `ResetWorkflowExecution` (raw RPC) / CLI `workflow reset` | Yes | GA | **"Re-run from failed step"** after fixing code or data (the Temporal equivalent of Airflow "clear task and downstream") |
| Reset points | `--type FirstWorkflowTask / LastWorkflowTask / LastContinuedAsNew / BuildId`, or explicit `--event-id`; auto reset points per Build ID (`history.historyMaxAutoResetPoints`) | `ResetType` enum, `ResetPoints` in describe | Yes | GA | Pre-computed "rewind to here" buttons |
| Reapply control | Re-apply signals/updates after reset; exclude types: SIGNAL, UPDATE, NEXUS, CANCEL_REQUEST (`reset_reapply_exclude_types`) | Reset request | Yes | GA | Avoid double-processing on rerun |
| Post-reset operations | Atomically signal or update options (e.g., versioning override) on the new run | `post_reset_operations` / CLI `workflow reset with-workflow-update-options` | Yes | n/s (newer) | "Reset and pin to the fixed build" in one click |
| Reset with pending children | Allowed by `history.allowResetWithPendingChildren` (default **true** in v1.32) | — | Yes | Was pre-release at Replay 2025; now default-on | Reset parent pipeline that fans out child jobs |
| Delete | Async delete of execution (terminates first if running) | `DeleteWorkflowExecution` (raw) / CLI `workflow delete` | Yes | GA | Clean up test runs / PII runs |
| **Workflow Pause/Unpause** | Status becomes `PAUSED`; no new workflow/activity tasks dispatched, running activities paused; signals buffered; queries & updates **rejected**; timers keep firing and are processed after unpause | `PauseWorkflowExecution`, `UnpauseWorkflowExecution` / CLI `workflow pause/unpause` | Yes, needs `frontend.WorkflowPauseEnabled=true` (default false) | **Pre-release / experimental**, Server ≥ v1.30.0, CLI ≥ 1.6.0, UI ≥ 2.47.2 | "Freeze this pipeline while the warehouse is down" without losing state; filter `ExecutionStatus="Paused"` |
| Update execution options | Change versioning override (pinned / one_time / auto_upgrade) and **priority** of a running workflow | `UpdateWorkflowExecutionOptions` / CLI `workflow update-options` | Yes | n/s; priority field present in proto; CLI exposes versioning only | Bump priority of an urgent backfill; move a stuck run to a fixed build |
| Time skipping | Fast-forward a workflow's virtual time | `WorkflowExecutionOptions.time_skipping_config`, `PollWorkflowExecutionTimeSkipping` | Needs `frontend.WorkflowTimeSkippingEnabled` (default false) | **Experimental** | Skip a long sleep in test/dev runs (dev-only feature in our UI) |

Sources: https://docs.temporal.io/encyclopedia/workflow/workflow-pause , https://docs.temporal.io/cli/command-reference/workflow , proto `ResetWorkflowExecutionRequest`, `PostResetOperation`, `WorkflowExecutionOptions`; server v1.32.3 dynamic config.

### 2.4 Activity operations (step-level control)

| Capability | What | API | OSS | Maturity / version | Pipeline value |
|---|---|---|---|---|---|
| Pause activity | Stop retries of a step (completes if it succeeds; if it fails with retries left it pauses) | `PauseActivity` (by ID or type) → being replaced by `PauseActivityExecution` | Yes | **Public Preview**, Server ≥ 1.28 (workflow activities); CLI marks Experimental | "Stop hammering the rate-limited API" for one step |
| Unpause | Reschedule now (optional jitter, reset attempts, reset heartbeat) | `UnpauseActivity` / `UnpauseActivityExecution` | Yes | Public Preview, ≥1.28 | Resume after upstream fixed |
| Reset activity | Attempts back to 1, timeouts reset, optional keep_paused, clear heartbeat details, restore original options | `ResetActivity` / `ResetActivityExecution` | Yes | Public Preview, ≥1.28 | "Retry this step now from scratch" without resetting the whole workflow |
| Update activity options | Change timeouts, retry policy, task queue on a pending activity; restore originals | `UpdateActivityOptions` / `UpdateActivityExecutionOptions` | Yes | Public Preview | Raise a start_to_close timeout on a big partition, add retries, move step to a GPU queue |
| Complete / fail manually | Async completion by activity ID | `RespondActivityTaskCompletedById/FailedById` / CLI `activity complete/fail` | Yes | GA | "Mark step as done" (manual skip) — like Airflow "mark success" |
| Batch by query | Unpause/reset/update-options for all matching workflows' activities | `StartBatchOperation` (activity variants) / CLI `--query` | Yes | Experimental in CLI | Fix a whole fleet of stuck steps at once |
| Workflow rules | Namespace rule: when an activity matching a predicate (`ActivityType`, `ActivityAttempt`, `BackoffInterval`, `ActivityStatus`, `TaskQueue`) is about to start in workflows matching a visibility query → action (currently **ActivityPause**); optional expiry; one-off `TriggerWorkflowRule` | `Create/Describe/Delete/List/TriggerWorkflowRule` | Yes, needs `frontend.workflowRulesAPIsEnabled=true` (default false), max 10 rules/namespace | **Undocumented / unconfirmed maturity** (no docs page, no CLI command) | "Auto-pause any activity on attempt > 5" circuit breaker; treat as experimental |

Not in history: these operator actions do not create history events (docs), so the UI should keep its own audit log.

Sources: https://docs.temporal.io/activity-operations , https://docs.temporal.io/cli/command-reference/activity , proto `rules/v1/message.proto`, server dynamic config.

### 2.5 Batch operations

| Capability | What | API | OSS | Maturity | Pipeline value |
|---|---|---|---|---|---|
| Start batch | Target = visibility query **or** explicit execution list; ops: terminate, cancel, signal, delete, reset, update-workflow-options, unpause/reset/update-options activities, and for standalone activities/Nexus ops: cancel/terminate/delete | `StartBatchOperation` (raw) ; CLI `workflow terminate/cancel/signal/delete/reset/update-options --query` | Yes (`frontend.enableBatcher` default true) | GA for workflow ops; activity variants experimental; standalone-activity batches need `frontend.enableBatchOperationsForStandaloneActivities` | "Cancel all runs of asset X older than today", "reset all failed runs of job Y to last good build" |
| Rate limit | `max_operations_per_second` (capped by `worker.batcherRPS`) | request field | Yes | GA | Avoid overloading during mass reruns |
| Describe / list / stop | Progress (total/complete/failure counts, state) | `DescribeBatchOperation`, `ListBatchOperations`, `StopBatchOperation` / CLI `batch describe/list/terminate` | Yes | GA | Progress bar for bulk actions |
| Limits | Default **1 concurrent batch per namespace** (`frontend.MaxConcurrentBatchOperationPerNamespace`), `frontend.MaxExecutionCountBatchOperationPerNamespace` = 1000 (max executions for a batch given as an explicit list, per its description) | — | Yes | — | UI must queue bulk actions or tell the user one is already running |

Sources: proto `StartBatchOperationRequest`, `BatchOperationType`; server v1.32.3 dynamic config; https://github.com/temporalio/temporal/releases (v1.29: batch supports activity reset/update-options).

### 2.6 Schedules (the cron/automation layer)

| Capability | What | API (Py) | OSS | Maturity | Pipeline value |
|---|---|---|---|---|---|
| Create / describe / update / delete | Schedule = own identity, independent of runs | `CreateSchedule`, `DescribeSchedule`, `UpdateSchedule`, `DeleteSchedule` / `client.create_schedule`, `ScheduleHandle.describe/update/delete` | Yes | **GA** (Nov 2023) | Job schedules page |
| Spec | Intervals (with phase), calendar specs (structured or cron strings 5–7 fields), exclusions (SDK only), start/end time, **time zone** (default UTC), **jitter** | `ScheduleSpec` | Yes | GA | Business-calendar schedules ("02:00 Asia/Kolkata, weekdays") |
| Overlap policy | SKIP (default), BUFFER_ONE, BUFFER_ALL, CANCEL_OTHER, TERMINATE_OTHER, ALLOW_ALL | `SchedulePolicy.overlap` | Yes | GA | Equivalent of Airflow `max_active_runs` |
| Catchup window | Default 1 year, min 10 s | `SchedulePolicy.catchup_window` | Yes | GA | Equivalent of Airflow `catchup` |
| Pause on failure | Auto-pause schedule when a run fails/times out | `SchedulePolicy.pause_on_failure` | Yes | GA | Stop scheduling a broken job |
| Pause / unpause with notes | | `PatchSchedule` / `handle.pause(note)`, `unpause(note)`; CLI `schedule toggle` | Yes | GA | Maintenance windows, with who/why |
| Trigger now | Run immediately (works while paused); honors overlap policy override | `PatchSchedule.trigger_immediately` / `handle.trigger()` | Yes | GA | "Run now" button |
| **Backfill** | Run all actions for a past time range now (parallel with ALLOW_ALL, sequential with BUFFER_ALL) | `PatchSchedule.backfill_request` / `handle.backfill(ScheduleBackfill(...))` | Yes | GA | **Date-range backfill** for time-partitioned assets |
| Limited actions | Cap number of runs; auto-delete when exhausted | `ScheduleState.limited_actions/remaining_actions` | Yes | GA | One-off / "run 5 times" jobs |
| Matching times preview | List times the spec matches in a range | `ListScheduleMatchingTimes` / CLI `schedule list-matching-times` (experimental) | Yes | n/s | "Next 10 runs" preview while editing a cron |
| Info | Recent actions, running workflows, next action times, missed catchup count, overlap skipped count, buffer counts | `DescribeSchedule.info` | Yes | GA | Schedule health card |
| List / count | Eventually consistent, share visibility rate limit; schedule search attributes + memo; filter `TemporalSchedulePaused` | `ListSchedules`, `CountSchedules` / `client.list_schedules(query)` | Yes | GA | Schedules list with paused filter |
| Run linkage | Runs carry `TemporalScheduledById` and `TemporalScheduledStartTime`; workflow ID gets the action timestamp appended | — | Yes | GA | "Runs for this schedule" and "logical date" of a run |
| Last completion result / failure | Next run can read previous successful result | SDK | Yes | GA | Incremental loads (high-watermark passing) |

Note: in Python, use `ScheduleHandle.update(updater_fn)` for read-modify-write.

Sources: https://docs.temporal.io/schedule , proto `schedule/v1`, `ScheduleOverlapPolicy`; https://temporal.io/changelog/product-area/server

### 2.7 Task queues, workers, versioning

| Capability | What | API | OSS | Maturity | Pipeline value |
|---|---|---|---|---|---|
| Describe task queue | Pollers (identity, last access, rate, deployment), **stats**: `approximate_backlog_count`, `approximate_backlog_age`, `tasks_add_rate`, `tasks_dispatch_rate`, `rate_limiting_active`; stats **by priority key**; versioning info; config; effective rate limit | `DescribeTaskQueue` (set `report_stats`, `report_config`) for workflow and activity types | Yes | GA (enhanced mode/legacy fields deprecated) | **Queue health**: "backlog 3,400 tasks, oldest 18 min, 0 pollers" = workers down |
| Task queue config | Queue-wide RPS limit, per-fairness-key default RPS, fairness weight overrides (up to 1000 keys), queue concurrency limit (newer proto field; OSS support **unconfirmed**) | `UpdateTaskQueueConfig` / CLI `task-queue config get/set` | Yes (Server ≥ 1.29, CLI ≥ 1.5) | n/s | Throttle a queue hitting a source DB, without redeploying workers |
| List partitions | | `ListTaskQueuePartitions` | Yes | GA | Rarely needed (admin) |
| **Worker list / describe / count** | Per worker: instance key, identity, host (CPU/mem if provided), task queue, deployment version, SDK name/version, status (RUNNING/SHUTTING_DOWN/SHUTDOWN), start & heartbeat time, slot usage per type, poller info, sticky cache stats, plugins | `ListWorkers` (with query), `DescribeWorker`, `CountWorkers` / CLI `worker list/describe/count` (experimental) | Yes. Heartbeats: `frontend.WorkerHeartbeatsEnabled` default **true** in v1.32; ListWorkers always enabled in v1.32 (flag deprecated). Added in v1.29 (then default off) | Public Preview (docs); CLI says experimental. SDK: Python ≥ 1.20.0 | Workers page: "which laptops/pods are running which code, are they saturated" |
| Worker config push | Read/update a worker's config remotely (e.g. poller/slot settings) | `FetchWorkerConfig`, `UpdateWorkerConfig` | Unconfirmed which settings OSS honors | Unconfirmed (no docs found) | Possible future: tune concurrency from UI |
| **Worker Versioning (Worker Deployments)** | Deployment → versions (deployment name + build ID); Current version, Ramping version + %; per-workflow Pinned vs Auto-Upgrade; drainage status (Inactive/Active/Draining/Drained); version metadata; manager identity | `ListWorkerDeployments`, `DescribeWorkerDeployment`, `DescribeWorkerDeploymentVersion`, `SetWorkerDeploymentCurrentVersion`, `SetWorkerDeploymentRampingVersion`, `DeleteWorkerDeployment(Version)`, `UpdateWorkerDeploymentVersionMetadata`; CLI `worker deployment ...` | Yes (`system.enableDeploymentVersions` default true) | **GA (Mar 2026)**; core Deployment APIs GA in Server v1.31; Create*/compute-config APIs **experimental**; legacy Build-ID APIs deprecated, removed in v1.33 | Safe rollout of pipeline code: ramp 10% of new runs to the new build, watch, promote; see which runs are pinned to old code |
| Versioning overrides | Pin a run (or one-time) to a version; explicit overrides for child workflows (v1.32) | `UpdateWorkflowExecutionOptions`, start options | Yes | n/s | Move a failing run onto a hot-fix build then reset |
| Serverless workers / compute config | Server invokes workers on AWS Lambda (Public Preview), GCP Cloud Run / AWS AgentCore (Pre-release) | `Create/UpdateWorkerDeploymentVersionComputeConfig` | Server + Cloud | Pre-release / Public Preview | Probably out of scope for a laptop app |
| Poller autoscaling | Server hints SDK to scale pollers | dynamic config `frontend.pollerAutoscalingAutoEnroll` | Yes | n/s | No UI needed |

Sources: proto `DescribeTaskQueueResponse`, `TaskQueueStats`, `TaskQueueConfig`, `WorkerHeartbeat`; https://docs.temporal.io/cloud/worker-health ; https://docs.temporal.io/worker-versioning ; https://temporal.io/changelog/product-area/server ; v1.29/v1.31/v1.32 release notes (newreleases.io / GitHub).

### 2.8 Priority and fairness

| Capability | What | API | OSS | Maturity | Pipeline value |
|---|---|---|---|---|---|
| Priority key | Integer 1..5 (default 3, lower = sooner), set on workflow start, activity, child; inherited | `Priority(priority_key=...)` in `start_workflow` / activity options; change on running workflow via `UpdateWorkflowExecutionOptions.priority` | Yes (new matcher `matching.useNewMatcher` default true) | **GA (May 2026)**; Server v1.31 | "SLA jobs before backfills" on shared workers |
| Fairness key + weight | Per-tenant/per-team virtual queues with weights (0.001–1000); per-key RPS default; weight overrides in task queue config | `Priority(fairness_key, fairness_weight)`; `UpdateTaskQueueConfig` | Yes, needs `matching.enableFairness=true` (toggling loses backlog) | GA (May 2026); was pre-release in v1.29. Paid feature on Cloud | Stop one big backfill starving everyone else; fair share by source system/team |
| Stats by priority | Backlog per priority key | `DescribeTaskQueue.stats_by_priority_key` | Yes | GA | Show "P1 backlog vs P5 backlog" |

Sources: https://docs.temporal.io/develop/task-queue-priority-fairness , proto `common/v1 Priority`, https://temporal.io/changelog/product-area/server , v1.29/v1.31 release notes.

### 2.9 Search attributes and memo

| Capability | API | OSS | Maturity | Pipeline value |
|---|---|---|---|---|
| Add/remove/list custom search attributes (types: Text, Keyword, Int, Double, Bool, Datetime, KeywordList) | `OperatorService.AddSearchAttributes/RemoveSearchAttributes/ListSearchAttributes`; CLI `operator search-attribute create/list/remove` | Yes (SQL visibility has per-type slot limits; ES more flexible — exact numbers not confirmed) | GA | Index `asset_key`, `partition_key`, `pipeline_owner`, `run_kind=backfill` so the UI can filter/aggregate runs by asset and partition |
| Upsert from workflow | `workflow.upsert_search_attributes([...])` | Yes | GA | Mark progress state ("stage=load") visible to List Filter |
| Memo | Non-indexed metadata on start; `workflow.upsert_memo()` | Yes | GA | Store run params (date range, row counts) for display |

Sources: https://docs.temporal.io/develop/python/platform/observability , proto `IndexedValueType`, CLI commands.yaml.

### 2.10 User metadata (making runs readable)

| Capability | API | OSS | Maturity | Pipeline value |
|---|---|---|---|---|
| Static summary (≤200 B) / details (≤20 KB, Markdown) on start | `start_workflow(static_summary=, static_details=)`; `UserMetadata` in start request | Yes | n/s (CLI flags marked experimental) | One-line "Backfill orders 2026-01-01..2026-03-31" in run lists |
| Activity / timer summaries | `execute_activity(summary=)`, `workflow.sleep(summary=)` | Yes | n/s | Readable step names in the Gantt ("load partition 2026-03-04") |
| Current details (mutable) | `workflow.set_current_details()` / read via `__temporal_workflow_metadata` query or `temporal workflow metadata` | Yes | n/s | Live status line ("waiting for upstream file") |
| Principal attribution | Server-set, tamper-resistant "who did this" on history events | `system.enablePrincipalAttribution` (v1.31) | Pre-release | Audit "who terminated this run" |

Sources: https://docs.temporal.io/develop/python/platform/enriching-ui , https://temporal.io/changelog/product-area/server , v1.31 release notes.

### 2.11 Start options and policies

| Capability | API | OSS | Maturity | Pipeline value |
|---|---|---|---|---|
| Workflow ID reuse policy: ALLOW_DUPLICATE, ALLOW_DUPLICATE_FAILED_ONLY, REJECT_DUPLICATE, TERMINATE_IF_RUNNING | start option | Yes | GA | Deterministic IDs like `asset:orders:2026-03-04` give exactly-once materialization per partition |
| Conflict policy (running): FAIL, USE_EXISTING, TERMINATE_EXISTING | start option | Yes | GA | "Join existing run" vs "restart" semantics for re-triggers |
| Start delay | `start_delay` | Yes | GA | Delay a job without a schedule |
| Eager workflow start | `request_eager_execution` | Yes (default on, `system.enableEagerWorkflowStart`) | GA (public release v1.29) | Low-latency local jobs |
| Timeouts: execution, run, task; cron_schedule (legacy, prefer Schedules) | start option | Yes | GA | Hard caps on runaway pipelines |
| Activity retry policy (initial interval, backoff coefficient, max interval, max attempts, non-retryable error types), timeouts (schedule-to-close, schedule-to-start, start-to-close, heartbeat), heartbeat details | activity options | Yes | GA | Show per-step retry config + last heartbeat progress (e.g. rows processed) in UI |
| Failure details | `Failure` proto: message, stack trace, cause chain, application failure type, non_retryable, details payloads | in history / pending activity last_failure | Yes | GA | Readable error panel with cause chain |
| Completion callbacks and links | `completion_callbacks` (used by Nexus; HTTP callbacks need `component.callbacks.allowedAddresses`), `links` between executions; callback state shown in Describe | Yes | n/s (Nexus GA) | Could notify our app when a run completes; links power "related runs" |

Sources: proto enums `WorkflowIdReusePolicy`, `WorkflowIdConflictPolicy`, `StartWorkflowExecutionRequest`, `CallbackState`; v1.29 release notes; https://docs.temporal.io/production-deployment/self-hosted-guide/nexus

### 2.12 Standalone activities and standalone Nexus operations

| Capability | What | API | OSS | Maturity | Pipeline value |
|---|---|---|---|---|---|
| **Standalone Activities** | Durable, retryable single job started directly by a client (no workflow), with its own ID, ID reuse/conflict policies, list/count/describe/cancel/terminate/delete, start delay, search attributes | `StartActivityExecution`, `List/Count/Describe/Poll/RequestCancel/Terminate/DeleteActivityExecution`; Py `client.start_activity()`, `execute_activity()`, `list_activities()`, `count_activities()`, `get_activity_handle()` → `ActivityHandle.result/cancel/terminate/pause/unpause/update_options/restore_original_options/describe` | Yes, Server ≥ v1.32.0 (`activity.enableStandalone` default true); operator commands (pause/reset/update) need `history.enableStandaloneActivityOperatorCommands`; batch needs `frontend.enableBatchOperationsForStandaloneActivities`; CLI ≥ 1.9.1 | **GA in v1.32.0** (public preview in v1.31); operator commands & batch = Public Preview | Perfect fit for "internal local jobs": one-off maintenance tasks (vacuum table, refresh token, send report) with retries and visibility, no workflow boilerplate |
| Standalone Nexus operations | Start a Nexus operation from a client | `StartNexusOperationExecution` etc. | Needs `nexusoperation.enableStandalone` (default false) | **Pre-release** (v1.32) | Low value for now |

Sources: https://docs.temporal.io/standalone-activity , https://github.com/temporalio/temporal/releases/tag/v1.32.0 , Python SDK `temporalio/client/_client.py`, `_activity.py`.

### 2.13 Nexus

| Capability | API | OSS | Maturity | Pipeline value |
|---|---|---|---|---|
| Endpoints registry (endpoint → target namespace + task queue, allowlisted caller namespaces) | `OperatorService.Create/Get/Update/Delete/ListNexusEndpoints`; CLI `operator nexus endpoint ...` | Yes; on 1.30.X+ "enabled by default" (set `component.nexusoperations.useSystemCallbackURL=true`; frontend `httpPort` needed) | **GA** (Mar 2025) | Cross-team contracts, e.g. platform team exposes "refresh dataset X" that other namespaces call |
| Nexus ops visible on workflow | `pending_nexus_operations` in Describe; UI tab `nexus-links` | Yes | GA | Show cross-namespace dependencies |

Sources: https://docs.temporal.io/nexus , https://docs.temporal.io/production-deployment/self-hosted-guide/nexus , https://temporal.io/changelog/temporal-nexus-now-available

### 2.14 Namespaces, retention, archival, cluster

| Capability | API | OSS | Maturity | Pipeline value |
|---|---|---|---|---|
| List/describe/register/update namespace (retention, description, owner email, data map, history & visibility archival state/URI, custom search attribute aliases) | `ListNamespaces`, `DescribeNamespace`, `RegisterNamespace`, `UpdateNamespace`; CLI `operator namespace ...` | Yes | GA | Env switcher (dev/stage/prod namespaces), show retention ("runs older than 3d disappear") |
| Delete namespace | `OperatorService.DeleteNamespace` | Yes | GA | Admin only |
| Retention | Default 72h; min 1h local / 1d global | namespace config | Yes | GA | Explain why old runs vanish; suggest archival or our own DB run-log |
| Archival (history + visibility) | Providers filestore (APIs don't work), s3store, gstorage, custom (experimental in v1.31); URI fixed at namespace creation | namespace + server config; `ListArchivedWorkflowExecutions` | Yes | **Experimental**, off by default, not supported in Docker | Long-term run audit |
| Cluster info / system info | `GetClusterInfo`, `GetSystemInfo` (server version, capabilities) | Yes | GA | Connection/status page; feature detection |
| Health | gRPC health / CLI `operator cluster health` | Yes | GA | "Temporal is up" indicator |

Sources: https://docs.temporal.io/self-hosted-guide/archival , CLI commands.yaml, proto.

### 2.15 Observability: metrics, tracing, data conversion

| Capability | How | OSS | Maturity | Pipeline value |
|---|---|---|---|---|
| SDK metrics (Prometheus) | Python: `Runtime(telemetry=TelemetryConfig(metrics=PrometheusConfig(bind_address="0.0.0.0:9000"), global_tags=...))`. Key series: `temporal_workflow_failed`, `temporal_workflow_endtoend_latency`, `temporal_activity_execution_failed`, `temporal_activity_execution_latency`, `temporal_activity_schedule_to_start_latency`, `temporal_workflow_task_schedule_to_start_latency`, `temporal_worker_task_slots_available/used`, `temporal_num_pollers`, sticky cache metrics | Yes | GA | Worker saturation and step latency charts (app can scrape or link to Grafana) |
| Server metrics | Prometheus endpoint in server config. Useful: `schedule_missed_catchup_window`, `schedule_rate_limited`, `schedule_buffer_overruns`, `schedule_action_success`, `workflow_success/failed/timeout`, `service_error_with_type`, `service_latency`, `persistence_latency`, `poll_timeouts`, `no_poller_tasks` (= wrong queue name / no workers) | Yes | GA | Cluster health panel; alerts |
| Tracing | `temporalio.contrib.opentelemetry` `TracingInterceptor` (older) or `OpenTelemetryPlugin` (recommended for real workflow-span durations) | Yes | GA | Link run → trace in Jaeger/Tempo |
| Interceptors / plugins | Client & worker interceptors; SDK plugin system (`temporalio.plugin`) | Yes | GA | Inject lineage/audit hooks (e.g. emit OpenLineage events) |
| Codec server | HTTP server with `POST /decode`, `/encode` (and `/download` for External Storage); headers `Content-Type: application/json`, `X-Namespace`, optional `Authorization`; body `{"payloads":[{metadata, data}]}` base64; needs CORS for UI origin | Yes (you host it) | GA | If payloads are encrypted, our app must call the same codec (or use the same Python `DataConverter`/`PayloadCodec` in-process) to show inputs/results |
| External Storage (claim check) | SDK offloads payloads ≥256 KiB (default) to S3/GCS/Redis/custom driver; history keeps a reference token | SDK-side, works with OSS | **Public Preview** (May 2026) | Data pipelines often pass big blobs; UI must resolve references via codec `/download` or SDK |
| Payload size limit | 2 MB default per payload (configurable self-hosted) | — | — | Warn users not to pass dataframes through Temporal |

Sources: https://docs.temporal.io/references/sdk-metrics , https://docs.temporal.io/references/cluster-metrics , https://docs.temporal.io/develop/python/platform/observability , https://docs.temporal.io/production-deployment/data-encryption , https://docs.temporal.io/external-storage

### 2.16 Connectivity and auth for a local app

| Item | Detail | OSS | Notes |
|---|---|---|---|
| gRPC (primary) | `Client.connect("host:7233", namespace=..., tls=TLSConfig(...), api_key=... or rpc_metadata={"authorization": "Bearer <jwt>"})` | Yes | Raw services: `client.workflow_service`, `client.operator_service` |
| **Frontend HTTP/JSON API** | Enabled by setting `services.frontend.rpc.httpPort` (0 = disabled; docs use 7243; `temporal server start-dev --http-port`, random by default). Paths mirror the proto `google.api.http` annotations, e.g. `GET /api/v1/namespaces/{ns}/workflows?query=...`, `GET /api/v1/namespaces/{ns}/workflows/{wid}`, `POST /api/v1/namespaces/{ns}/workflows/{wid}/signal/{name}`, `.../reset`, `.../terminate`, `.../pause`, `GET /api/v1/namespaces/{ns}/task-queues/{tq}`, `/schedules/{id}`, `/batch-operations/{jobId}`, `/workers`, `/worker-deployments/...`. Query flags `?pretty` and `?noPayloadShorthand` (JSON payload shorthand by default). Forwards `Authorization` (+ configurable extra headers) to gRPC auth | Yes | Not every RPC has an HTTP binding (e.g. `DeleteWorkflowExecution`, `ExecuteMultiOperation`/update-with-start, `GetSearchAttributes`, `ResetStickyTaskQueue` have none). For a Python FastAPI app, prefer the Python SDK/gRPC; HTTP API is handy for curl/debug |
| mTLS | `frontend` TLS section, `requireClientAuth`, `clientCAFiles`; client passes cert/key | Yes | — |
| Authorization | Pluggable `ClaimMapper` + `Authorizer` (default JWT claim mapper with JWKS; permissions `<namespace>:<read|write|worker|admin>`, `temporal-system:*` for cluster APIs). **No authorizer configured = noopAuthorizer allows everything** | Yes | A local app should send the user's JWT so server-side RBAC still applies |
| API keys | Managed API keys are a **Temporal Cloud** feature (GA 2025). On OSS, `api_key` just becomes a bearer token that your own ClaimMapper must validate | Cloud (managed) | — |
| Environment configuration | TOML profiles (`temporal.toml`) shared by CLI and SDKs; Python `temporalio.envconfig.ClientConfig.load_client_connect_config()` | Yes | **GA (Feb 2026)**. Lets our app reuse the engineer's existing CLI profiles (dev/stage/prod) |
| Web UI auth | OIDC-style via `TEMPORAL_AUTH_ENABLED` etc. | Yes | Only matters for deep links |
| Temporal Proxy | — | Cloud + Server | Public Preview (Oct 2026); details not researched |

Sources: https://docs.temporal.io/self-hosted-guide/security , https://docs.temporal.io/production-deployment/self-hosted-guide/nexus (httpPort 7243), server `common/config/config.go` and `service/frontend/http_api_server.go` (v1.32.3), proto http annotations, https://temporal.io/changelog/product-area/server

---

## 3. Temporal Web UI deep links (for the "Open in Temporal UI" button)

Verified from temporalio/ui `src/routes` and `src/lib/utilities/route-for.ts` (main, Dec 2026). Base = UI URL (e.g. `http://localhost:8080` for docker-compose UI, `http://localhost:8233` for `start-dev`), plus any configured path prefix. URL-encode IDs.

| Target | Path |
|---|---|
| Namespace list | `/namespaces` |
| Workflow list (filtered) | `/namespaces/{ns}/workflows?query={url-encoded List Filter}` |
| Workflow run | `/namespaces/{ns}/workflows/{workflowId}/{runId}` (tabs: `/history`, `/timeline`, `/pending-activities`, `/call-stack`, `/query`, `/relationships`, `/workers`, `/metadata`, `/user-metadata`, `/memo`, `/search-attributes`, `/nexus-links`; single event: `/history/events/{eventId}`) |
| Continue-as-new chain | `/namespaces/{ns}/workflows/{workflowId}/chains/{firstRunId}` |
| Start workflow (prefilled) | `/namespaces/{ns}/workflows/start-workflow?workflowId=&taskQueue=&workflowType=&runId=` |
| Schedules list / one / edit / create | `/namespaces/{ns}/schedules`, `/namespaces/{ns}/schedules/{scheduleId}`, `.../{scheduleId}/edit`, `/namespaces/{ns}/schedules/create` |
| Task queue | `/namespaces/{ns}/task-queues/{queueName}` |
| Workers / one worker | `/namespaces/{ns}/workers`, `/namespaces/{ns}/workers/{workerInstanceKey}` |
| Worker deployments | `/namespaces/{ns}/workers/deployments`, `/namespaces/{ns}/workers/deployments/{deployment}` |
| Batch operations | `/namespaces/{ns}/batch-operations`, `/namespaces/{ns}/batch-operations/{jobId}` |
| Standalone activities | `/namespaces/{ns}/activities?query=...`, `/namespaces/{ns}/activities/{activityId}/{runId}/details` |
| Archival | `/namespaces/{ns}/archival`, `/namespaces/{ns}/archival/{workflowId}/{runId}/history` |
| Nexus endpoints | `/nexus`, `/nexus/{endpointId}` |
| Import history JSON | `/import/events` |

Note: older docs don't publish these as a stable contract; they're current UI routes and could change between UI versions. Saved views can be shared as URLs.

---

## 4. Temporal CLI surface a UI can mirror (CLI v1.10.x)

- `workflow`: start, execute, list, count, describe, show (history), stack, trace (live tree), query, signal, signal-with-start, update start/execute/result/describe, start/execute-update-with-start (exp), cancel, terminate, delete, reset (+ `with-workflow-update-options`), update-options, pause/unpause (exp), metadata, result, fix-history-json. Batch via `--query` on cancel/terminate/signal/delete/reset/update-options.
- `activity`: complete, fail, pause/unpause/reset/update-options (exp), and standalone start/execute/list/count/describe/result/cancel/terminate/delete.
- `schedule`: create, describe, list, update, delete, toggle (pause), trigger, backfill, list-matching-times (exp).
- `batch`: list, describe, terminate.
- `task-queue`: describe, config get/set, list-partition, legacy build-ID/versioning-rules commands (deprecated).
- `worker`: list/count/describe (exp), `worker deployment` create/describe/list/delete, describe-version/delete-version, set-current-version, set-ramping-version, update-version-metadata, compute-config (exp), manager-identity set/unset.
- `operator`: namespace create/describe/list/update/delete; search-attribute create/list/remove; nexus endpoint create/get/list/update/delete; cluster describe/health/list/system/upsert/remove.
- `nexus operation`: start/execute/describe/cancel/terminate/delete/list/count/result (all exp).
- `env`, `config` (profiles), `server start-dev`.

Source: https://github.com/temporalio/cli/blob/main/internal/temporalcli/commands.yaml , https://docs.temporal.io/cli/command-reference/workflow , https://docs.temporal.io/cli/command-reference/activity

---

## 5. Dynamic-config switches to document for self-hosted users (v1.32.3 defaults)

| Feature | Key | Default |
|---|---|---|
| Workflow pause | `frontend.WorkflowPauseEnabled` | false |
| Workflow rules | `frontend.workflowRulesAPIsEnabled` (`frontend.maxWorkflowRulesPerNamespace`=10) | false |
| Time skipping | `frontend.WorkflowTimeSkippingEnabled` | false |
| Worker heartbeats | `frontend.WorkerHeartbeatsEnabled` | true (ListWorkers always on) |
| Priority matcher | `matching.useNewMatcher` | true |
| Fairness | `matching.enableFairness` | false |
| Batcher | `frontend.enableBatcher`; `frontend.MaxConcurrentBatchOperationPerNamespace` | true; 1 |
| Update API | `frontend.enableUpdateWorkflowExecution` | true |
| Standalone activities | `activity.enableStandalone` | true |
| Standalone activity operator cmds | `history.enableStandaloneActivityOperatorCommands` | false |
| Standalone activity batch | `frontend.enableBatchOperationsForStandaloneActivities` | false |
| Standalone activity callbacks | `activity.enableCallbacks` | false |
| Standalone Nexus ops | `nexusoperation.enableStandalone` | false |
| Worker Deployments (v3) | `system.enableDeploymentVersions` | true |
| Eager workflow start / activity eager | `system.enableEagerWorkflowStart` / `system.enableActivityEagerExecution` | true / true |
| Reset with pending children | `history.allowResetWithPendingChildren` | true |
| Principal attribution | `system.enablePrincipalAttribution` (per v1.31 notes) | false (unconfirmed default) |
| HTTP API | static config `services.frontend.rpc.httpPort` | 0 = off |

Source: temporalio/temporal v1.32.3 `common/dynamicconfig/constants.go`, `chasm/lib/activity/config.go`, `chasm/lib/nexusoperation/config.go`, `common/config/config.go`.

---

## 6. Things I could not confirm
- Exact OSS server version that introduced Workflow Rules APIs, and their maturity (no docs page; flag exists, default off).
- Whether `FetchWorkerConfig/UpdateWorkerConfig` and the task-queue `queue_concurrency_limit` are honored by OSS v1.32.
- Whether `SoftDeleteNamespace/RestoreNamespace` are implemented in OSS.
- Numeric custom-search-attribute limits per SQL visibility store.
- Exact OSS server version that made Nexus GA (docs say GA Mar 2025; self-hosted guide distinguishes pre-1.30 and 1.30+ configuration).
- Release date of Python SDK 1.38.0 (version confirmed, date not).
