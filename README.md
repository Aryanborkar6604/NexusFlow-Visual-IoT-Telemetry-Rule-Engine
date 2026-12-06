# NexusFlow

Visual IoT telemetry rules with a React Flow editor and a Node.js/MongoDB API.

## Run locally

Requires Node.js 20.19+ (or 22.12+) and MongoDB 5.0+.

1. Install backend packages: `npm install`.
2. Copy `.env.example` to `.env` and set `JWT_SECRET` to a random value of at least 32 characters.
3. Start MongoDB.
4. Start the API with `npm run dev`.
5. In another terminal, run `npm install --prefix frontend`, then `npm run dev:frontend`.
6. Open the Vite URL and choose **Connect API** to create an account or sign in.

The API defaults to `http://localhost:4000`. The frontend can override its initial API URL with `VITE_API_URL`.

Run backend checks with `npm test`; build the frontend with `npm run build:frontend`.

## Simulate a device

Create a device key in **Device keys** in the app and use its assigned sensor ID. In PowerShell, set the key and sensor ID, then start the simulator:

```powershell
$env:NEXUS_DEVICE_KEY = "paste-the-device-key"
$env:NEXUS_SENSOR_ID = "turbine-01"
npm run device:simulate
```

The simulator posts one sample every two seconds through device-key authentication. Optional settings are `NEXUS_API_URL` (defaults to `http://localhost:4000`), `NEXUS_MEASUREMENT` (defaults to `temperature`), `NEXUS_INTERVAL_MS` (250–3600000), and `NEXUS_START_VALUE` (defaults to `72.4`). Press Ctrl+C to stop it. The device key is not printed by the simulator.

## API surface

- `GET /health` is a public health check.
- `POST /api/auth/register` and `/api/auth/login` issue a 12-hour bearer token.
- `GET /api/rules`, `POST /api/rules`, `PUT /api/rules/:id`, and `DELETE /api/rules/:id` manage account-scoped rule graphs.
- `GET /api/device-keys`, `POST /api/device-keys`, and `DELETE /api/device-keys/:id` manage sensor-scoped hardware credentials. The generated key is shown once; NexusFlow stores its SHA-256 hash. Send readings with `POST /api/telemetry` and the `x-device-key` header.
- `POST /api/telemetry` ingests one point or a batch. `GET /api/telemetry/latest?sensorId=...` reads recent points.
- `GET /api/alerts` lists rule action records. `PATCH /api/alerts/:id` acknowledges an open alert or resolves an open/acknowledged alert. Alert actions are logged as mocked deliveries; they do not send real SMS or webhooks.
- `ws://localhost:4000/ws?token=...` streams authenticated telemetry and alerts. Send `{ "type": "subscribe", "sensorId": "turbine-01" }` to filter telemetry by sensor.

Telemetry is stored in a MongoDB time-series collection with 90-day retention. Rule graphs support `sensor`, `movingAverage`, `mathOperation`, `condition`, and `alert` nodes. Each graph must have one sensor source, at least one alert, one incoming edge per non-source node, and no cycles.

The editor supports multiple saved rules and includes a live monitor for recent readings and recorded rule actions. The monitor can acknowledge or resolve alerts and shows status changes live to connected users. Select a sensor node and use **Send live sample** to exercise the ingestion and WebSocket path. HTTP telemetry batches are stored with MongoDB `insertMany` and then published to a shared RxJS event stream. Each enabled rule is compiled into a stream when the server starts or when the rule is created or updated; disabling or deleting a rule disposes its subscriptions. Moving-average nodes seed their in-memory windows from up to `window - 1` recent stored readings at startup or rule save, then update the window as new telemetry arrives. Each alert node can set a cooldown from 0 to 86,400 seconds to limit repeated actions; 0 (the default) records every matching reading. This removes per-reading database lookups, while keeping each active rule's window and cooldown state in process memory. Alert actions are persisted as mocked deliveries. Hardware API keys and real SMS/webhook providers remain follow-up work.
The editor supports multiple saved rules and includes a live monitor for recent readings and recorded rule actions. The monitor can acknowledge or resolve alerts and export up to 500 recent readings for the selected sensor as CSV. Status changes are sent live to connected users. Use **Device keys** in the sidebar to create, review, and revoke sensor-scoped hardware keys; save each new key on its device because it is only shown once. The key dialog can send a sample reading through the device-key authentication path. Select a sensor node and use **Send live sample** to exercise the user-authenticated ingestion and WebSocket path. HTTP telemetry batches are stored with MongoDB `insertMany` and then published to a shared RxJS event stream. Each enabled rule is compiled into a stream when the server starts or when the rule is created or updated; disabling or deleting a rule disposes its subscriptions. Moving-average nodes seed their in-memory windows from up to `window - 1` recent stored readings at startup or rule save, then update the window as new telemetry arrives. Each alert node can set a cooldown from 0 to 86,400 seconds to limit repeated actions; 0 (the default) records every matching reading. This removes per-reading database lookups, while keeping each active rule's window and cooldown state in process memory. Alert actions are persisted as mocked deliveries. Real SMS/webhook providers remain follow-up work.
