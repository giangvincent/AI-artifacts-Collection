#!/bin/bash
# Deterministic proof of the /agent-loop monitor launch rule (merged main).
# Follows skills/agent-loop/SKILL.md "Monitor launch (cross-cutting)" step by step.
# Usage: proof-launch.sh <envelope-abs-path>
set -u
ENV_PATH="$1"
PORT=4173
SERVER="$HOME/.commandcode/skills/agent-loop/monitor/server.js"
TMPDIR_PROOF="$(cd "$(dirname "$0")" && pwd)"
LOG="$TMPDIR_PROOF/proof-server.log"
PASS=0; FAIL=0

# Cleanup trap: never leave a server behind, whatever the exit path
cleanup() { local p; p=$(lsof -nP -t -iTCP:$PORT -sTCP:LISTEN 2>/dev/null); [ -n "$p" ] && kill $p 2>/dev/null; }
trap cleanup EXIT

# The proof runs the INSTALLED copy; it only counts if it matches the merged repo copy
REPO_SKILL_DIR="/Users/giangvincent/Documents/personal/AI Skills - Extensions - Plugins/skills/agent-loop"
if diff -r "$REPO_SKILL_DIR" "$HOME/.commandcode/skills/agent-loop" >/dev/null 2>&1; then
  echo "PASS  installed copy matches merged repo copy (diff -r)"; PASS=$((PASS+1))
else
  echo "FAIL  installed copy drifted from merged repo copy"; FAIL=$((FAIL+1))
fi

assert() { # assert <name> <actual> <expected>
  if [ "$2" = "$3" ]; then echo "PASS  $1"; PASS=$((PASS+1));
  else echo "FAIL  $1  (expected [$3], got [$2])"; FAIL=$((FAIL+1)); fi
}

probe() { curl -s -m 2 -o /dev/null -w "%{http_code}" "http://localhost:$1/api/envelope" 2>/dev/null; }

# Step 2: probe first, never spawn blind
assert "pre-launch probe refuses (nothing serving)" "$(probe $PORT)" "000"

# Step 4: launch bundled monitor as a background process, skill-relative path
nohup node "$SERVER" --envelope "$ENV_PATH" --port $PORT > "$LOG" 2>&1 &

# Confirm with a probe before recording (retry up to 5s)
code="000"; for i in $(seq 1 10); do code=$(probe $PORT); [ "$code" = "200" ] && break; sleep 0.5; done
assert "launch succeeds, probe returns 200" "$code" "200"

# Probe serves THIS envelope
matches=$(curl -s -m 2 "http://localhost:$PORT/api/envelope" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const j=JSON.parse(d);console.log(j.envelopePath==='$(printf %s "$ENV_PATH" | sed "s/'/\\\\'/g")'?'yes':'no')}catch(e){console.log('no')}})")
assert "probe serves this run's envelope" "$matches" "yes"

# Step 5: PID from the listening port, NOT $!
PID=$(lsof -nP -t -iTCP:$PORT -sTCP:LISTEN 2>/dev/null | head -1)
[ -n "$PID" ] && true; assert "PID captured from listening port is non-empty" "$([ -n "$PID" ] && echo yes || echo no)" "yes"
comm=$(ps -o comm= -p "$PID" 2>/dev/null | xargs basename)
assert "recorded PID is the node server process" "$comm" "node"

# Step 5: record ## Monitor section + version++ (versioned read-modify-write)
node -e "
const fs=require('fs');const p='$ENV_PATH';let t=fs.readFileSync(p,'utf8');
const v=parseInt((t.match(/^version: (\d+)/m)||[,'0'])[1],10)+1;
t=t.replace(/^version: \d+/m,'version: '+v);
if(!t.includes('## Monitor')){
  const sec='\n## Monitor\n\n- URL: http://localhost:$PORT\n- PID: $PID (\`kill $PID\` to stop)\n- Envelope: $ENV_PATH\n';
  t=t.replace(/^(# .*)$/m, '\$1'+sec);
}
fs.writeFileSync(p,t);
console.log('version-after='+v);
" > "$TMPDIR_PROOF/proof-version.txt" 2>&1 || cat "$TMPDIR_PROOF/proof-version.txt"
ver=$(grep -o 'version-after=[0-9]*' "$TMPDIR_PROOF/proof-version.txt" | cut -d= -f2)
assert "envelope version incremented on record" "$([ "$ver" -gt 1 ] 2>/dev/null && echo yes || echo no)" "yes"
has=$(grep -c "## Monitor" "$ENV_PATH")
assert "## Monitor section written to envelope body" "$([ "$has" -ge 1 ] && echo yes || echo no)" "yes"
assert "section carries stop command" "$(grep -c "kill $PID" "$ENV_PATH")" "1"

# Resume semantics: re-probe responds for this envelope -> reuse (server untouched)
code2=$(probe $PORT)
assert "re-probe after record returns 200 (reuse, no relaunch)" "$code2" "200"
pid2=$(lsof -nP -t -iTCP:$PORT -sTCP:LISTEN 2>/dev/null | head -1)
assert "no second server spawned (same PID)" "$pid2" "$PID"

# Operator stop path: kill <PID>
kill "$PID" 2>/dev/null; sleep 1
assert "operator stop: kill <PID> ends the server" "$(probe $PORT)" "000"

echo "----"
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
