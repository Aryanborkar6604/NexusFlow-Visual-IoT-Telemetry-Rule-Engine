# NexusFlow Week 2 Project Writeup

## Visual IoT Telemetry and Rule Engine

**Week 2 focus:** Compile visual rule graphs into live RxJS streams and connect the graph node library to the execution model.

## Project overview

NexusFlow is a visual IoT telemetry application. A user builds a rule by connecting a sensor source to data-processing, logic, and alert nodes. Week 2 focused on making saved graphs executable as reactive backend pipelines. The supplied project brief defines this phase around a Node.js RxJS logic compiler and a frontend library of custom graph nodes.

This write-up covers NexusFlow only.

## Week 2 objectives

- Convert a saved React Flow graph into an executable RxJS data stream.
- Support node types that read, transform, branch on, and act on telemetry.
- Keep validation and saved-rule lifecycle management on the backend so active rules can run consistently after startup or an update.

## Implementation completed

### Graph validation and stream compilation

The backend validates each graph before compiling it. Validation checks supported node types, unique node identifiers, valid edges, one sensor source, connected nodes, terminal alert actions, and cycles. It also checks settings such as measurement fields, math operations, thresholds, and moving-average windows.

The compiler converts the validated graph into RxJS subscriptions. Sensor nodes select telemetry for the rule owner and sensor. Moving-average nodes maintain a rolling window in memory and seed it with recent stored readings when a rule is loaded. Math nodes transform values, condition nodes route events through true or false branches, and alert nodes record actions when an event reaches them.

### Telemetry and rule lifecycle

Telemetry ingestion stores individual readings or batches in MongoDB, then publishes accepted points to a shared event stream. Enabled rules subscribe to the stream once, removing per-reading database rule lookups and moving-average history queries. The server compiles enabled saved rules at startup and after create or update operations. Disabling or deleting a rule closes its subscriptions.

### Frontend node library

The React Flow editor represents the rule with custom nodes for sensor data sources, moving averages, math operations, conditions, and alert actions. The editor serializes the nodes and connections into JSON for the API, giving the backend compiler a consistent graph structure to validate and execute.

## Milestone summary

| Area | Week 2 result | Status |
| --- | --- | --- |
| Logic compiler | Validated React Flow JSON compiles into RxJS streams for supported rule nodes. | Implemented |
| Node execution | Sensor, moving-average, math, condition, and alert nodes process and route telemetry. | Implemented |
| Saved-rule lifecycle | Enabled rules compile at startup and after save; disabled or deleted pipelines are disposed. | Implemented |
| Load benchmark | The brief calls for a 5,000 writes/sec ingestion audit; no benchmark has been recorded. | Pending |

## Verification and current limitations

At report preparation, the current automated suite passes **7 of 7 tests**, and the frontend production build completes successfully. The suite includes rule-graph and stream behavior checks as well as checks for other current project utilities.

A live MongoDB service is not available in the development environment, so the API has not been exercised end to end against a running database. The planned 5,000 writes/sec throughput target and storage-footprint audit have not been measured. These results should be recorded only after the database is running and the benchmark has been executed.

## Next steps

- Start MongoDB and verify account, rule, telemetry, and alert operations against the live database.
- Send telemetry through user authentication and sensor-scoped device keys, then confirm the compiled rule emits the expected alert.
- Benchmark ingestion at the project brief target of 5,000 writes/sec and record throughput, memory use, and storage behavior.
- Complete the mid-project review for graph serialization and time-series ingestion before expanding live dashboard behavior.

## Project reference

Infotact Solutions Project Document, Project 1: NexusFlow Visual IoT Telemetry and Rule Engine, Week-wise Development Plan, Week 2.
