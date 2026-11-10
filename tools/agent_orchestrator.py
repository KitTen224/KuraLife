"""Run Codex and Antigravity sequentially in one task worktree.

Only Git and Python's standard library are required. The coordinator never
commits, merges, pushes, or deploys. Optional cleanup removes only registered
agent worktrees that are unchanged from their run baseline.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import queue
import re
import shlex
import shutil
import subprocess
import sys
import threading
import time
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
DEFAULT_PHASE_TIMEOUTS = {
    "implementation": 300,
    "challenge": 300,
    "rebuttal": 300,
    "verification": 300,
    "check": 600,
}
DEFAULT_HEARTBEAT_SECONDS = 15
DEFAULT_CODEX_SANDBOX = "workspace-write"
CODEX_SANDBOX_CHOICES = ("workspace-write", "danger-full-access")


def _terminate_process(process: subprocess.Popen[str]) -> None:
    """Stop only the timed-out child process and its descendants."""
    if process.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(["taskkill", "/PID", str(process.pid), "/T", "/F"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    else:
        process.terminate()


def streamed_command(args: list[str], cwd: Path, *, input_text: str | None,
                     timeout: int, heartbeat: int, log_path: Path,
                     display_label: str) -> subprocess.CompletedProcess[str]:
    """Run a child with live logs, a heartbeat, and a hard timeout."""
    process = subprocess.Popen(args, cwd=cwd, stdin=subprocess.PIPE,
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                               text=True, encoding="utf-8", errors="replace",
                               bufsize=1)
    if input_text is not None and process.stdin is not None:
        process.stdin.write(input_text)
        process.stdin.close()
    elif process.stdin is not None:
        process.stdin.close()

    events: queue.Queue[tuple[str, str | None]] = queue.Queue()
    stdout_chunks: list[str] = []
    stderr_chunks: list[str] = []

    def pump(name: str, stream: object) -> None:
        try:
            for line in stream:  # type: ignore[union-attr]
                events.put((name, line))
        finally:
            stream.close()  # type: ignore[union-attr]
            events.put((name, None))

    threads = [threading.Thread(target=pump, args=("stdout", process.stdout), daemon=True),
               threading.Thread(target=pump, args=("stderr", process.stderr), daemon=True)]
    for thread in threads:
        thread.start()

    started = time.monotonic()
    completed_streams = 0
    log_path.parent.mkdir(parents=True, exist_ok=True)
    with log_path.open("w", encoding="utf-8") as live_log:
        while completed_streams < 2:
            elapsed = time.monotonic() - started
            if elapsed >= timeout:
                _terminate_process(process)
                process.wait(timeout=10)
                raise subprocess.TimeoutExpired(args, timeout,
                                                output="".join(stdout_chunks),
                                                stderr="".join(stderr_chunks))
            try:
                name, line = events.get(timeout=min(heartbeat, max(0.1, timeout - elapsed)))
            except queue.Empty:
                if process.poll() is None:
                    print(f"[{display_label}] still running ({int(time.monotonic() - started)}s)", flush=True)
                continue
            if line is None:
                completed_streams += 1
                continue
            if name == "stdout":
                stdout_chunks.append(line)
            else:
                stderr_chunks.append(line)
            live_log.write(f"[{name}] {line}")
            live_log.flush()
            visible = line.rstrip()
            if len(visible) > 2000:
                visible = visible[:2000] + " ... [truncated]"
            if visible:
                print(f"[{display_label}/{name}] {visible}", flush=True)
    process.wait(timeout=10)
    for thread in threads:
        thread.join(timeout=1)
    return subprocess.CompletedProcess(args, process.returncode,
                                       "".join(stdout_chunks), "".join(stderr_chunks))


def command(args: list[str], cwd: Path, *, input_text: str | None = None,
            timeout: int = 3600, stream_to: Path | None = None,
            heartbeat: int = DEFAULT_HEARTBEAT_SECONDS,
            display_label: str = "command") -> subprocess.CompletedProcess[str]:
    if stream_to is not None:
        return streamed_command(args, cwd, input_text=input_text, timeout=timeout,
                                heartbeat=heartbeat, log_path=stream_to,
                                display_label=display_label)
    return subprocess.run(args, cwd=cwd, input=input_text, capture_output=True,
                          text=True, encoding="utf-8", errors="replace", timeout=timeout)


def git(cwd: Path, *args: str) -> str:
    result = command(["git", *args], cwd)
    if result.returncode:
        raise RuntimeError(f"git {' '.join(args)} failed: {result.stderr.strip()}")
    return result.stdout.strip()


def registered_worktrees(root: Path) -> set[Path]:
    """Return Git-registered worktrees, excluding no path by naming alone."""
    records: set[Path] = set()
    current: Path | None = None
    for line in git(root, "worktree", "list", "--porcelain").splitlines():
        if line.startswith("worktree "):
            current = Path(line.removeprefix("worktree ")).resolve()
            records.add(current)
    return records


def project_unchanged_since_baseline(worktree: Path, run_dir: Path) -> bool:
    baseline_path = run_dir / "project-baseline.json"
    if not baseline_path.exists() or not worktree.is_dir():
        return False
    baseline = json.loads(baseline_path.read_text(encoding="utf-8"))
    current = inventory(worktree)
    for rel in (f"audit/handoffs/{run_dir.name}.md", f"review/sekkeisho/{run_dir.name}.md"):
        baseline.pop(rel, None)
        current.pop(rel, None)
    return current == baseline


def cleanup_candidates(root: Path, *, include_no_state: bool = False) -> list[dict[str, str]]:
    """Find agent worktrees safe to remove without discarding agent changes."""
    expected_root = (root.parent / f"{root.name}-agent-worktrees").resolve()
    registered = registered_worktrees(root)
    candidates: list[dict[str, str]] = []
    run_root = root / "_work" / "agent-runs"
    if not run_root.is_dir():
        return candidates
    for run_dir in sorted(p for p in run_root.iterdir() if p.is_dir()):
        source_path = run_dir / "source.json"
        if not source_path.exists():
            continue
        source = json.loads(source_path.read_text(encoding="utf-8"))
        worktree = Path(source.get("worktree", "")).resolve()
        if not worktree.is_relative_to(expected_root) or worktree not in registered:
            continue
        state_path = run_dir / "state.json"
        status = "NO_STATE"
        if state_path.exists():
            status = str(json.loads(state_path.read_text(encoding="utf-8")).get("status", "UNKNOWN"))
        allowed_statuses = {"ERROR", "TIMEOUT"}
        if include_no_state:
            allowed_statuses.add("NO_STATE")
        if status not in allowed_statuses or not project_unchanged_since_baseline(worktree, run_dir):
            continue
        candidates.append({"run": run_dir.name, "status": status, "worktree": str(worktree)})
    return candidates


def empty_orphan_directories(root: Path) -> list[Path]:
    """Find empty nested worktree-root leftovers without touching non-empty data."""
    expected_root = (root.parent / f"{root.name}-agent-worktrees").resolve()
    if not expected_root.is_dir():
        return []
    return sorted(path for path in expected_root.iterdir()
                  if path.is_dir() and path.name.endswith("-agent-worktrees")
                  and not any(path.iterdir()))


def cleanup_worktrees(root: Path, *, remove: bool, include_no_state: bool = False) -> list[dict[str, str]]:
    candidates = cleanup_candidates(root, include_no_state=include_no_state)
    orphans = empty_orphan_directories(root)
    if not candidates and not orphans:
        print("No safe agent worktrees found for cleanup.", flush=True)
        return candidates
    for item in candidates:
        if remove:
            git(root, "worktree", "remove", "--force", item["worktree"])
            print(f"Removed safe worktree: {item['run']}", flush=True)
        else:
            print(f"Safe cleanup candidate: {item['run']} [{item['status']}] {item['worktree']}", flush=True)
    for orphan in orphans:
        if remove:
            orphan.rmdir()
            print(f"Removed empty orphan directory: {orphan}", flush=True)
        else:
            print(f"Safe empty-directory candidate: {orphan}", flush=True)
    return candidates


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
        name = Path(path).name.lower()
        if (name.startswith(".env") and name != ".env.example") or name in SECRET_NAMES:
            raise RuntimeError(f"Refusing to copy a secret-like file into the worktree: {path}")
        if code not in {"??", " M", "M ", "MM", "A ", "AM"}:
            raise RuntimeError(f"Unsupported existing Git change {code}: {path}")
        paths.append(path)
    return paths, list(dict.fromkeys(skipped))


def overlay_changes(root: Path, worktree: Path, overlay_paths: list[str] | None = None) -> tuple[list[str], list[str], list[str]]:
    paths, skipped = changed_paths(root)
    if overlay_paths is None:
        selected = paths
    else:
        selected = [rel for rel in paths
                    if allowed_path(rel, overlay_paths)
                    or rel in CONTROL_FILES
                    or Path(rel).name in CONTROL_NAMES]
    omitted = [rel for rel in paths if rel not in selected]
    for rel in selected:
        source = (root / rel).resolve()
        target = (worktree / rel).resolve()
        if not source.is_relative_to(root.resolve()) or not target.is_relative_to(worktree.resolve()):
            raise RuntimeError(f"Path escapes worktree: {rel}")
        if not source.is_file() or (root / rel).is_symlink():
            raise RuntimeError(f"Cannot safely overlay: {rel}")
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
    return selected, skipped, omitted


def inventory(worktree: Path) -> dict[str, str]:
    """Hash project files so review turns can prove they were read-only."""
    raw = subprocess.run(["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
                         cwd=worktree, capture_output=True, check=True).stdout
    result: dict[str, str] = {}
    resolved_worktree = worktree.resolve()
    for rel in filter(None, raw.decode("utf-8", "replace").split("\0")):
        if rel.replace("\\", "/").startswith(SKIP_PREFIXES):
            continue
        raw_path = worktree / rel
        if raw_path.is_symlink():
            result[rel] = "SYMLINK:" + raw_path.readlink().as_posix()
            continue
        path = raw_path.resolve()
        if path.is_file() and path.is_relative_to(resolved_worktree):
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


def run_checks(worktree: Path, run_dir: Path, *, timeout: int = DEFAULT_PHASE_TIMEOUTS["check"],
               heartbeat: int = DEFAULT_HEARTBEAT_SECONDS) -> bool:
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
        prefix = f"check-{number:02d}"
        proc = command(args, worktree, timeout=timeout,
                       stream_to=run_dir / f"{prefix}-live.log",
                       heartbeat=heartbeat, display_label=f"{run_dir.name}/{prefix}")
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
    """Grant session-only read access for the unsandboxed, plan-mode reviewer."""
    settings = {"permissions": {
        "allow": [
            "read_file(*)",
        ],
        "deny": [
            "write_file(*)", "edit_file(*)", "command(*)",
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


def invoke(phase: str, prompt: str, worktree: Path, run_dir: Path, codex_bin: str,
           agy_bin: str, number: int, *, timeout: int | None = None,
           heartbeat: int = DEFAULT_HEARTBEAT_SECONDS,
           reasoning_effort: str | None = None,
           codex_sandbox: str = DEFAULT_CODEX_SANDBOX) -> dict:
    prefix = f"{number:02d}-{phase}"
    phase_timeout = timeout or DEFAULT_PHASE_TIMEOUTS[phase]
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
        args = [codex_bin]
        if reasoning_effort:
            args.extend(["-c", f"model_reasoning_effort={reasoning_effort}"])
        args.extend(["exec", "-C", str(worktree), "--sandbox", codex_sandbox, "--json",
                "--output-schema", str(schema_path), "-o", str(result_path), "-"]
        )
        proc = command(args, worktree, input_text=prompt, timeout=phase_timeout,
                       stream_to=run_dir / f"{prefix}-live.log", heartbeat=heartbeat,
                       display_label=f"{run_dir.name}/{prefix}")
        raw = result_path.read_text(encoding="utf-8") if result_path.exists() else proc.stdout
    else:
        args = [agy_bin, "--print", prompt, "--mode", "plan", "--output-format", "json", "--print-timeout", f"{phase_timeout}s",
                "--json-schema", str(schema_path), "--settings", str(review_settings(run_dir))]
        proc = command(args, worktree, timeout=phase_timeout,
                       stream_to=run_dir / f"{prefix}-live.log", heartbeat=heartbeat,
                       display_label=f"{run_dir.name}/{prefix}")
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
    prior = prompt_history(history)
    allowed = json.loads((run_dir / "scope.json").read_text(encoding="utf-8"))
    checks = json.loads((run_dir / "checks.json").read_text(encoding="utf-8"))
    current_findings = latest(history, "challenge").get("findings", []) if phase in {"rebuttal", "verification"} else []
    precheck_path = run_dir / "checks-result.json"
    prechecks = (json.loads(precheck_path.read_text(encoding="utf-8"))
                 if phase == "verification" and precheck_path.exists() else [])
    check_evidence = [{"argv": record["argv"], "exit_code": record["exit_code"]}
                      for record in prechecks]
    common = (f"Task: {task}\nWorktree: {worktree}\n"
              f"Declared editable paths: {json.dumps(allowed, ensure_ascii=False)}\n"
              f"Coordinator checks after Verification: {json.dumps(checks, ensure_ascii=False)}\n"
              f"Coordinator pre-Verification check exit codes: {json.dumps(check_evidence, ensure_ascii=False)}\n"
              "Focus strictly on the declared editable paths and task scope. "
              "Read only the specific files, modules, and relevant 設計書 sections needed for this task; do not perform repo-wide audits or read unrelated files. "
              "Use only this worktree. The coordinator writes the handoff; do not write it yourself. "
              "You are already inside the coordinator; do not launch tools/agent_orchestrator.py again. "
              "Do not commit, push, merge, deploy, reset, delete, or edit outside task scope. "
              "If a user decision blocks this task, set status blocked and decision_request to one precise question. "
              "Report only work actually done. Return one JSON object matching the supplied schema, no markdown. "
              f"Current Challenge findings for this phase (answer only these IDs; if empty, return responses/results as empty arrays): {json.dumps(current_findings, ensure_ascii=False)}\n"
              "If an existing 設計書 Markdown is demonstrably wrong, missing a source-confirmed rule, or ambiguous in a way that affects implementation, correct it in this task, increase frontmatter/table version, add a dated 改訂履歴 row, and report each changed document in design_changes with old/new text, source evidence and impact. "
              "Never treat your new code alone as design authority; ask the user for an unresolved product/contract decision. "
              f"Design review record (when created): review/sekkeisho/{worktree.name}.md. "
              "Use empty arrays for fields not relevant to this phase.\n"
              f"Previous phase results: {prior}\n")
    instructions = {
        "implementation": "Codex: propose from exact 設計書 path/version/section, implement this scoped task, run focused tests. Put source citations, diff summary, and test evidence in evidence/tests. design_changes contains only 設計書 files you edited in this phase. If no code can safely begin, block.",
        "challenge": "Antigravity: independently review code, tests, and any 設計書 correction record against higher-priority sources within the declared task scope. Do not edit any project file. Use file-reading tools only; do not invoke the command tool. If the implementation is correct, well-tested, and adheres to design, return empty findings ([]) — do not force artificial findings. Mark any check you cannot observe as NOT RUN. If genuine issues exist, give concrete finding IDs, severity, location, evidence, and expected behavior.",
        "rebuttal": "Codex: answer every Challenge finding ID with ACCEPT, REJECT, ALTERNATIVE, or BLOCKED and evidence. Fix accepted issues, including proven 設計書 errors, and rerun focused tests. design_changes contains only 設計書 files you edited in this phase. If there are no findings, state NO FINDINGS TO REBUT. Do not claim Verification.",
        "verification": "Antigravity: independently check every finding and Codex response against current code, diff, tests, and each 設計書 correction record. Reassess whether declared coordinator checks cover acceptance criteria. Do not edit any project file. Use file-reading tools only; do not invoke the command tool. The coordinator runs declared checks after Verification. Return one result per finding ID and one design_reviews item per corrected 設計書. Set verified only when findings and design corrections are closed and the available evidence supports required checks; mark unrun checks not_run.",
    }
    return common + instructions[phase]


def write_report(run_dir: Path, worktree: Path, task: str, history: list[dict], status: str) -> Path:
    report = worktree / "audit" / "handoffs" / f"{run_dir.name}.md"
    report.parent.mkdir(parents=True, exist_ok=True)
    source = json.loads((run_dir / "source.json").read_text(encoding="utf-8"))
    docker_status = "explicitly allowed (--allow-docker)" if source.get("allow_docker") else f"standard sandbox ({source.get('sandbox', DEFAULT_CODEX_SANDBOX)})"
    lines = [f"# Agent handoff — {run_dir.name}", "", f"- Task: {task}", f"- Status: `{status}`",
             f"- Mode: `{source.get('mode', 'reviewed')}`",
             f"- Docker access: `{docker_status}`",
             f"- Worktree: `{worktree}`", f"- Branch: `{git(worktree, 'branch', '--show-current')}`", "",
             f"- Base HEAD: `{source['base_head']}`", "- Pre-existing changes copied from source:",
             *[f"  - `{p}`" for p in source["preexisting_changes_copied"]], "",
             f"- Overlay mode: `{source.get('overlay_mode', 'all')}`",
             "- Pre-existing changes not overlaid:",
             *[f"  - `{p}`" for p in source.get("preexisting_changes_not_overlaid", [])], "",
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


def validate_challenge_continuity(history: list[dict], challenge: dict, round_no: int) -> None:
    """Keep unresolved findings traceable, while allowing implementation to close them."""
    verification_index = next((index for index in range(len(history) - 1, -1, -1)
                               if history[index]["phase"] == "verification"), None)
    if verification_index is None:
        return
    previous = history[verification_index]["data"]
    unresolved = {item["id"] for item in previous["results"]
                  if item["status"] != "verified_closed"}
    current_ids = {item["id"] for item in challenge["findings"]}
    resolved_by_implementation = {
        result["id"]
        for item in history[verification_index + 1:]
        if item["phase"] == "implementation"
        for result in item["data"].get("results", [])
        if result.get("status") == "verified_closed"
    }
    missing = unresolved - current_ids - resolved_by_implementation
    if missing:
        raise ValueError(f"Challenge dropped unresolved finding IDs: {sorted(missing)}")


def prompt_history(history: list[dict], *, limit: int = 18000) -> str:
    """Keep inter-phase context useful without exceeding Windows CLI limits."""
    fields = ("summary", "status", "evidence", "tests", "decision_request",
              "findings", "responses", "results", "design_changes", "design_reviews")
    compact = []
    for item in history:
        data = {}
        for key in fields:
            if key not in item["data"]:
                continue
            value = item["data"][key]
            if isinstance(value, str):
                value = value[:1800]
            elif isinstance(value, list):
                value = value[:12]
                value = [entry if not isinstance(entry, dict) else {
                    key2: (value2[:1200] if isinstance(value2, str) else value2)
                    for key2, value2 in entry.items()
                } for entry in value]
            data[key] = value
        compact.append({"round": item["round"], "phase": item["phase"], "data": data})
    serialized = json.dumps(compact, ensure_ascii=False, indent=2)
    if len(serialized) <= limit:
        return serialized
    return serialized[-limit:]


def binaries() -> tuple[str, str]:
    codex_bin = shutil.which("codex.cmd" if sys.platform == "win32" else "codex")
    agy_bin = shutil.which("agy")
    if not codex_bin or not agy_bin:
        raise RuntimeError("Both codex and agy CLIs must be on PATH")
    return codex_bin, agy_bin


def runtime_options(args: argparse.Namespace) -> tuple[dict[str, int], int, str | None]:
    names = ("implementation", "challenge", "rebuttal", "verification", "check")
    timeouts = {}
    for name in names:
        value = getattr(args, f"{name}_timeout", DEFAULT_PHASE_TIMEOUTS[name])
        if value < 1:
            raise ValueError(f"{name}_timeout must be positive")
        timeouts[name] = value
    heartbeat = getattr(args, "heartbeat", DEFAULT_HEARTBEAT_SECONDS)
    if heartbeat < 1:
        raise ValueError("heartbeat must be positive")
    return timeouts, heartbeat, getattr(args, "reasoning_effort", None)


def codex_sandbox_option(args: argparse.Namespace) -> str:
    if getattr(args, "allow_docker", False):
        return "danger-full-access"
    value = getattr(args, "codex_sandbox", DEFAULT_CODEX_SANDBOX)
    if value not in CODEX_SANDBOX_CHOICES:
        raise ValueError(f"codex_sandbox must be one of {CODEX_SANDBOX_CHOICES}")
    return value


def overlay_scope(allowed: list[str], requested: list[str], overlay_all: bool) -> list[str] | None:
    """Combine editable task scope with extra read-only source paths for overlay."""
    if overlay_all:
        return None
    extras = validate_scope(requested) if requested else []
    return list(dict.fromkeys([*allowed, *extras]))


def drive(task: str, worktree: Path, run_dir: Path, history: list[dict], max_rounds: int,
          *, phase_timeouts: dict[str, int] | None = None,
          heartbeat: int = DEFAULT_HEARTBEAT_SECONDS,
          reasoning_effort: str | None = None,
          codex_sandbox: str = DEFAULT_CODEX_SANDBOX,
          mode: str = "reviewed") -> int:
    codex_bin, agy_bin = binaries()
    phase_timeouts = {**DEFAULT_PHASE_TIMEOUTS, **(phase_timeouts or {})}
    run_id = run_dir.name
    status = "AWAITING CHALLENGE" if mode == "reviewed" else "AWAITING CHECKS"
    start_round = max((item["round"] for item in history), default=0) + 1
    try:
        if mode == "fast":
            check_governance(worktree, run_dir)
            check_scope(worktree, run_dir)
            print(f"[{run_id}] round {start_round}: implementation (fast mode)", flush=True)
            data = invoke("implementation", prompt_for("implementation", task, history, worktree, run_dir),
                          worktree, run_dir, codex_bin, agy_bin, len(history) + 1,
                          timeout=phase_timeouts["implementation"], heartbeat=heartbeat,
                          reasoning_effort=reasoning_effort,
                          codex_sandbox=codex_sandbox)
            check_governance(worktree, run_dir)
            check_scope(worktree, run_dir)
            history.append({"round": start_round, "phase": "implementation", "data": data})
            audit_design_changes(worktree, run_dir, data)
            if data["decision_request"] or data["status"] == "blocked":
                status = "NEEDS_USER" if data["decision_request"] else "BLOCKED"
                if data["decision_request"]:
                    print(f"Question for user: {data['decision_request']}", flush=True)
                return 2
            if not run_checks(worktree, run_dir, timeout=phase_timeouts["check"], heartbeat=heartbeat):
                status = "OPEN" if json.loads((run_dir / "checks.json").read_text(encoding="utf-8")) else "NOT_RUN"
                return 3
            check_governance(worktree, run_dir)
            check_scope(worktree, run_dir)
            status = "VERIFIED"
            return 0

        for round_no in range(start_round, start_round + max_rounds):
            for phase in ["implementation", "challenge", "rebuttal", "verification"]:
                check_governance(worktree, run_dir)
                check_scope(worktree, run_dir)
                print(f"[{run_id}] round {round_no}: {phase}", flush=True)
                if phase == "verification":
                    run_checks(worktree, run_dir, timeout=phase_timeouts["check"], heartbeat=heartbeat)
                    check_governance(worktree, run_dir)
                    check_scope(worktree, run_dir)
                data = invoke(phase, prompt_for(phase, task, history, worktree, run_dir), worktree,
                              run_dir, codex_bin, agy_bin, len(history) + 1,
                              timeout=phase_timeouts[phase], heartbeat=heartbeat,
                              reasoning_effort=reasoning_effort,
                              codex_sandbox=codex_sandbox)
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
                    validate_challenge_continuity(history[:-1], data, round_no)
                    has_findings = bool(data.get("findings"))
                    design_open = bool(design_tracking(run_dir))
                    if not has_findings and not design_open:
                        print(f"[{run_id}] round {round_no}: review PASS (no findings) -> verifying coordinator checks", flush=True)
                        if not run_checks(worktree, run_dir, timeout=phase_timeouts["check"], heartbeat=heartbeat):
                            status = "OPEN" if json.loads((run_dir / "checks.json").read_text(encoding="utf-8")) else "NOT_RUN"
                            return 3
                        check_governance(worktree, run_dir)
                        check_scope(worktree, run_dir)
                        status = "VERIFIED"
                        return 0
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
                        if not run_checks(worktree, run_dir, timeout=phase_timeouts["check"], heartbeat=heartbeat):
                            status = "OPEN" if json.loads((run_dir / "checks.json").read_text(encoding="utf-8")) else "NOT_RUN"
                            return 3
                        check_governance(worktree, run_dir)
                        check_scope(worktree, run_dir)
                        status = "VERIFIED"
                        return 0
                    status = "OPEN" if data["status"] == "open" else "NOT_RUN"
            # Codex handles open findings again; Antigravity checks the new state.
        return 3
    except subprocess.TimeoutExpired:
        status = "TIMEOUT"
        raise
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
    changed_paths(ROOT)  # fail before creating a branch if the source cannot be overlaid
    overlay_all = getattr(args, "overlay_all", False)
    requested_overlay = getattr(args, "overlay_path", None) or []
    overlay_paths = overlay_scope(allowed, requested_overlay, overlay_all)
    timeouts, heartbeat, reasoning_effort = runtime_options(args)
    codex_sandbox = codex_sandbox_option(args)
    mode = getattr(args, "mode", "reviewed")
    allow_docker = getattr(args, "allow_docker", False)
    run_id = f"{datetime.now():%Y%m%d-%H%M%S}-{args.slug}-{uuid.uuid4().hex[:6]}"
    branch = f"agents/{run_id}"
    worktree = ROOT.parent / f"{ROOT.name}-agent-worktrees" / run_id
    run_dir = ROOT / "_work" / "agent-runs" / run_id
    run_dir.mkdir(parents=True, exist_ok=False)
    git(ROOT, "worktree", "add", "-b", branch, str(worktree), "HEAD")
    paths, skipped, omitted = overlay_changes(ROOT, worktree, overlay_paths)
    (run_dir / "scope.json").write_text(json.dumps(allowed, ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "checks.json").write_text(json.dumps(checks, ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "project-baseline.json").write_text(json.dumps(inventory(worktree), ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "governance-baseline.json").write_text(json.dumps(governance_snapshot(worktree), ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "design-baseline.json").write_text(json.dumps(design_snapshot(worktree), ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "source.json").write_text(json.dumps({"task": task, "branch": branch, "worktree": str(worktree),
                                                       "base_head": git(ROOT, "rev-parse", "HEAD"),
                                                       "preexisting_changes_copied": paths, "skipped": skipped,
                                                       "preexisting_changes_not_overlaid": omitted,
                                                       "overlay_mode": "all" if overlay_paths is None else "declared",
                                                       "overlay_paths": overlay_paths,
                                                       "mode": mode,
                                                       "allow_docker": allow_docker,
                                                       "sandbox": codex_sandbox},
                                                      ensure_ascii=False, indent=2), encoding="utf-8")
    try:
        return drive(task, worktree, run_dir, [], args.max_rounds,
                     phase_timeouts=timeouts, heartbeat=heartbeat,
                     reasoning_effort=reasoning_effort,
                     codex_sandbox=codex_sandbox,
                     mode=mode)
    finally:
        if getattr(args, "cleanup_on_exit", False):
            cleanup_worktrees(ROOT, remove=True)


def resume(args: argparse.Namespace) -> int:
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", args.resume_run):
        raise ValueError("Invalid run ID")
    run_dir = ROOT / "_work" / "agent-runs" / args.resume_run
    source = json.loads((run_dir / "source.json").read_text(encoding="utf-8"))
    state = json.loads((run_dir / "state.json").read_text(encoding="utf-8"))
    if state["status"] not in {"NEEDS_USER", "BLOCKED", "OPEN", "NOT_RUN", "TIMEOUT", "ERROR"}:
        raise ValueError(f"Run status {state['status']} cannot resume automatically; inspect it or start a new task")
    resume_timeout = getattr(args, "resume_timeout", False)
    resume_error = getattr(args, "resume_error", False)
    if state["status"] == "TIMEOUT" and not resume_timeout:
        raise ValueError("Run status TIMEOUT cannot resume automatically; use --resume-timeout after explicit user approval")
    if state["status"] != "TIMEOUT" and resume_timeout:
        raise ValueError("--resume-timeout is only valid for a TIMEOUT run")
    if state["status"] == "ERROR" and not resume_error:
        raise ValueError("Run status ERROR cannot resume automatically; use --resume-error after inspecting its partial work")
    if state["status"] != "ERROR" and resume_error:
        raise ValueError("--resume-error is only valid for an ERROR run")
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
    timeouts, heartbeat, reasoning_effort = runtime_options(args)
    allow_docker = getattr(args, "allow_docker", False) or source.get("allow_docker", False)
    codex_sandbox = "danger-full-access" if allow_docker else codex_sandbox_option(args)
    mode = getattr(args, "mode", None) or source.get("mode", "reviewed")
    return drive(task, worktree, run_dir, state["history"], args.max_rounds,
                 phase_timeouts=timeouts, heartbeat=heartbeat,
                 reasoning_effort=reasoning_effort,
                 codex_sandbox=codex_sandbox,
                 mode=mode)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    cleanup_group = parser.add_mutually_exclusive_group()
    cleanup_group.add_argument("--cleanup-safe", action="store_true",
                               help="Remove only registered ERROR/TIMEOUT/NO_STATE worktrees unchanged from their baseline")
    cleanup_group.add_argument("--list-cleanup", action="store_true",
                               help="List safe cleanup candidates without removing them")
    parser.add_argument("--mode", choices=["fast", "reviewed"], default="reviewed",
                        help="Execution mode: fast (single executor) or reviewed (with independent review; early exit on clean pass)")
    parser.add_argument("--allow-docker", action="store_true",
                        help="Explicitly allow elevated sandbox for task-scoped Docker operations; recorded in audit log")
    parser.add_argument("--slug", help="Short task ID, e.g. todo-crud")
    parser.add_argument("--resume-run", help="Existing run ID to continue on the same worktree")
    parser.add_argument("--resume-timeout", action="store_true",
                        help="Explicitly resume a TIMEOUT run after inspecting its partial work")
    parser.add_argument("--resume-error", action="store_true",
                        help="Explicitly resume an ERROR run after correcting its cause")
    parser.add_argument("--decision", help="User's actual decision for a blocked run")
    parser.add_argument("--allow-path", action="append", help="File or directory prefix ending in / that this task may edit; repeat")
    parser.add_argument("--check-command", action="append", help="Coordinator-run test command, without shell syntax; repeat")
    overlay_group = parser.add_mutually_exclusive_group()
    overlay_group.add_argument("--overlay-path", action="append",
                               help="Dirty source path prefix to copy into the isolated worktree; defaults to --allow-path plus control files")
    overlay_group.add_argument("--overlay-all", action="store_true",
                               help="Copy all safe dirty source files; use only when the task needs the full dirty workspace")
    task_group = parser.add_mutually_exclusive_group()
    task_group.add_argument("--task")
    task_group.add_argument("--task-file")
    parser.add_argument("--max-rounds", type=int, default=2)
    parser.add_argument("--implementation-timeout", type=int, default=DEFAULT_PHASE_TIMEOUTS["implementation"])
    parser.add_argument("--challenge-timeout", type=int, default=DEFAULT_PHASE_TIMEOUTS["challenge"])
    parser.add_argument("--rebuttal-timeout", type=int, default=DEFAULT_PHASE_TIMEOUTS["rebuttal"])
    parser.add_argument("--verification-timeout", type=int, default=DEFAULT_PHASE_TIMEOUTS["verification"])
    parser.add_argument("--check-timeout", type=int, default=DEFAULT_PHASE_TIMEOUTS["check"])
    parser.add_argument("--heartbeat", type=int, default=DEFAULT_HEARTBEAT_SECONDS)
    parser.add_argument("--reasoning-effort", choices=["low", "medium", "high", "xhigh"],
                        help="Per-run Codex reasoning effort override; default uses config.toml")
    parser.add_argument("--codex-sandbox", choices=CODEX_SANDBOX_CHOICES,
                        default=DEFAULT_CODEX_SANDBOX,
                        help="Sandbox for Codex implementation/rebuttal; default is workspace-write")
    parser.add_argument("--cleanup-on-exit", action="store_true",
                        help="After this run, remove safe ERROR/TIMEOUT worktrees unchanged from baseline")
    args = parser.parse_args()
    if args.max_rounds < 1 or args.max_rounds > 5:
        parser.error("--max-rounds must be between 1 and 5")
    cleanup_mode = args.cleanup_safe or args.list_cleanup
    if cleanup_mode:
        if any([args.slug, args.resume_run, args.decision, args.task, args.task_file,
                args.allow_path, args.check_command, args.overlay_path, args.overlay_all,
                args.cleanup_on_exit, args.resume_timeout, args.resume_error, args.allow_docker]):
            parser.error("cleanup mode cannot be combined with a task, resume, scope, or run options")
        try:
            cleanup_worktrees(ROOT, remove=args.cleanup_safe, include_no_state=True)
            return 0
        except (OSError, RuntimeError, ValueError, KeyError, subprocess.TimeoutExpired) as exc:
            print(f"Orchestrator stopped: {exc}", file=sys.stderr)
            return 1
    if args.resume_run:
        if args.slug or args.task or args.task_file or args.allow_path or args.check_command or args.overlay_path or args.overlay_all:
            parser.error("--resume-run cannot be combined with task/scope/check options")
    elif args.resume_timeout or args.resume_error or not args.slug or not (args.task or args.task_file) or args.decision or not args.allow_path:
        parser.error("New runs need --slug, --task/--task-file and --allow-path; --decision is for resume only")
    try:
        return resume(args) if args.resume_run else run(args)
    except (OSError, RuntimeError, ValueError, KeyError, subprocess.TimeoutExpired) as exc:
        print(f"Orchestrator stopped: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
