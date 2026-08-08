# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development (starts both backend :3001 and frontend :5173)
npm run dev

# Individual services
npm run dev:backend    # tsx watch, hot reload
npm run dev:frontend   # Vite dev server

# Tests (backend only — no frontend tests exist)
npm test                             # all backend tests
cd backend && npx vitest run tests/sessions/bridge.test.ts  # single test file

# Build + production
npm run build          # tsc (backend) + vite build (frontend)
npm start              # single process, backend serves built frontend on :3001
```

## Architecture

Monorepo: `backend/` (Express + TypeScript, Node ESM) + `frontend/` (React + Vite). No shared packages — types are duplicated where needed.

**Core data flow:**
1. Browser sends `{ type: "prompt", text }` over WebSocket
2. Backend `Bridge` spawns `claude --output-format stream-json --verbose --print "<text>" [--resume <claudeSessionId>]`
3. Bridge parses the NDJSON stdout stream line-by-line, relays typed events to the WebSocket client
4. On subprocess exit, Bridge persists the full conversation to `~/.claude-web/history/<id>.json`

**Subprocess model:** Each prompt spawns a new short-lived `claude` process (not long-running). Conversation context is maintained by capturing `session_id` from Claude's `result` event and passing `--resume` on the next prompt.

**Key files:**
- `backend/src/sessions/bridge.ts` — subprocess spawn, NDJSON parsing, WS relay, history persist
- `backend/src/sessions/manager.ts` — in-memory session Map, create/list/kill
- `backend/src/sessions/types.ts` — Session, Message, TokenUsage types
- `frontend/src/hooks/useSession.ts` — WebSocket connection + auto-reconnect, parses WS events
- `frontend/src/components/TerminalOutput.tsx` — renders output with collapsible tool blocks

**WebSocket protocol:**
- Inbound: `{ type: "prompt", text: string }`
- Outbound: `output | tool_call | tool_result | usage | status | done | error`

**History:** Completed sessions written to `~/.claude-web/history/*.json`. HistoryStore reads via `fs.readdir` sorted by mtime.

## Configuration

Environment variables (all optional):
- `CLAUDE_WEB_PORT` — default `3001`
- `CLAUDE_WEB_HOST` — default `127.0.0.1` (loopback only). Set to `0.0.0.0` to
  expose the backend on the LAN — note this server is unauthenticated and spawns
  `claude` subprocesses, and binding all interfaces triggers the macOS firewall prompt.
- `CLAUDE_WEB_HISTORY_DIR` — default `~/.claude-web/history`
- `CLAUDE_PATH` — auto-detected via `which claude`

## Dev Ports

| Context | Port | Note |
|---------|------|------|
| Backend | 3001 | HTTP + WebSocket |
| Frontend (dev) | 5173 | Vite, proxies `/api` and `/ws` to :3001 |
| Production | 3001 | Backend serves built frontend statically |

## Testing Notes

Backend tests use Vitest with `environment: 'node'`. Tests mock `child_process` and `config` — see `tests/sessions/bridge.test.ts` for the mock pattern. Run via `npm test` from the root or `cd backend && npm test`.

## When Uncertain

If anything about the task, codebase, or intended behavior is unclear, ask as many questions as needed before proceeding. Do not assume.

## Skills

| Task | Skill |
|------|-------|
| Docker Compose multi-container orchestration | `docker-compose-orchestration` |
| Docker best practices, image optimization, security | `containerization-best-practices` |
| Native containers on Apple silicon (instead of Docker) | `apple-container` |
| Building dashboards, KPI panels, analytics UIs | `creating-dashboards` |
| Interface design (admin panels, app UIs) | `interface-design` |
| Python data visualization (charts, plots) | `data-visualization` |
| LLM apps, RAG systems, AI agents (production) | `ai-engineer` |
| Audit or remove AI writing patterns from content | `ai-writing-audit` |
| Budget tracking library for agents | `agent-money-tracker` |
| Analyze spending patterns, 50/30/20 budgeting | `budget-optimizer` |
| Personal finance analysis and recommendations | `finance-manager` |
| Kubernetes/Grafana/ArgoCD web UI automation | `k8s-browser` |
| Debug container/agent issues in this project | `debug` |
| Live travel research — flights, hotels, current events | `travel-companion` |
| Full structured trip planning with itineraries and budgets | `travel-planner` |
