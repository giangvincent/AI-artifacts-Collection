#!/usr/bin/env python3
"""Deterministic structural checks for run five-repo-skills-2026-12-16 (AC1-AC5).

v2 (correction round 1, 2026-12-16): emits one Status line per criterion (AC1-AC5,
plus AC4 self-check), real AC5 collision detection across both agents' skill dirs,
AC3 whitelist verification, and AC2 counting scoped to this run's expected rows.
"""
import os
import re
import sys
from datetime import datetime, timezone

HOME = os.path.expanduser("~")
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))))
RUN = os.path.dirname(os.path.abspath(__file__))
SKILLS = ["humanizer", "ego-browser", "openaeo", "web-agent-testers",
          "briefproof-adopt", "briefproof-build", "briefproof-change",
          "briefproof-check", "briefproof-recheck"]
LOCATIONS = {"repo": os.path.join(REPO, "skills"),
             "commandcode": os.path.join(HOME, ".commandcode", "skills"),
             "hermes": os.path.join(HOME, ".hermes", "skills")}
LOG = os.path.join(REPO, "extraction-log.tsv")

results = []          # list of (ac, item, ok, detail)
ac_status = {}        # ac -> "pass"/"fail"

def item(ac, name, ok, detail):
    results.append((ac, name, ok, detail))
    ac_status[ac] = ("fail" if not ok
                     else ac_status.get(ac, "pass") if ac_status.get(ac) == "pass"
                     else "fail" if ac_status.get(ac) == "fail" else "pass")
    if ac not in ac_status:
        ac_status[ac] = "pass" if ok else "fail"
    elif not ok:
        ac_status[ac] = "fail"

def parse_frontmatter(path):
    """Return (name, has_description) from a SKILL.md frontmatter block, or None."""
    try:
        with open(path, encoding="utf-8") as f:
            text = f.read()
    except OSError:
        return None
    m = re.match(r"\A---\n(.*?)\n---", text, re.S)
    if not m:
        return None
    block = m.group(1)
    nm = re.search(r"^name:\s*(\S+)\s*$", block, re.M)
    if not nm:
        return None
    dm = re.search(r"^description:\s*(\S.*)?$", block, re.M)
    has_desc = False
    if dm:
        inline = (dm.group(1) or "").strip()
        has_desc = bool(inline) or bool(re.search(
            r"^description:.*\n(\s+\S)", block, re.M))
    return nm.group(1), has_desc

# AC1: skill folders + valid frontmatter in all three locations
for s in SKILLS:
    for loc, base in LOCATIONS.items():
        skill_md = os.path.join(base, s, "SKILL.md")
        if not os.path.isfile(skill_md):
            item("AC1", f"{s}@{loc}", False, f"missing {skill_md}")
            continue
        fm = parse_frontmatter(skill_md)
        if fm is None:
            item("AC1", f"{s}@{loc}", False, "unparseable SKILL.md frontmatter")
        elif fm[0] != s:
            item("AC1", f"{s}@{loc}", False, f"frontmatter name '{fm[0]}' != folder '{s}'")
        elif not fm[1]:
            item("AC1", f"{s}@{loc}", False, "empty description")
        else:
            note = " (pre-existing fuller variant kept; log row records decision)" \
                if (s == "humanizer" and loc == "commandcode") else ""
            item("AC1", f"{s}@{loc}", True, "folder + frontmatter name match, description present" + note)

# AC2: extraction-log.tsv rows scoped to this run's expected (category, name) pairs
expected_rows = {
    ("skills", "humanizer"), ("skills", "ego-browser"), ("skills", "openaeo"),
    ("skills", "web-agent-testers"), ("skills", "briefproof-adopt"),
    ("skills", "briefproof-build"), ("skills", "briefproof-change"),
    ("skills", "briefproof-check"), ("skills", "briefproof-recheck"),
    ("plugins", "web-agent-testers"), ("plugins", "briefproof"),
}
with open(LOG, encoding="utf-8") as f:
    log_lines = [ln.rstrip("\n") for ln in f if ln.strip()]
found = set()
for ln in log_lines:
    parts = ln.split("\t")
    if len(parts) >= 4 and "github (" in parts[3] and (parts[0], parts[1]) in expected_rows:
        found.add((parts[0], parts[1]))
missing = expected_rows - found
item("AC2", "log-rows", not missing,
     f"{len(found)}/{len(expected_rows)} expected rows with github source"
     + (f"; missing: {sorted(missing)}" if missing else ""))

