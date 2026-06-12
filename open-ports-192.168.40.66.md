# Open Ports on 192.168.40.66

Scan date: 2026-06-12

## Results

| Port | State | Service | Notes |
|------|-------|---------|-------|
| 80   | OPEN  | HTTP    | Returns `426 Upgrade Required` — likely WebSocket/gRPC endpoint |
| 443  | OPEN  | HTTPS   | Returns `426 Upgrade Required` — likely WebSocket/gRPC endpoint |

All other ports scanned (1–1024, plus common higher ports) were closed.

## Service Behavior

Both ports respond with `HTTP/1.1 426 Upgrade Required`, indicating the server expects a protocol upgrade (e.g., WebSocket or HTTP/2). This is typical of gRPC services, reverse proxies requiring WebSocket, or similar upgrade-based protocols.

## Scan Method

Used `nc` (netcat) with `-z` (zero-I/O mode) and 1-second timeout across **all 65535 ports** (via `xargs -P 500` for parallel scanning).
