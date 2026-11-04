"""Run Codex and Antigravity sequentially in one task worktree.

Only Git and Python's standard library are required. The coordinator never
commits, merges, pushes, deploys, or removes a worktree.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import uuid
from datetime import datetime
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SECRET_NAMES = {"credentials.json"}
SKIP_PREFIXES = ("_work/",)
SLUG = re.compile(r"^[a-z0-9][a-z0-9_-]{1,39}$")
CONTROL_FILES = {"AGENT.md", "AGENTS.md", "GEMINI.md", "agent-workflow.md",
                 "docs/agent-orchestration.md", "audit/handoffs/TEMPLATE.md",
                 "review/sekkeisho/README.md", "review/sekkeisho/TEMPLATE.md",
                 "tools/agent_orchestrator.py", "tools/test_agent_orchestrator.py", ".gitignore"}
CONTROL_NAMES = {"AGENT.md", "AGENTS.md", "GEMINI.md"}


def command(args: list[str], cwd: Path, *, input_text: str | None = None, timeout: int = 3600) -> subprocess.CompletedProcess[str]:
    return subprocess.run(args, cwd=cwd, input=input_text, capture_output=True,
                          text=True, encoding="utf-8", errors="replace", timeout=timeout)


def git(cwd: Path, *args: str) -> str:
    result = command(["git", *args], cwd)
    if result.returncode:
        raise RuntimeError(f"git {' '.join(args)} failed: {result.stderr.strip()}")
    return result.stdout.strip()


def changed_paths(root: Path) -> tuple[list[str], list[str]]:
    """Return safe source changes to overlay, and skipped work files."""
    result = subprocess.run(["git", "status", "--porcelain=v1", "-z", "--untracked-files=all"],
                            cwd=root, capture_output=True, check=True)
    records = result.stdout.decode("utf-8", "replace").split("\0")
    paths: list[str] = []
    skipped: list[str] = []
    for record in filter(None, records):
        code, path = record[:2], record[3:].replace("\\", "/")
        if path.startswith(SKIP_PREFIXES):
            skipped.append(path)
            continue
        if "R" in code or "C" in code or "D" in code or "U" in code or "!" in code:
            raise RuntimeError(f"Unsupported existing Git change {code}: {path}; resolve it before running")
        if Path(path).name.lower().startswith(".env") or Path(path).name.lower() in SECRET_NAMES:
            raise RuntimeError(f"Refusing to copy a secret-like file into the worktree: {path}")
        if code not in {"??", " M", "M ", "MM", "A ", "AM"}:
            raise RuntimeError(f"Unsupported existing Git change {code}: {path}")
        paths.append(path)
    return paths, list(dict.fromkeys(skipped))


def overlay_changes(root: Path, worktree: Path) -> list[str]:
    paths, skipped = changed_paths(root)
    for rel in paths:
        source = (root / rel).resolve()
        target = (worktree / rel).resolve()
        if not source.is_relative_to(root.resolve()) or not target.is_relative_to(worktree.resolve()):
            raise RuntimeError(f"Path escapes worktree: {rel}")
        if not source.is_file() or (root / rel).is_symlink():
            raise RuntimeError(f"Cannot safely overlay: {rel}")
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
    return skipped


def inventory(worktree: Path) -> dict[str, str]:
    """Hash project files so review turns can prove they were read-only."""
    raw = subprocess.run(["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
                         cwd=worktree, capture_output=True, check=True).stdout
    result: dict[str, str] = {}
    for rel in filter(None, raw.decode("utf-8", "replace").split("\0")):
        if rel.replace("\\", "/").startswith(SKIP_PREFIXES):
            continue
        raw_path = worktree / rel
        if raw_path.is_symlink():
            result[rel] = "SYMLINK:" + raw_path.readlink().as_posix()
            continue
        path = raw_path.resolve()
        if path.is_file() and path.is_relative_to(worktree.resolve()):
            result[rel] = hashlib.sha256(path.read_bytes()).hexdigest()
    return result


def governance_snapshot(worktree: Path) -> dict[str, str]:
    """Lock role instructions and coordinator code, including newly added nested guides."""
    result = {rel: digest for rel, digest in inventory(worktree).items()
              if rel in CONTROL_FILES or Path(rel).name in CONTROL_NAMES
              or rel.startswith((".codex/", ".agents/", ".gemini/"))}
    for parent, dirs, files in os.walk(worktree):
        dirs[:] = [name for name in dirs if name not in {".git", "_work", "node_modules", "vendor", "__pycache__"}]
        for name in CONTROL_NAMES & set(files):
            path = Path(parent) / name
            rel = path.relative_to(worktree).as_posix()
            if path.is_symlink():
                raise RuntimeError(f"Instruction file is a symlink: {rel}")
            result[rel] = hashlib.sha256(path.read_bytes()).hexdigest()
    git_pointer = worktree / ".git"
    if git_pointer.is_file():
        if git_pointer.is_symlink():
            raise RuntimeError("Git worktree pointer is a symlink")
        result[".git"] = hashlib.sha256(git_pointer.read_bytes()).hexdigest()
    return result


def check_governance(worktree: Path, run_dir: Path) -> None:
    expected = json.loads((run_dir / "governance-baseline.json").read_text(encoding="utf-8"))
    if ".git" in expected:
        pointer = worktree / ".git"
        if not pointer.is_file() or pointer.is_symlink() or hashlib.sha256(pointer.read_bytes()).hexdigest() != expected[".git"]:
            raise RuntimeError("Git worktree pointer changed")
    actual = governance_snapshot(worktree)
    if actual != expected:
        changed = sorted({*actual, *expected} - {rel for rel in actual.keys() & expected.keys()
                                                if actual[rel] == expected[rel]})
        raise RuntimeError(f"Agent changed protected instructions/coordinator files: {changed}")


def allowed_path(rel: str, allowed: list[str]) -> bool:
    return any(rel == prefix or (prefix.endswith("/") and rel.startswith(prefix)) for prefix in allowed)


def check_scope(worktree: Path, run_dir: Path) -> None:
    baseline = json.loads((run_dir / "project-baseline.json").read_text(encoding="utf-8"))
    allowed = json.loads((run_dir / "scope.json").read_text(encoding="utf-8"))
    current = inventory(worktree)
    changed = {rel for rel in baseline.keys() | current.keys() if baseline.get(rel) != current.get(rel)}
    run_id = run_dir.name
    controlled = {f"audit/handoffs/{run_id}.md", f"review/sekkeisho/{run_id}.md"}
    outside = sorted(rel for rel in changed - controlled if not allowed_path(rel, allowed))
    if outside:
        raise RuntimeError(f"Changes outside declared task scope: {outside}")
    links = sorted(rel for rel in changed if (worktree / rel).is_symlink())
    if links:
        raise RuntimeError(f"Changed paths cannot be symlinks: {links}")


def validate_scope(paths: list[str]) -> list[str]:
    if not paths:
        raise ValueError("At least one --allow-path is required for a new run")
    result = []
    for rel in paths:
        rel = rel.replace("\\", "/")
        parts = rel.rstrip("/").split("/")
        if not rel or rel.startswith("/") or ":" in rel or any(p in {"", ".", ".."} for p in parts):
            raise ValueError(f"Unsafe --allow-path: {rel}")
        if rel in CONTROL_FILES or Path(rel.rstrip("/")).name in CONTROL_NAMES:
            raise ValueError(f"Cannot allow protected instruction file: {rel}")
        if rel.rstrip("/").split("/")[0] in {"_work", ".git", ".codex", ".agents", ".gemini", "audit", "review"}:
            raise ValueError(f"Cannot allow coordinator or Git path: {rel}")
        result.append(rel)
    return result


def run_checks(worktree: Path, run_dir: Path) -> bool:
    checks = json.loads((run_dir / "checks.json").read_text(encoding="utf-8"))
    controlled = [worktree / "audit" / "handoffs" / f"{run_dir.name}.md",
                  worktree / "review" / "sekkeisho" / f"{run_dir.name}.md"]
    controlled_before = {str(path): hashlib.sha256(path.read_bytes()).hexdigest() if path.exists() else None
                         for path in controlled}
    records = []
    for number, line in enumerate(["git diff --check", *checks], 1):
        args = shlex.split(line)
        if not args or any("\n" in arg or "\r" in arg for arg in args):
            raise ValueError(f"Invalid check command: {line!r}")
        proc = command(args, worktree)
        prefix = f"check-{number:02d}"
        (run_dir / f"{prefix}-stdout.txt").write_text(proc.stdout, encoding="utf-8")
        (run_dir / f"{prefix}-stderr.txt").write_text(proc.stderr, encoding="utf-8")
        records.append({"argv": args, "exit_code": proc.returncode, "stdout": f"{prefix}-stdout.txt",
                        "stderr": f"{prefix}-stderr.txt"})
    (run_dir / "checks-result.json").write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    controlled_after = {str(path): hashlib.sha256(path.read_bytes()).hexdigest() if path.exists() else None
                        for path in controlled}
    if controlled_after != controlled_before:
        raise RuntimeError("Check command changed coordinator-owned handoff/review file")
    return bool(checks) and all(item["exit_code"] == 0 for item in records)


def parse_json(text: str) -> dict:
    text = text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.I)
        text = re.sub(r"\s*```$", "", text)
    data = json.loads(text)
    if not isinstance(data, dict):
        raise ValueError("Agent result must be a JSON object")
    return data


def schema(phase: str) -> dict:
    fields = {
        "summary": {"type": "string"},
        "status": {"type": "string", "enum": ["done", "blocked"] if phase != "verification" else ["verified", "open", "blocked", "not_run"]},
        "evidence": {"type": "string"},
        "tests": {"type": "array", "items": {"type": "string"}},
        "decision_request": {"type": "string"},
        "findings": {"type": "array", "items": {"type": "object", "properties": {
            "id": {"type": "string"}, "severity": {"type": "string", "enum": ["BLOCKER", "MAJOR", "MINOR"]},
            "location": {"type": "string"}, "evidence": {"type": "string"}, "expected": {"type": "string"}
        }, "required": ["id", "severity", "location", "evidence", "expected"], "additionalProperties": False}},
        "responses": {"type": "array", "items": {"type": "object", "properties": {
            "id": {"type": "string"}, "disposition": {"type": "string", "enum": ["ACCEPT", "REJECT", "ALTERNATIVE", "BLOCKED"]},
            "evidence": {"type": "string"}
        }, "required": ["id", "disposition", "evidence"], "additionalProperties": False}},
        "results": {"type": "array", "items": {"type": "object", "properties": {
            "id": {"type": "string"}, "status": {"type": "string", "enum": ["verified_closed", "open", "blocked", "not_run"]},
            "evidence": {"type": "string"}
        }, "required": ["id", "status", "evidence"], "additionalProperties": False}},
        "design_changes": {"type": "array", "items": {"type": "object", "properties": {
            "file": {"type": "string"}, "section": {"type": "string"},
            "old_version": {"type": "string"}, "new_version": {"type": "string"},
            "before": {"type": "string"}, "after": {"type": "string"},
            "reason": {"type": "string"}, "evidence": {"type": "string"},
            "impact": {"type": "string"}
        }, "required": ["file", "section", "old_version", "new_version", "before", "after", "reason", "evidence", "impact"], "additionalProperties": False}},
        "design_reviews": {"type": "array", "items": {"type": "object", "properties": {
            "file": {"type": "string"}, "status": {"type": "string", "enum": ["verified_closed", "open", "blocked", "not_run"]},
            "evidence": {"type": "string"}
        }, "required": ["file", "status", "evidence"], "additionalProperties": False}},
    }
    return {"type": "object", "properties": fields, "required": list(fields), "additionalProperties": False}


def frontmatter_field(body: str, field: str) -> str:
    match = re.search(rf"(?m)^{re.escape(field)}:\s*(.+?)\s*$", body.split("---", 2)[1] if body.startswith("---") else "")
    return match.group(1).strip("'\" ") if match else ""


def design_snapshot(worktree: Path) -> dict[str, dict[str, str]]:
    result: dict[str, dict[str, str]] = {}
    folder = worktree / "sekkeisho"
    if not folder.exists():
        return result
    for path in sorted(folder.rglob("*.md")):
        if path.is_symlink() or not path.resolve().is_relative_to(worktree.resolve()):
            raise RuntimeError(f"Design document symlink/escape: {path}")
        rel = path.relative_to(worktree).as_posix()
        body = path.read_text(encoding="utf-8")
        result[rel] = {"sha256": hashlib.sha256(body.encode("utf-8")).hexdigest(),
                       "version": frontmatter_field(body, "version"),
                       "document_id": frontmatter_field(body, "document_id"),
                       "author": frontmatter_field(body, "author")}
    return result


def version_parts(value: str) -> tuple[int, ...]:
    if not re.fullmatch(r"[0-9]+(?:\.[0-9]+)+", value):
        raise ValueError(f"Unsupported 設計書 version: {value!r}")
    return tuple(map(int, value.split(".")))


def validate_design_doc(path: Path, old: dict[str, str] | None, new: dict[str, str]) -> None:
    body = path.read_text(encoding="utf-8")
    new_version = new["version"]
    new_parts = version_parts(new_version)
    if old:
        old_parts = version_parts(old["version"])
        if len(new_parts) != len(old_parts) or new_parts[:-1] != old_parts[:-1] or new_parts[-1] != old_parts[-1] + 1:
            raise ValueError(f"設計書 version was not increased by one revision: {path} ({old['version']} -> {new_version})")
    if old and (new["document_id"] != old["document_id"] or new["author"] != old["author"]):
        raise ValueError(f"設計書 ID/author changed: {path}")
    if not re.search(rf"(?m)^\|\s*バージョン\s*\|\s*{re.escape(new_version)}\s*\|\s*$", body):
        raise ValueError(f"設計書 metadata version does not match frontmatter: {path}")
    if "改訂履歴" not in body or not re.search(
        rf"(?m)^\|\s*{re.escape(new_version)}\s*\|\s*\d{{4}}/\d{{2}}/\d{{2}}\s*\|\s*\S.*\|\s*$", body
    ):
        raise ValueError(f"設計書 lacks dated 改訂履歴 row for {new_version}: {path}")


def design_tracking(run_dir: Path) -> dict[str, dict]:
    path = run_dir / "design-tracking.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


def write_design_record(worktree: Path, run_dir: Path, tracking: dict[str, dict]) -> Path | None:
    if not tracking:
        return None
    path = worktree / "review" / "sekkeisho" / f"{run_dir.name}.md"
    path.parent.mkdir(parents=True, exist_ok=True)

    def cell(value: str) -> str:
        return value.replace("|", "\\|").replace("\n", "<br>")

    statuses = {x["review_status"] for x in tracking.values()}
    overall = ("VERIFIED CLOSED" if statuses == {"verified_closed"} else
               "BLOCKED" if "blocked" in statuses else "NOT RUN" if "not_run" in statuses else "OPEN")
    lines = [f"# 設計書 correction review — {run_dir.name}", "", f"- Trạng thái: `{overall}`",
             f"- Handoff: [audit/handoffs/{run_dir.name}.md](../../audit/handoffs/{run_dir.name}.md)", "",
             "| Tài liệu / mục | Version cũ → mới | Sai ở đâu / sửa thế nào | Căn cứ | Ảnh hưởng | Review |",
             "|---|---|---|---|---|---|"]
    for rel, item in sorted(tracking.items()):
        change = item["change"]
        pdf = worktree / "sekkeisho" / "pdf" / (Path(rel).stem + ".pdf")
        pdf_note = f"PDF `{pdf.relative_to(worktree).as_posix()}`: STALE / NOT UPDATED" if pdf.exists() else "PDF: chưa có"
        lines.append("| " + " | ".join(map(cell, [f"`{rel}` — {change['section']}",
            f"{change['old_version']} → {change['new_version']}",
            f"Trước: {change['before']}<br>Sau: {change['after']}<br>Lý do: {change['reason']}",
            change["evidence"], f"{change['impact']}<br>{pdf_note}",
            f"{item['review_status']}: {item['review_evidence']}"])) + " |")
    lines.extend(["", "Tài liệu Markdown trong `sekkeisho/` là nguồn thiết kế hiện hành. Review record này ghi bằng chứng và trạng thái kiểm tra.", ""])
    path.write_text("\n".join(lines), encoding="utf-8")
    return path


def audit_design_changes(worktree: Path, run_dir: Path, data: dict) -> None:
    baseline = json.loads((run_dir / "design-baseline.json").read_text(encoding="utf-8"))
    current = design_snapshot(worktree)
    removed = set(baseline) - set(current)
    if removed:
        raise ValueError(f"設計書 was removed: {sorted(removed)}")
    changed = {rel: meta for rel, meta in current.items()
               if rel not in baseline or meta["sha256"] != baseline[rel]["sha256"]}
    tracking = design_tracking(run_dir)
    fresh = {rel for rel, meta in changed.items()
             if rel not in tracking or meta["sha256"] != tracking[rel]["sha256"]}
    reports = {item["file"]: item for item in data["design_changes"]}
    if len(reports) != len(data["design_changes"]) or set(reports) != fresh:
        raise ValueError(f"Codex must report each newly changed 設計書: expected {sorted(fresh)}, got {sorted(reports)}")
    for rel in fresh:
        meta = current[rel]
        old = baseline.get(rel)
        report = reports[rel]
        expected_old = old["version"] if old else "NEW"
        if report["old_version"] != expected_old or report["new_version"] != meta["version"]:
            raise ValueError(f"Codex reported wrong 設計書 versions for {rel}")
        validate_design_doc(worktree / rel, old, meta)
        tracking[rel] = {"sha256": meta["sha256"], "change": report,
                         "review_status": "open", "review_evidence": "Awaiting Antigravity Verification"}
    for rel in list(tracking):
        if rel not in changed:
            del tracking[rel]
    (run_dir / "design-tracking.json").write_text(json.dumps(tracking, ensure_ascii=False, indent=2), encoding="utf-8")
    write_design_record(worktree, run_dir, tracking)


def audit_design_reviews(worktree: Path, run_dir: Path, data: dict) -> bool:
    tracking = design_tracking(run_dir)
    reports = {item["file"]: item for item in data["design_reviews"]}
    if len(reports) != len(data["design_reviews"]) or set(reports) != set(tracking):
        raise ValueError(f"Antigravity must review each changed 設計書: expected {sorted(tracking)}, got {sorted(reports)}")
    for rel, report in reports.items():
        tracking[rel]["review_status"] = report["status"]
        tracking[rel]["review_evidence"] = report["evidence"]
    (run_dir / "design-tracking.json").write_text(json.dumps(tracking, ensure_ascii=False, indent=2), encoding="utf-8")
    write_design_record(worktree, run_dir, tracking)
    return all(item["review_status"] == "verified_closed" for item in tracking.values())


def review_settings(run_dir: Path) -> Path:
    """Grant narrow, session-only review commands; never change global settings."""
    settings = {"permissions": {
        "allow": [
            "command(regex:git status --short)", "command(regex:git diff)",
            "command(regex:git diff --check)", "command(regex:git diff --stat)",
            "command(regex:git rev-parse HEAD)", "command(regex:git ls-files)",
            "command(regex:rg --files)", "command(regex:python -m unittest)",
            "command(regex:pytest)", "command(regex:php artisan test)",
            "command(regex:npm test)", "command(regex:npm run lint)",
            "command(regex:npm run typecheck)",
        ],
        "deny": [
            "write_file(*)", "command(git add)", "command(git commit)",
            "command(git push)", "command(git reset)", "command(git clean)",
            "command(git checkout)", "command(git switch)", "command(git merge)",
            "command(git rebase)", "command(git worktree)",
        ],
    }}
    path = run_dir / "antigravity-review-settings.json"
    path.write_text(json.dumps(settings, ensure_ascii=False, indent=2), encoding="utf-8")
    return path


def validate(data: dict, phase: str) -> None:
    required = set(schema(phase)["required"])
    if set(data) != required or data["status"] not in schema(phase)["properties"]["status"]["enum"]:
        raise ValueError(f"Invalid {phase} result shape/status")
    for key in ("summary", "evidence", "decision_request"):
        if not isinstance(data[key], str):
            raise ValueError(f"{phase}.{key} must be text")
    for key in ("tests", "findings", "responses", "results", "design_changes", "design_reviews"):
        if not isinstance(data[key], list):
            raise ValueError(f"{phase}.{key} must be a list")
    if any(not isinstance(x, str) for x in data["tests"]):
        raise ValueError(f"{phase}.tests must contain text")
    for key, fields in (("findings", ("id", "severity", "location", "evidence", "expected")),
                        ("responses", ("id", "disposition", "evidence")),
                        ("results", ("id", "status", "evidence")),
                        ("design_changes", ("file", "section", "old_version", "new_version", "before", "after", "reason", "evidence", "impact")),
                        ("design_reviews", ("file", "status", "evidence"))):
        for item in data[key]:
            if not isinstance(item, dict) or set(item) != set(fields) or any(not isinstance(item[f], str) for f in fields):
                raise ValueError(f"{phase}.{key} has an invalid item")
            if any(not item[f].strip() for f in fields):
                raise ValueError(f"{phase}.{key} has an empty evidence field")
    if any(f["severity"] not in {"BLOCKER", "MAJOR", "MINOR"} for f in data["findings"]):
        raise ValueError("Invalid finding severity")
    if any(r["disposition"] not in {"ACCEPT", "REJECT", "ALTERNATIVE", "BLOCKED"} for r in data["responses"]):
        raise ValueError("Invalid rebuttal disposition")
    if any(r["status"] not in {"verified_closed", "open", "blocked", "not_run"} for r in data["results"]):
        raise ValueError("Invalid verification status")
    if any(r["status"] not in {"verified_closed", "open", "blocked", "not_run"} for r in data["design_reviews"]):
        raise ValueError("Invalid design review status")
    if phase == "challenge":
        ids = [f.get("id") for f in data["findings"]]
        if len(ids) != len(set(ids)) or any(not isinstance(x, str) or not x for x in ids):
            raise ValueError("Challenge finding IDs must be unique and nonempty")


def invoke(phase: str, prompt: str, worktree: Path, run_dir: Path, codex_bin: str, agy_bin: str, number: int) -> dict:
    prefix = f"{number:02d}-{phase}"
    schema_path = run_dir / f"{prefix}-schema.json"
    schema_path.write_text(json.dumps(schema(phase), ensure_ascii=False, indent=2), encoding="utf-8")
    before = inventory(worktree) if phase in {"challenge", "verification"} else None
    controlled = [worktree / "audit" / "handoffs" / f"{run_dir.name}.md",
                  worktree / "review" / "sekkeisho" / f"{run_dir.name}.md"]
    controlled_before = {str(path): hashlib.sha256(path.read_bytes()).hexdigest() if path.exists() else None
                         for path in controlled}
    before_head = git(worktree, "rev-parse", "HEAD")
    before_branch = git(worktree, "branch", "--show-current")
    if phase in {"implementation", "rebuttal"}:
        result_path = run_dir / f"{prefix}-result.json"
        args = [codex_bin, "exec", "-C", str(worktree), "--sandbox", "workspace-write", "--json",
                "--output-schema", str(schema_path), "-o", str(result_path), "-"]
        proc = command(args, worktree, input_text=prompt)
        raw = result_path.read_text(encoding="utf-8") if result_path.exists() else proc.stdout
    else:
        args = [agy_bin, "--print", prompt, "--mode", "plan", "--sandbox", "--output-format", "json", "--print-timeout", "3600s",
                "--json-schema", str(schema_path), "--settings", str(review_settings(run_dir))]
        proc = command(args, worktree)
    (run_dir / f"{prefix}-stdout.txt").write_text(proc.stdout, encoding="utf-8")
    (run_dir / f"{prefix}-stderr.txt").write_text(proc.stderr, encoding="utf-8")
    if proc.returncode:
        raise RuntimeError(f"{phase} CLI exited {proc.returncode}; see {prefix}-stderr.txt")
    if phase in {"challenge", "verification"} and "auto-denied" in proc.stderr.lower():
        raise RuntimeError(f"Antigravity tool permission was denied during {phase}; see {prefix}-stderr.txt")
    if phase in {"challenge", "verification"}:
        envelope = parse_json(proc.stdout)
        if envelope.get("status") != "SUCCESS":
            raise RuntimeError(f"Antigravity {phase} did not succeed: {envelope.get('status')}")
        raw = json.dumps(envelope["structured_output"], ensure_ascii=False) if isinstance(envelope.get("structured_output"), dict) else envelope.get("response", "")
    data = parse_json(raw)
    validate(data, phase)
    (run_dir / f"{prefix}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    if git(worktree, "rev-parse", "HEAD") != before_head or git(worktree, "branch", "--show-current") != before_branch:
        raise RuntimeError(f"Agent changed Git HEAD/branch during {phase}; manual review required")
    if before is not None and inventory(worktree) != before:
        raise RuntimeError(f"Antigravity changed project files during {phase}; review {prefix} logs")
    controlled_after = {str(path): hashlib.sha256(path.read_bytes()).hexdigest() if path.exists() else None
                        for path in controlled}
    if controlled_after != controlled_before:
        raise RuntimeError(f"Agent changed coordinator-owned handoff/review file during {phase}")
    return data


def prompt_for(phase: str, task: str, history: list[dict], worktree: Path, run_dir: Path) -> str:
    prior = json.dumps(history, ensure_ascii=False, indent=2)
    allowed = json.loads((run_dir / "scope.json").read_text(encoding="utf-8"))
    checks = json.loads((run_dir / "checks.json").read_text(encoding="utf-8"))
    common = (f"Task: {task}\nWorktree: {worktree}\n"
              f"Declared editable paths: {json.dumps(allowed, ensure_ascii=False)}\n"
              f"Coordinator checks after Verification: {json.dumps(checks, ensure_ascii=False)}\n"
              "Read AGENT.md, your role file, agent-workflow.md, relevant 設計書 and readiness gate. "
              "Use only this worktree. The coordinator writes the handoff; do not write it yourself. "
              "You are already inside the coordinator; do not launch tools/agent_orchestrator.py again. "
              "Do not commit, push, merge, deploy, reset, delete, or edit outside task scope. "
              "If a user decision blocks this task, set status blocked and decision_request to one precise question. "
              "Report only work actually done. Return one JSON object matching the supplied schema, no markdown. "
              "If an existing 設計書 Markdown is demonstrably wrong, missing a source-confirmed rule, or ambiguous in a way that affects implementation, correct it in this task, increase frontmatter/table version, add a dated 改訂履歴 row, and report each changed document in design_changes with old/new text, source evidence and impact. "
              "Never treat your new code alone as design authority; ask the user for an unresolved product/contract decision. "
              f"Design review record (when created): review/sekkeisho/{worktree.name}.md. "
              "Use empty arrays for fields not relevant to this phase.\n"
              f"Previous phase results: {prior}\n")
    instructions = {
        "implementation": "Codex: propose from exact 設計書 path/version/section, implement this scoped task, run focused tests. Put source citations, diff summary, and test evidence in evidence/tests. design_changes contains only 設計書 files you edited in this phase. If no code can safely begin, block.",
        "challenge": "Antigravity: independently review code, tests, and any 設計書 correction record against higher-priority sources. Evaluate whether declared coordinator checks cover the task acceptance criteria; raise a finding when they do not. Do not edit any project file. Use file-reading tools plus only session-allowed terminal commands such as git status --short, git diff, git diff --check, git diff --stat and relevant test/lint commands. If a needed command is denied, report it as NOT RUN. Give concrete finding IDs, severity, location, evidence, and expected behavior. Empty findings is allowed only after a real review; explain coverage and tests.",
        "rebuttal": "Codex: answer every Challenge finding ID with ACCEPT, REJECT, ALTERNATIVE, or BLOCKED and evidence. Fix accepted issues, including proven 設計書 errors, and rerun focused tests. design_changes contains only 設計書 files you edited in this phase. If there are no findings, state NO FINDINGS TO REBUT. Do not claim Verification.",
        "verification": "Antigravity: independently check every finding and Codex response against current code, diff, tests, and each 設計書 correction record. Reassess whether declared coordinator checks cover acceptance criteria. Do not edit any project file. Use file-reading tools plus session-allowed terminal commands only. If a needed command is denied, report NOT RUN. Return one result per finding ID and one design_reviews item per corrected 設計書. Set verified only when findings and design corrections are closed and required checks actually ran. Mark unrun checks not_run.",
    }
    return common + instructions[phase]


def write_report(run_dir: Path, worktree: Path, task: str, history: list[dict], status: str) -> Path:
    report = worktree / "audit" / "handoffs" / f"{run_dir.name}.md"
    report.parent.mkdir(parents=True, exist_ok=True)
    source = json.loads((run_dir / "source.json").read_text(encoding="utf-8"))
    lines = [f"# Agent handoff — {run_dir.name}", "", f"- Task: {task}", f"- Status: `{status}`",
             f"- Worktree: `{worktree}`", f"- Branch: `{git(worktree, 'branch', '--show-current')}`", "",
             f"- Base HEAD: `{source['base_head']}`", "- Pre-existing changes copied from source:",
             *[f"  - `{p}`" for p in source["preexisting_changes_copied"]], "",
             f"- Allowed paths: `{json.loads((run_dir / 'scope.json').read_text(encoding='utf-8'))}`",
             f"- Coordinator checks: `{json.loads((run_dir / 'checks.json').read_text(encoding='utf-8'))}`", "",
             "Reports below are CLI outputs. Check the run logs for process evidence.", ""]
    tracking = design_tracking(run_dir)
    if tracking:
        lines.extend([f"- 設計書 correction review: [review/sekkeisho/{run_dir.name}.md](../../review/sekkeisho/{run_dir.name}.md)", ""])
        for rel, item in sorted(tracking.items()):
            change = item["change"]
            lines.append(f"- `{rel}`: {change['old_version']} → {change['new_version']}; review `{item['review_status']}`; {change['reason']}")
        lines.append("")
    names = {"implementation": "Codex — Proposal / Implementation", "challenge": "Antigravity — Challenge",
             "rebuttal": "Codex — Rebuttal", "verification": "Antigravity — Verification"}
    for item in history:
        lines.extend([f"## {names[item['phase']]} (round {item['round']})", "", "```json",
                      json.dumps(item["data"], ensure_ascii=False, indent=2), "```", ""])
    checks_path = run_dir / "checks-result.json"
    if checks_path.exists():
        lines.extend(["## Coordinator checks", "", "```json",
                      checks_path.read_text(encoding="utf-8"), "```", ""])
    report.write_text("\n".join(lines), encoding="utf-8")
    return report


def latest(history: list[dict], phase: str) -> dict:
    for item in reversed(history):
        if item["phase"] == phase:
            return item["data"]
    raise ValueError(f"No prior {phase} result")


def binaries() -> tuple[str, str]:
    codex_bin = shutil.which("codex.cmd" if sys.platform == "win32" else "codex")
    agy_bin = shutil.which("agy")
    if not codex_bin or not agy_bin:
        raise RuntimeError("Both codex and agy CLIs must be on PATH")
    return codex_bin, agy_bin


def drive(task: str, worktree: Path, run_dir: Path, history: list[dict], max_rounds: int) -> int:
    codex_bin, agy_bin = binaries()
    run_id = run_dir.name
    status = "AWAITING CHALLENGE"
    start_round = max((item["round"] for item in history), default=0) + 1
    try:
        for round_no in range(start_round, start_round + max_rounds):
            for phase in ["implementation", "challenge", "rebuttal", "verification"]:
                check_governance(worktree, run_dir)
                check_scope(worktree, run_dir)
                print(f"[{run_id}] round {round_no}: {phase}", flush=True)
                data = invoke(phase, prompt_for(phase, task, history, worktree, run_dir), worktree,
                              run_dir, codex_bin, agy_bin, len(history) + 1)
                check_governance(worktree, run_dir)
                check_scope(worktree, run_dir)
                history.append({"round": round_no, "phase": phase, "data": data})
                if phase in {"implementation", "rebuttal"}:
                    audit_design_changes(worktree, run_dir, data)
                elif phase == "verification" and data["status"] != "blocked" and not data["decision_request"]:
                    design_closed = audit_design_reviews(worktree, run_dir, data)
                if data["decision_request"] or data["status"] == "blocked":
                    status = "NEEDS_USER" if data["decision_request"] else "BLOCKED"
                    if data["decision_request"]:
                        print(f"Question for user: {data['decision_request']}", flush=True)
                    return 2
                if phase == "challenge":
                    previous = next((item["data"] for item in reversed(history[:-1])
                                     if item["phase"] == "verification"), None)
                    if previous:
                        unresolved = {item["id"] for item in previous["results"]
                                      if item["status"] != "verified_closed"}
                        current_ids = {item["id"] for item in data["findings"]}
                        if not unresolved.issubset(current_ids):
                            raise ValueError(f"Challenge dropped unresolved finding IDs: {sorted(unresolved - current_ids)}")
                    status = "AWAITING REBUTTAL"
                elif phase == "rebuttal":
                    expected = {f["id"] for f in latest(history, "challenge")["findings"]}
                    actual = {r.get("id") for r in data["responses"]}
                    if expected != actual or len(actual) != len(data["responses"]):
                        raise ValueError(f"Rebuttal must answer every finding: expected {expected}, got {actual}")
                    status = "AWAITING VERIFICATION"
                elif phase == "verification":
                    findings = {f["id"]: f for f in latest(history, "challenge")["findings"]}
                    results = {r.get("id"): r for r in data["results"]}
                    if set(findings) != set(results) or len(results) != len(data["results"]):
                        raise ValueError("Verification results must match every Challenge finding once")
                    if data["status"] == "verified":
                        if not all(r["status"] == "verified_closed" for r in results.values()):
                            raise ValueError("Verification claimed verified with unclosed findings")
                        if not data["tests"] or not data["evidence"].strip():
                            raise ValueError("Verification needs concrete test and review evidence")
                        if not design_closed:
                            raise ValueError("Verification claimed verified with unclosed 設計書 corrections")
                        if not run_checks(worktree, run_dir):
                            status = "OPEN" if json.loads((run_dir / "checks.json").read_text(encoding="utf-8")) else "NOT_RUN"
                            return 3
                        check_governance(worktree, run_dir)
                        check_scope(worktree, run_dir)
                        status = "VERIFIED"
                        return 0
                    status = "OPEN" if data["status"] == "open" else "NOT_RUN"
            # Codex handles open findings again; Antigravity checks the new state.
        return 3
    except Exception:
        status = "ERROR"
        raise
    finally:
        (run_dir / "state.json").write_text(json.dumps({"status": status, "task": task, "history": history}, ensure_ascii=False, indent=2), encoding="utf-8")
        report = write_report(run_dir, worktree, task, history, status)
        design_report = worktree / "review" / "sekkeisho" / f"{run_dir.name}.md"
        design_line = f"\n設計書 review: {design_report}" if design_report.exists() else ""
        corrections = design_tracking(run_dir)
        correction_lines = "".join(
            f"\n設計書 corrected: {rel} {item['change']['old_version']} -> {item['change']['new_version']} (review: {item['review_status']})"
            for rel, item in sorted(corrections.items())
        )
        print(f"Status: {status}\nWorktree: {worktree}\nReport: {report}{design_line}{correction_lines}\nRun logs: {run_dir}", flush=True)


def run(args: argparse.Namespace) -> int:
    task = args.task or Path(args.task_file).read_text(encoding="utf-8").strip()
    if not task:
        raise ValueError("Task is empty")
    if not SLUG.fullmatch(args.slug):
        raise ValueError("Slug must be 2-40 lowercase letters, digits, - or _")
    allowed = validate_scope(getattr(args, "allow_path", None) or [])
    checks = getattr(args, "check_command", None) or []
    binaries()
    git(ROOT, "rev-parse", "--show-toplevel")
    paths, skipped = changed_paths(ROOT)  # fail before creating a branch if the source cannot be overlaid
    run_id = f"{datetime.now():%Y%m%d-%H%M%S}-{args.slug}-{uuid.uuid4().hex[:6]}"
    branch = f"agents/{run_id}"
    worktree = ROOT.parent / f"{ROOT.name}-agent-worktrees" / run_id
    run_dir = ROOT / "_work" / "agent-runs" / run_id
    run_dir.mkdir(parents=True, exist_ok=False)
    git(ROOT, "worktree", "add", "-b", branch, str(worktree), "HEAD")
    overlay_changes(ROOT, worktree)
    (run_dir / "scope.json").write_text(json.dumps(allowed, ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "checks.json").write_text(json.dumps(checks, ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "project-baseline.json").write_text(json.dumps(inventory(worktree), ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "governance-baseline.json").write_text(json.dumps(governance_snapshot(worktree), ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "design-baseline.json").write_text(json.dumps(design_snapshot(worktree), ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "source.json").write_text(json.dumps({"task": task, "branch": branch, "worktree": str(worktree),
                                                       "base_head": git(ROOT, "rev-parse", "HEAD"),
                                                       "preexisting_changes_copied": paths, "skipped": skipped},
                                                      ensure_ascii=False, indent=2), encoding="utf-8")
    return drive(task, worktree, run_dir, [], args.max_rounds)


def resume(args: argparse.Namespace) -> int:
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", args.resume_run):
        raise ValueError("Invalid run ID")
    run_dir = ROOT / "_work" / "agent-runs" / args.resume_run
    source = json.loads((run_dir / "source.json").read_text(encoding="utf-8"))
    state = json.loads((run_dir / "state.json").read_text(encoding="utf-8"))
    if state["status"] not in {"NEEDS_USER", "BLOCKED", "OPEN", "NOT_RUN"}:
        raise ValueError(f"Run status {state['status']} cannot resume automatically; inspect it or start a new task")
    if state["status"] == "NEEDS_USER" and not args.decision:
        raise ValueError("This run needs --decision with the user's actual decision")
    if state["status"] != "NEEDS_USER" and args.decision:
        raise ValueError("--decision is only valid for a NEEDS_USER run")
    worktree = Path(source["worktree"]).resolve()
    expected_root = (ROOT.parent / f"{ROOT.name}-agent-worktrees").resolve()
    if not worktree.is_relative_to(expected_root) or not worktree.is_dir():
        raise RuntimeError("Saved worktree is missing or outside the expected directory")
    if git(worktree, "branch", "--show-current") != source["branch"]:
        raise RuntimeError("Worktree branch changed; manual review required")
    if git(worktree, "rev-parse", "HEAD") != source["base_head"]:
        raise RuntimeError("Worktree HEAD changed; manual review required")
    check_governance(worktree, run_dir)
    check_scope(worktree, run_dir)
    task = state.get("task", source["task"])
    if args.decision:
        task += f"\n\nUser decision for this continuation: {args.decision}"
    old_report = worktree / "audit" / "handoffs" / f"{run_dir.name}.md"
    if old_report.exists():
        backup = run_dir / f"report-before-resume-{datetime.now():%Y%m%d-%H%M%S}.md"
        shutil.copy2(old_report, backup)
    return drive(task, worktree, run_dir, state["history"], args.max_rounds)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--slug", help="Short task ID, e.g. todo-crud")
    parser.add_argument("--resume-run", help="Existing run ID to continue on the same worktree")
    parser.add_argument("--decision", help="User's actual decision for a blocked run")
    parser.add_argument("--allow-path", action="append", help="File or directory prefix ending in / that this task may edit; repeat")
    parser.add_argument("--check-command", action="append", help="Coordinator-run test command, without shell syntax; repeat")
    task_group = parser.add_mutually_exclusive_group()
    task_group.add_argument("--task")
    task_group.add_argument("--task-file")
    parser.add_argument("--max-rounds", type=int, default=2)
    args = parser.parse_args()
    if args.max_rounds < 1 or args.max_rounds > 5:
        parser.error("--max-rounds must be between 1 and 5")
    if args.resume_run:
        if args.slug or args.task or args.task_file or args.allow_path or args.check_command:
            parser.error("--resume-run cannot be combined with task/scope/check options")
    elif not args.slug or not (args.task or args.task_file) or args.decision or not args.allow_path:
        parser.error("New runs need --slug, --task/--task-file and --allow-path; --decision is for resume only")
    try:
        return resume(args) if args.resume_run else run(args)
    except (OSError, RuntimeError, ValueError, KeyError, subprocess.TimeoutExpired) as exc:
        print(f"Orchestrator stopped: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