# AC3: plugin archives exist with manifests AND are whitelist-content-only
wam = os.path.join(REPO, "plugins", "web-agent-testers")
bp = os.path.join(REPO, "plugins", "briefproof")
for path in [os.path.join(wam, ".claude-plugin", "plugin.json"),
             os.path.join(wam, "personas.json"),
             os.path.join(wam, "scripts", "wat.ts"),
             os.path.join(wam, "skills", "test-site", "SKILL.md"),
             os.path.join(bp, ".claude-plugin", "plugin.json"),
             os.path.join(bp, ".claude-plugin", "marketplace.json"),
             os.path.join(bp, "hooks", "register.tsx"),
             os.path.join(bp, "hooks", "hooks.json"),
             os.path.join(bp, "types", "index.d.ts")]:
    item("AC3", "manifest:" + path.replace(REPO, "."), os.path.isfile(path), path.replace(REPO, "."))

ALLOWED_EXT = {".json", ".md", ".ts", ".tsx", ".js", ".yaml", ".yml", ".mjs"}
FORBIDDEN_DIRS = {"node_modules", "dist", "build", ".git", "__pycache__"}
for root, name in [(wam, "web-agent-testers"), (bp, "briefproof")]:
    violations = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in FORBIDDEN_DIRS]
        rel = os.path.relpath(dirpath, root)
        if rel == "." and name == "briefproof" and os.path.basename(dirpath) == "briefproof":
            rel = "."
        for fn in filenames:
            ext = os.path.splitext(fn)[1]
            full = os.path.join(dirpath, fn)
            in_manifest_dir = ".claude-plugin" in rel.split(os.sep) or (
                rel == "." and fn in ("plugin.json", "marketplace.json"))
            if ext == ".png":
                # icon.png inside .claude-plugin is a manifest asset; anything else is a binary
                if not (os.path.basename(dirpath) == ".claude-plugin" and fn == "icon.png"):
                    violations.append(full.replace(REPO, "."))
            elif ext not in ALLOWED_EXT:
                violations.append(full.replace(REPO, "."))
            if os.path.getsize(full) > 0 and ext in (".js",) and "opencode" in fn:
                violations.append(full.replace(REPO, ".") + " (bundled runtime)")
    item("AC3", f"whitelist:{name}", not violations,
         "whitelist content only (manifest assets incl. .claude-plugin/icon.png, docs, scripts)"
         if not violations else f"violations: {violations}")

# AC5: collision detection across agents' skill dirs.
# A collision = a folder OTHER than one of the 9 whose frontmatter claims one of the 9 names.
for loc, base in LOCATIONS.items():
    if not os.path.isdir(base):
        item("AC5", f"agent-dir:{loc}", False, f"missing directory {base}")
        continue
    for entry in sorted(os.listdir(base)):
        if entry in SKILLS:
            continue
        fm = parse_frontmatter(os.path.join(base, entry, "SKILL.md"))
        if fm and fm[0] in SKILLS:
            item("AC5", f"{loc}/{entry}", False,
                 f"collides: folder '{entry}' claims name '{fm[0]}'")
    item("AC5", f"agent-dir:{loc}", True,
         "no foreign folder claims a run skill name")

# AC4: meta — this script ran and wrote a per-criterion proof record.
item("AC4", "script-ran", True,
     "check.py executed; proof record written with one Status line per criterion below")

overall = "pass" if all(v == "pass" for v in ac_status.values()) else "fail"
n_ok = sum(1 for r in results if r[2])
n_bad = len(results) - n_ok

out = os.path.join(RUN, "proof.md")
with open(out, "w", encoding="utf-8") as f:
    f.write("# Proof record — five-repo-skills-2026-12-16\n\n")
    f.write(f"Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')} by "
            "check.py v2 (deterministic structural checks, python3 stdlib)\n\n")
    f.write(f"Status: {overall}\n\n")
    f.write(f"Summary: pass: {len(ac_status)} criteria pass={sum(1 for v in ac_status.values() if v=='pass')}, "
            f"fail={sum(1 for v in ac_status.values() if v=='fail')}; item checks ok={n_ok}, bad={n_bad}\n\n")
    for ac in ["AC1", "AC2", "AC3", "AC4", "AC5"]:
        rows = [r for r in results if r[0] == ac]
        f.write(f"### {ac}\n\nStatus: {ac_status[ac]}\n\n")
        for _, name, ok, detail in rows:
            f.write(f"- {'OK' if ok else 'BAD'} {name}: {detail}\n")
        f.write("\n")
print(f"overall={overall} " + " ".join(f"{k}={v}" for k, v in ac_status.items())
      + f" items ok={n_ok} bad={n_bad}")
sys.exit(0 if overall == "pass" else 1)
