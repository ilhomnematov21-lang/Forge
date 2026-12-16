# Forge load result

Started: 2026-12-16T03:52:29.408Z

Scenario: 80% GET /exercises, 15% GET /health, 5% intentional GET /not-found (404 expected).

| Metric | Value |
|---|---:|
| Configured rate | 20 requests/s |
| Duration | 30 s |
| Completed / scheduled | 600 / 600 |
| Achieved rate | 20.03 requests/s |
| Unexpected responses | 0 |
| Dropped requests | 0 |
| Expected 404 | 30 |
| p50 / p95 / p99 | 1.44 / 3.01 / 8.44 ms |
| Result | PASS |

Acceptance: zero unexpected responses and dropped requests, p95 < 1000 ms. This is a basic local demonstration, not production capacity certification.
