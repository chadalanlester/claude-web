# claude-web

A web frontend for [Claude Code](https://claude.ai/code) — terminal-style chat, session manager, and history browser.

## Requirements

- macOS
- Node.js 18+
- [Claude Code CLI](https://claude.ai/code) (`claude` in your PATH)

## Install (Mac)

```bash
curl -fsSL https://raw.githubusercontent.com/chadalanlester/claude-web/main/install.sh | bash
```

This will:
- Clone the repo to `~/claude-web`
- Build the app
- Register a LaunchAgent so it starts at login
- Install the `claude-web` command

After install, open the app any time with:

```bash
claude-web
```

Or go directly to **http://localhost:3001**

## Manual start/stop

```bash
launchctl start com.chadlester.claude-web
launchctl stop  com.chadlester.claude-web
```

## Logs

```bash
tail -f ~/Library/Logs/claude-web/stdout.log
tail -f ~/Library/Logs/claude-web/stderr.log
```

## Update

```bash
cd ~/claude-web && git pull && npm run build && launchctl stop com.chadlester.claude-web && launchctl start com.chadlester.claude-web
```

## Dev mode

```bash
git clone https://github.com/chadalanlester/claude-web
cd claude-web
npm install && npm install --prefix backend && npm install --prefix frontend
npm run dev     # backend :3001 + frontend :5173
```
