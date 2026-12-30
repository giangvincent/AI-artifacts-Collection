import json
from pathlib import Path

from autoharness import config
from autoharness.hook import capture, dedupe_index, dispatch, on_skill_call, spawn
from autoharness.lib import intent_queue, layer, sidecar, skill_store, validate
from autoharness.stage_skill import server


def test_commandcode_layer_roots_via_env(tmp_path, monkeypatch):
    proj = tmp_path / "myproj"
    proj.mkdir()
    monkeypatch.setenv("AUTOHARNESS_HOST", "commandcode")
    monkeypatch.setenv("AUTOHARNESS_GLOBAL_ROOT", str(tmp_path / "cc-home"))
    monkeypatch.setenv("COMMANDCODE_PROJECT_DIR", str(proj))
    monkeypatch.delenv("AUTOHARNESS_PROJECT_ROOT", raising=False)
    monkeypatch.delenv("AUTOHARNESS_PROJECT_DIR", raising=False)
    monkeypatch.chdir(tmp_path)

    assert layer.default_root(layer.GLOBAL) == tmp_path / "cc-home"
    assert layer.default_root(layer.PROJECT) == proj / ".commandcode"


def test_commandcode_read_file_absolute_path_and_activate_skill(tmp_path, monkeypatch):
    monkeypatch.setenv("AUTOHARNESS_HOST", "commandcode")
    monkeypatch.delenv(config.CHILD_SESSION_ENV, raising=False)
    roots = {"global": tmp_path / "g", "project": tmp_path / "p"}
    proot = roots["project"]
    skill_store.write_body("project", "my-skill", "---\nname: my-skill\ndescription: Use when testing.\n---\nRule.\n", proot)
    sidecar.create("project", "my-skill", anchor=0, root=proot)

    # Command Code read_file sends absolute_path
    ev_read = {
        "hook_event_name": "PreToolUse",
        "tool_name": "read_file",
        "tool_display_name": "READ",
        "tool_input": {"absolute_path": str(proot / "skills" / "my-skill" / "SKILL.md")},
        "session_id": "s1",
    }
    out_read = dispatch.dispatch(ev_read, roots=roots)
    assert out_read["result"]["counted"] is True
    assert sidecar.read("project", "my-skill", proot)["view"] == 1

    # Command Code activate_skill sends tool_input.name
    ev_skill = {
        "hook_event_name": "PreToolUse",
        "tool_name": "activate_skill",
        "tool_input": {"name": "my-skill"},
        "session_id": "s1",
    }
    out_skill = dispatch.dispatch(ev_skill, roots=roots)
    assert out_skill["result"]["counted"] is True
    assert sidecar.read("project", "my-skill", proot)["use"] == 1


def test_commandcode_child_guard_allows_cc_tools_denies_writes(tmp_path, monkeypatch):
    monkeypatch.setenv("AUTOHARNESS_HOST", "commandcode")
    monkeypatch.setenv(config.CHILD_SESSION_ENV, "1")
    roots = {"global": tmp_path / "g", "project": tmp_path / "p"}

    for allowed in ("read_file", "grep", "glob", "mcp__autoharness-stage-skill__stage_skill"):
        v = dispatch.dispatch({"hook_event_name": "PreToolUse", "tool_name": allowed, "session_id": "c1"}, roots=roots)
        assert not v.get("deny"), allowed

    for denied in ("write_file", "edit_file", "shell_command"):
        v = dispatch.dispatch({"hook_event_name": "PreToolUse", "tool_name": denied, "session_id": "c1"}, roots=roots)
        assert v.get("deny") is True, denied


def test_commandcode_transcript_digest(tmp_path):
    transcript = tmp_path / "sess.jsonl"
    lines = [
        json.dumps({"type": "session", "version": 3, "id": "s1"}),
        json.dumps({"type": "message", "message": {"role": "user", "content": [{"type": "text", "text": "always use uv"}]}}),
        json.dumps({"type": "message", "message": {"role": "assistant", "content": [{"type": "tool_use", "name": "read_file"}, {"type": "text", "text": "Got it."}]}}),
        json.dumps({"type": "message", "message": {"role": "user", "content": [{"type": "tool_result", "content": [{"type": "text", "text": "huge output"}]}]}}),
    ]
    transcript.write_text("\n".join(lines) + "\n", encoding="utf-8")
    offset = transcript.stat().st_size
    out = capture.digest(transcript, offset)
    assert "user: always use uv" in out
    assert "assistant: [tool: read_file] Got it." in out
    assert "huge output" not in out


def test_commandcode_dedupe_indexes_agents_md_and_cc_plugins(tmp_path, monkeypatch):
    monkeypatch.setenv("AUTOHARNESS_HOST", "commandcode")
    monkeypatch.setenv("HOME", str(tmp_path / "home"))
    groot = tmp_path / "home" / ".commandcode"
    proot = tmp_path / "proj" / ".commandcode"
    groot.mkdir(parents=True)
    proot.mkdir(parents=True)
    (groot / "AGENTS.md").write_text("global agent rule\n", encoding="utf-8")
    (proot.parent / "AGENTS.md").write_text("project agent rule\n", encoding="utf-8")

    plug = groot / "plugins" / "demo-plugin"
    (plug / "skills" / "demo").mkdir(parents=True)
    (plug / "plugin.json").write_text('{"$schema":"https://agent-plugins.org/schemas/1.0.0/plugin.schema.json","name":"demo-plugin"}', encoding="utf-8")
    (plug / "skills" / "demo" / "SKILL.md").write_text("---\nname: demo\ndescription: Use when demoing.\n---\nBody.\n", encoding="utf-8")

    roots = {layer.GLOBAL: groot, layer.PROJECT: proot}
    idx = dedupe_index.read_only_index(roots)
    assert '"owner": "agents-md"' in idx
    assert "global agent rule" in idx
    assert "project agent rule" in idx
    assert '"owner": "plugin:demo-plugin"' in idx


def test_commandcode_spawn_builds_cmd_p_invocation():
    argv = spawn.build_command(agent="autoharness-reflector", claude_bin="/usr/local/bin/cmd")
    assert argv[0] == "/usr/local/bin/cmd"
    assert "-p" in argv and "--yolo" in argv and "--no-session" in argv
    assert "--agent" not in argv
    assert argv[argv.index("--model") + 1] == "claude-haiku-5-5"


def test_stage_skill_accepts_project_dir(tmp_path, monkeypatch):
    monkeypatch.setenv("AUTOHARNESS_HOST", "commandcode")
    proj = tmp_path / "sample-repo"
    proj.mkdir()
    body = "---\nname: sample-rule\ndescription: Use when running sample rule.\n---\nDo the thing.\n"
    res = server.stage({
        "action": "create",
        "name": "sample-rule",
        "body": body,
        "reason": "learned",
        "evidence": "user said so",
        "project_dir": str(proj),
    }, run_id=config.INTERACTIVE_RUN_ID, root=None)
    assert res["ok"] is True, res["errors"]
    assert len(intent_queue.read(config.INTERACTIVE_RUN_ID, proj / ".commandcode")) == 1


def test_validate_accepts_commandcode_skill_dir_placeholder():
    body = "---\nname: foo\ndescription: Use when referencing subfile.\n---\nRun `${COMMANDCODE_SKILL_DIR}/scripts/run.py`.\n"
    files = {"scripts/run.py": "print('ok')\n"}
    res = validate.validate(
        {"action": "create", "name": "foo", "reason": "r", "evidence": "e", "level": "project", "files": files},
        body,
    )
    assert res["ok"] is True, res["findings"]
