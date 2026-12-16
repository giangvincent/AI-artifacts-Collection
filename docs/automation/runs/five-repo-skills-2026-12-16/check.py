#!/usr/bin/env python3
"""Deterministic structural checks for run five-repo-skills-2026-12-16 (AC1-AC5)."""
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

results = []

def record(criterion, status, detail):
    results.append((criterion, status, detail))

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
            record(f"AC1:{s}:{loc}", "fail", f"missing {skill_md}")
            continue
        fm = parse_frontmatter(skill_md)
        if fm is None:
            record(f"AC1:{s}:{loc}", "fail", "unparseable SKILL.md frontmatter")
        elif fm[0] != s:
            record(f"AC1:{s}:{loc}", "fail", f"frontmatter name '{fm[0]}' != folder '{s}'")
        elif not fm[1]:
            record(f"AC1:{s}:{loc}", "fail", "empty description")
        else:
            record(f"AC1:{s}:{loc}", "pass", "folder + frontmatter name match, description present")

# AC2: extraction-log.tsv rows with github source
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
    if len(parts) >= 4 and "github (" in parts[3]:
        found.add((parts[0], parts[1]))
missing = expected_rows - found
record("AC2", "pass" if not missing else "fail",
       f"{len(found)}/{len(expected_rows)} rows with github source"
       + (f"; missing: {sorted(missing)}" if missing else ""))

# AC3: plugin archives with manifests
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
    record("AC3", "pass" if os.path.isfile(path) else "fail", path.replace(REPO, "."))

# AC5: no name collisions — every installed folder's frontmatter name matches its folder
# (a pre-existing CC humanizer variant is valid iff its own frontmatter still matches)
for s in SKILLS:
    for loc, base in LOCATIONS.items():
        skill_md = os.path.join(base, s, "SKILL.md")
        if os.path.isfile(skill_md):
            fm = parse_frontmatter(skill_md)
            if fm and fm[0] != s:
                record("AC5", "fail", f"{loc}/{s}: name '{fm[0]}' != folder")

statuses = [r[1] for r in results]
n_pass, n_fail = statuses.count("pass"), statuses.count("fail")
overall = "pass" if n_fail == 0 and n_pass > 0 else "fail"

out = os.path.join(RUN, "proof.md")
with open(out, "w", encoding="utf-8") as f:
    f.write("# Proof record — five-repo-skills-2026-12-16\n\n")
    f.write(f"Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')} by "
            "check.py (deterministic structural checks, python3 stdlib)\n\n")
    f.write(f"Status: {overall}\n\n")
    f.write(f"Summary: pass: {n_pass}, fail: {n_fail}\n\n")
    for crit, status, detail in results:
        f.write(f"### {crit}\n\nStatus: {status}\n\n{detail}\n\n")
print(f"overall={overall} pass={n_pass} fail={n_fail}")
sys.exit(0 if overall == "pass" else 1)
