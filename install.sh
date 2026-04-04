#!/bin/bash
set -e

# claude-web installer for macOS
# Usage: curl -fsSL https://raw.githubusercontent.com/chadalanlester/claude-web/main/install.sh | bash

REPO="https://github.com/chadalanlester/claude-web"
INSTALL_DIR="$HOME/claude-web"
LABEL="com.chadlester.claude-web"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
LOG_DIR="$HOME/Library/Logs/claude-web"
PORT=3001

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BOLD='\033[1m'; NC='\033[0m'

info()    { echo -e "${BOLD}→ $*${NC}"; }
success() { echo -e "${GREEN}✓ $*${NC}"; }
warn()    { echo -e "${YELLOW}⚠ $*${NC}"; }
die()     { echo -e "${RED}✗ $*${NC}"; exit 1; }

echo ""
echo -e "${BOLD}claude-web installer${NC}"
echo "────────────────────────────────"

# ── Prerequisites ──────────────────────────────────────────────────────────────

info "Checking prerequisites…"

# Node.js 18+
if ! command -v node &>/dev/null; then
  die "Node.js not found. Install it from https://nodejs.org (v18+) or via Homebrew: brew install node"
fi
NODE_VER=$(node -e "process.stdout.write(process.versions.node)")
NODE_MAJOR=$(echo "$NODE_VER" | cut -d. -f1)
if [ "$NODE_MAJOR" -lt 18 ]; then
  die "Node.js v18+ required (found v$NODE_VER). Update via Homebrew: brew upgrade node"
fi
success "Node.js v$NODE_VER"

# npm
if ! command -v npm &>/dev/null; then
  die "npm not found. It should come with Node.js."
fi
success "npm $(npm --version)"

# git
if ! command -v git &>/dev/null; then
  die "git not found. Install Xcode Command Line Tools: xcode-select --install"
fi
success "git $(git --version | awk '{print $3}')"

# claude CLI
if ! command -v claude &>/dev/null; then
  warn "claude CLI not found — the app won't work without it."
  warn "Install Claude Code: https://claude.ai/code"
  warn "Continuing anyway — you can install it later."
else
  success "claude CLI found at $(which claude)"
fi

echo ""

# ── Install ─────────────────────────────────────────────────────────────────────

# Unload existing agent if present
if launchctl list 2>/dev/null | grep -q "$LABEL"; then
  info "Stopping existing claude-web service…"
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
fi

# Clone or update
if [ -d "$INSTALL_DIR/.git" ]; then
  info "Updating existing install at $INSTALL_DIR…"
  git -C "$INSTALL_DIR" pull --ff-only
else
  if [ -d "$INSTALL_DIR" ]; then
    die "$INSTALL_DIR exists but is not a git repo. Remove it first: rm -rf $INSTALL_DIR"
  fi
  info "Cloning into $INSTALL_DIR…"
  git clone "$REPO" "$INSTALL_DIR"
fi
success "Source at $INSTALL_DIR"

# Install dependencies
info "Installing dependencies…"
npm install --prefix "$INSTALL_DIR" --silent
npm install --prefix "$INSTALL_DIR/backend" --silent
npm install --prefix "$INSTALL_DIR/frontend" --silent
success "Dependencies installed"

# Build
info "Building…"
npm run build --prefix "$INSTALL_DIR/frontend" --silent
npm run build --prefix "$INSTALL_DIR/backend" --silent
success "Build complete"

# ── LaunchAgent ─────────────────────────────────────────────────────────────────

info "Installing LaunchAgent…"
mkdir -p "$LOG_DIR"

NPM_PATH=$(which npm)

cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>$LABEL</string>

  <key>ProgramArguments</key>
  <array>
    <string>$NPM_PATH</string>
    <string>run</string>
    <string>start</string>
  </array>

  <key>WorkingDirectory</key>
  <string>$INSTALL_DIR</string>

  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>$(dirname "$NPM_PATH"):/usr/local/bin:/usr/bin:/bin</string>
  </dict>

  <key>StandardOutPath</key>
  <string>$LOG_DIR/stdout.log</string>

  <key>StandardErrorPath</key>
  <string>$LOG_DIR/stderr.log</string>

  <key>RunAtLoad</key>
  <true/>

  <key>KeepAlive</key>
  <false/>
</dict>
</plist>
EOF

launchctl bootstrap "gui/$(id -u)" "$PLIST"
success "LaunchAgent installed and started"

# ── claude-web command ──────────────────────────────────────────────────────────

info "Installing claude-web command…"

# Find a writable bin dir in PATH
BIN_DIR=""
for dir in "$HOME/.local/bin" "/opt/homebrew/bin" "/usr/local/bin"; do
  if [ -d "$dir" ] && [ -w "$dir" ]; then
    BIN_DIR="$dir"
    break
  fi
done

if [ -z "$BIN_DIR" ]; then
  mkdir -p "$HOME/.local/bin"
  BIN_DIR="$HOME/.local/bin"
  warn "Added $HOME/.local/bin — add it to your PATH: export PATH=\"\$HOME/.local/bin:\$PATH\""
fi

cat > "$BIN_DIR/claude-web" <<'SCRIPT'
#!/bin/bash
LABEL="com.chadlester.claude-web"
URL="http://localhost:3001"

if launchctl list 2>/dev/null | grep -q "$LABEL"; then
  PID=$(launchctl list | awk -v l="$LABEL" '$3==l{print $1}')
  if [ "$PID" != "-" ] && [ -n "$PID" ]; then
    echo "claude-web is running — opening browser"
    open "$URL"
    exit 0
  fi
fi

echo "Starting claude-web…"
launchctl start "$LABEL" 2>/dev/null || launchctl bootstrap "gui/$(id -u)" "$HOME/Library/LaunchAgents/$LABEL.plist"

echo -n "Waiting"
for i in $(seq 1 20); do
  if curl -s -o /dev/null -w "%{http_code}" "$URL" 2>/dev/null | grep -q "200\|304"; then
    echo " ready"
    open "$URL"
    exit 0
  fi
  echo -n "."
  sleep 1
done
echo ""
open "$URL"
SCRIPT

chmod +x "$BIN_DIR/claude-web"
success "claude-web command installed at $BIN_DIR/claude-web"

# ── Done ────────────────────────────────────────────────────────────────────────

echo ""
echo -e "${GREEN}${BOLD}Installation complete!${NC}"
echo ""
echo "  App URL:  http://localhost:$PORT"
echo "  Logs:     $LOG_DIR/"
echo "  To open:  claude-web"
echo ""
echo "  Start:    launchctl start $LABEL"
echo "  Stop:     launchctl stop $LABEL"
echo "  Update:   cd $INSTALL_DIR && git pull && npm run build && launchctl stop $LABEL && launchctl start $LABEL"
echo ""

# Open the browser
sleep 2
open "http://localhost:$PORT" 2>/dev/null || true
