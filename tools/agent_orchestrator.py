"""Run Codex and Antigravity sequentially in one task worktree.

Only Git and Python's standard library are required. The coordinator never
commits, merges, pushes, deploys, or removes a worktree.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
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
        if "R" in code or "C" in code or "D" in code or "U" in code or "!" in code:
            raise RuntimeError(f"Unsupported existing Git change {code}: {path}; resolve it before running")
        if path.startswith(SKIP_PREFIXES):
            skipped.append(path)
            continue
        if Path(path).name.lower().startswith(".env") or Path(path).name.lower() in SECRET_NAMES:
            raise RuntimeError(f"Refusing to copy a secret-like file into the worktree: {path}")
        if code not in {"??", " M", "M ", "MM", "A ", "AM"}:
            raise RuntimeError(f"Unsupported existing Git change {code}: {path}")
        paths.append(path)
    return paths, skipped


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
        path = (worktree / rel).resolve()
        if path.is_file() and path.is_relative_to(worktree.resolve()):
            result[rel] = hashlib.sha256(path.read_bytes()).hexdigest()
    return result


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
    }
    return {"type": "object", "properties": fields, "required": list(fields), "additionalProperties": False}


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
    for key in ("tests", "findings", "responses", "results"):
        if not isinstance(data[key], list):
            raise ValueError(f"{phase}.{key} must be a list")
    if any(not isinstance(x, str) for x in data["tests"]):
        raise ValueError(f"{phase}.tests must contain text")
    for key, fields in (("findings", ("id", "severity", "location", "evidence", "expected")),
                        ("responses", ("id", "disposition", "evidence")),
                        ("results", ("id", "status", "evidence"))):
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
    if phase == "challenge":
        ids = [f.get("id") for f in data["findings"]]
        if len(ids) != len(set(ids)) or any(not isinstance(x, str) or not x for x in ids):
            raise ValueError("Challenge finding IDs must be unique and nonempty")


def invoke(phase: str, prompt: str, worktree: Path, run_dir: Path, codex_bin: str, agy_bin: str, number: int) -> dict:
    prefix = f"{number:02d}-{phase}"
    schema_path = run_dir / f"{prefix}-schema.json"
    schema_path.write_text(json.dumps(schema(phase), ensure_ascii=False, indent=2), encoding="utf-8")
    before = inventory(worktree) if phase in {"challenge", "verification"} else None
    before_head = git(worktree, "rev-parse", "HEAD")
    before_branch = git(worktree, "branch", "--show-current")
    if phase in {"implementation", "rebuttal"}:
        result_path = run_dir / f"{prefix}-result.json"
        args = [codex_bin, "exec", "-C", str(worktree), "--sandbox", "workspace-write",
                "--output-schema", str(schema_path), "-o", str(result_path), "-"]
        proc = command(args, worktree, input_text=prompt)
        raw = result_path.read_text(encoding="utf-8") if result_path.exists() else proc.stdout
    else:
        args = [agy_bin, "--print", prompt, "--mode", "plan", "--output-format", "json", "--print-timeout", "3600s",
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
    return data


def prompt_for(phase: str, task: str, history: list[dict], worktree: Path) -> str:
    prior = json.dumps(history, ensure_ascii=False, indent=2)
    common = (f"Task: {task}\nWorktree: {worktree}\n"
              "Read AGENT.md, your role file, agent-workflow.md, relevant 設計書 and readiness gate. "
              "Use only this worktree. The coordinator writes the handoff; do not write it yourself. "
              "You are already inside the coordinator; do not launch tools/agent_orchestrator.py again. "
              "Do not commit, push, merge, deploy, reset, delete, or edit outside task scope. "
              "If a user decision blocks this task, set status blocked and decision_request to one precise question. "
              "Report only work actually done. Return one JSON object matching the supplied schema, no markdown. "
              "Use empty arrays for fields not relevant to this phase.\n"
              f"Previous phase results: {prior}\n")
    instructions = {
        "implementation": "Codex: propose from exact 設計書 path/version/section, implement this scoped task, run focused tests. Put source citations, diff summary, and test evidence in evidence/tests. If no code can safely begin, block.",
        "challenge": "Antigravity: independently review code and tests against 設計書. Do not edit any project file. Use file-reading tools plus only session-allowed terminal commands such as git status --short, git diff, git diff --check, git diff --stat and relevant test/lint commands. If a needed command is denied, report it as NOT RUN. Give concrete finding IDs, severity, location, evidence, and expected behavior. Empty findings is allowed only after a real review; explain coverage and tests.",
        "rebuttal": "Codex: answer every Challenge finding ID with ACCEPT, REJECT, ALTERNATIVE, or BLOCKED and evidence. Fix accepted issues and rerun focused tests. If there are no findings, state NO FINDINGS TO REBUT. Do not claim Verification.",
        "verification": "Antigravity: independently check every finding and Codex response against current code, diff, and tests. Do not edit any project file. Use file-reading tools plus session-allowed terminal commands only. If a needed command is denied, report NOT RUN. Return one result per finding ID. Set verified only when all blocking/major findings are closed and required checks actually ran. Mark unrun checks not_run.",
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
             "Reports below are CLI outputs. Check the run logs for process evidence.", ""]
    names = {"implementation": "Codex — Proposal / Implementation", "challenge": "Antigravity — Challenge",
             "rebuttal": "Codex — Rebuttal", "verification": "Antigravity — Verification"}
    for item in history:
        lines.extend([f"## {names[item['phase']]} (round {item['round']})", "", "```json",
                      json.dumps(item["data"], ensure_ascii=False, indent=2), "```", ""])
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
            for phase in (["implementation", "challenge", "rebuttal", "verification"] if round_no == start_round
                          else ["rebuttal", "verification"]):
                print(f"[{run_id}] round {round_no}: {phase}", flush=True)
                data = invoke(phase, prompt_for(phase, task, history, worktree), worktree,
                              run_dir, codex_bin, agy_bin, len(history) + 1)
                history.append({"round": round_no, "phase": phase, "data": data})
                if data["decision_request"] or data["status"] == "blocked":
                    status = "NEEDS_USER" if data["decision_request"] else "BLOCKED"
                    if data["decision_request"]:
                        print(f"Question for user: {data['decision_request']}", flush=True)
                    return 2
                if phase == "challenge":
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
        print(f"Status: {status}\nWorktree: {worktree}\nReport: {report}\nRun logs: {run_dir}", flush=True)


def run(args: argparse.Namespace) -> int:
    task = args.task or Path(args.task_file).read_text(encoding="utf-8").strip()
    if not task:
        raise ValueError("Task is empty")
    if not SLUG.fullmatch(args.slug):
        raise ValueError("Slug must be 2-40 lowercase letters, digits, - or _")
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
    if state["status"] == "VERIFIED":
        raise ValueError("Already VERIFIED; start a new task for more work")
    if state["status"] in {"NEEDS_USER", "BLOCKED"} and not args.decision:
        raise ValueError("This run needs --decision with the user's actual decision")
    worktree = Path(source["worktree"]).resolve()
    expected_root = (ROOT.parent / f"{ROOT.name}-agent-worktrees").resolve()
    if not worktree.is_relative_to(expected_root) or not worktree.is_dir():
        raise RuntimeError("Saved worktree is missing or outside the expected directory")
    if git(worktree, "branch", "--show-current") != source["branch"]:
        raise RuntimeError("Worktree branch changed; manual review required")
    if git(worktree, "rev-parse", "HEAD") != source["base_head"]:
        raise RuntimeError("Worktree HEAD changed; manual review required")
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
    task_group = parser.add_mutually_exclusive_group()
    task_group.add_argument("--task")
    task_group.add_argument("--task-file")
    parser.add_argument("--max-rounds", type=int, default=2)
    args = parser.parse_args()
    if args.max_rounds < 1 or args.max_rounds > 5:
        parser.error("--max-rounds must be between 1 and 5")
    if args.resume_run:
        if args.slug or args.task or args.task_file:
            parser.error("--resume-run cannot be combined with --slug/--task/--task-file")
    elif not args.slug or not (args.task or args.task_file) or args.decision:
        parser.error("New runs need --slug and --task/--task-file; --decision is for resume only")
    try:
        return resume(args) if args.resume_run else run(args)
    except (OSError, RuntimeError, ValueError, KeyError, subprocess.TimeoutExpired) as exc:
        print(f"Orchestrator stopped: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
