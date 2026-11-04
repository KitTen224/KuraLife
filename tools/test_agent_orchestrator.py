import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import agent_orchestrator as o


def shell(cwd, *args):
    subprocess.run(args, cwd=cwd, check=True, capture_output=True)


def answer(status="done", *, findings=None, responses=None, results=None):
    return {"summary": "checked", "status": status, "evidence": "local evidence",
            "tests": ["focused check passed"], "decision_request": "",
            "findings": findings or [], "responses": responses or [], "results": results or [],
            "design_changes": [], "design_reviews": []}


class OrchestratorTests(unittest.TestCase):
    def test_staged_work_artifact_removal_is_skipped(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "repo"
            (root / "_work").mkdir(parents=True)
            shell(root, "git", "init", "-b", "main")
            artifact = root / "_work" / "render.png"
            artifact.write_bytes(b"render")
            shell(root, "git", "add", "_work/render.png")
            shell(root, "git", "-c", "user.name=Test", "-c", "user.email=test@example.com",
                  "commit", "-m", "initial")
            shell(root, "git", "rm", "--cached", "_work/render.png")
            paths, skipped = o.changed_paths(root)
            self.assertEqual(paths, [])
            self.assertEqual(skipped, ["_work/render.png"])
            self.assertTrue(artifact.is_file())

    def test_protected_instruction_edit_and_nested_guide_are_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "repo"
            root.mkdir()
            shell(root, "git", "init", "-b", "main")
            guide = root / "AGENTS.md"
            guide.write_text("original", encoding="utf-8")
            shell(root, "git", "add", "AGENTS.md")
            run_dir = root / "logs"
            run_dir.mkdir()
            (run_dir / "governance-baseline.json").write_text(json.dumps(o.governance_snapshot(root)), encoding="utf-8")
            guide.write_text("weaker", encoding="utf-8")
            with self.assertRaisesRegex(RuntimeError, "protected instructions"):
                o.check_governance(root, run_dir)
            guide.write_text("original", encoding="utf-8")
            (root / "module").mkdir()
            (root / "module" / "AGENTS.md").write_text("new override", encoding="utf-8")
            with self.assertRaisesRegex(RuntimeError, "protected instructions"):
                o.check_governance(root, run_dir)

    def test_scope_rejects_unrelated_change(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "repo"
            root.mkdir()
            shell(root, "git", "init", "-b", "main")
            (root / "allowed.txt").write_text("old", encoding="utf-8")
            (root / "unrelated.txt").write_text("old", encoding="utf-8")
            shell(root, "git", "add", "allowed.txt", "unrelated.txt")
            run_dir = root / "logs"
            run_dir.mkdir()
            (run_dir / "project-baseline.json").write_text(json.dumps(o.inventory(root)), encoding="utf-8")
            (run_dir / "scope.json").write_text(json.dumps(["allowed.txt"]), encoding="utf-8")
            (root / "unrelated.txt").write_text("changed", encoding="utf-8")
            with self.assertRaisesRegex(RuntimeError, "outside declared task scope"):
                o.check_scope(root, run_dir)
            with self.assertRaisesRegex(ValueError, "protected"):
                o.validate_scope(["AGENTS.md"])

    def test_worktree_git_pointer_is_protected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "repo"
            root.mkdir()
            shell(root, "git", "init", "-b", "main")
            (root / "README.md").write_text("source", encoding="utf-8")
            shell(root, "git", "add", "README.md")
            shell(root, "git", "-c", "user.name=Test", "-c", "user.email=test@example.com",
                  "commit", "-m", "initial")
            worktree = Path(temp) / "task"
            shell(root, "git", "worktree", "add", "-b", "task", str(worktree), "HEAD")
            run_dir = root / "logs"
            run_dir.mkdir()
            baseline = o.governance_snapshot(worktree)
            self.assertIn(".git", baseline)
            baseline[".git"] = "0" * 64
            (run_dir / "governance-baseline.json").write_text(json.dumps(baseline), encoding="utf-8")
            try:
                with self.assertRaisesRegex(RuntimeError, "Git worktree pointer changed"):
                    o.check_governance(worktree, run_dir)
            finally:
                shell(root, "git", "worktree", "remove", "--force", str(worktree))

    def test_coordinator_checks_require_actual_successful_task_command(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "repo"
            root.mkdir()
            shell(root, "git", "init", "-b", "main")
            run_dir = root / "logs"
            run_dir.mkdir()
            (run_dir / "checks.json").write_text("[]", encoding="utf-8")
            self.assertFalse(o.run_checks(root, run_dir))
            (run_dir / "checks.json").write_text(json.dumps(['python -c "import sys; sys.exit(3)"']), encoding="utf-8")
            self.assertFalse(o.run_checks(root, run_dir))
            records = json.loads((run_dir / "checks-result.json").read_text(encoding="utf-8"))
            self.assertEqual(records[-1]["exit_code"], 3)

    def test_design_correction_requires_version_history_and_independent_review(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            folder = root / "sekkeisho"
            folder.mkdir()
            doc = folder / "KRL-API-001-api-design.md"
            before = ("---\ndocument_id: KRL-API-001\nversion: 0.8\nauthor: Owner\n---\n"
                      "| バージョン | 0.8 |\n## 改訂履歴\n| Version | Date | 内容 |\n"
                      "|---|---|---|\n| 0.8 | 2026/10/30 | Previous. |\nOld rule.\n")
            doc.write_text(before, encoding="utf-8")
            run_dir = root / "_work" / "agent-runs" / "test-run"
            run_dir.mkdir(parents=True)
            (run_dir / "design-baseline.json").write_text(json.dumps(o.design_snapshot(root)), encoding="utf-8")
            doc.write_text(before.replace("version: 0.8", "version: 0.9")
                           .replace("| バージョン | 0.8 |", "| バージョン | 0.9 |")
                           .replace("Old rule.", "Corrected rule.\n| 0.9 | 2026/11/04 | Fix contract. |"), encoding="utf-8")
            change = {"file": "sekkeisho/KRL-API-001-api-design.md", "section": "API-001",
                      "old_version": "0.8", "new_version": "0.9", "before": "Old rule",
                      "after": "Corrected rule", "reason": "Contract contradiction",
                      "evidence": "Confirmed source and test", "impact": "API and test"}
            data = answer()
            data["design_changes"] = [change]
            o.audit_design_changes(root, run_dir, data)
            record = root / "review" / "sekkeisho" / "test-run.md"
            self.assertIn("0.8 → 0.9", record.read_text(encoding="utf-8"))
            open_review = answer("open")
            open_review["design_reviews"] = [{"file": change["file"], "status": "open",
                                              "evidence": "Need another check"}]
            self.assertFalse(o.audit_design_reviews(root, run_dir, open_review))
            review = answer("verified")
            review["design_reviews"] = [{"file": change["file"], "status": "verified_closed",
                                         "evidence": "Compared source, version, history and code"}]
            self.assertTrue(o.audit_design_reviews(root, run_dir, review))
            self.assertIn("VERIFIED CLOSED", record.read_text(encoding="utf-8"))

    def test_design_change_without_version_bump_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            folder = root / "sekkeisho"
            folder.mkdir()
            doc = folder / "KRL-API-001-api-design.md"
            body = ("---\ndocument_id: KRL-API-001\nversion: 0.8\nauthor: Owner\n---\n"
                    "| バージョン | 0.8 |\n## 改訂履歴\n| 0.8 | 2026/10/30 | Previous. |\n")
            doc.write_text(body, encoding="utf-8")
            run_dir = root / "_work" / "agent-runs" / "test-run"
            run_dir.mkdir(parents=True)
            (run_dir / "design-baseline.json").write_text(json.dumps(o.design_snapshot(root)), encoding="utf-8")
            doc.write_text(body + "changed rule\n", encoding="utf-8")
            data = answer()
            data["design_changes"] = [{"file": "sekkeisho/KRL-API-001-api-design.md", "section": "API-001",
                                       "old_version": "0.8", "new_version": "0.8", "before": "old",
                                       "after": "changed", "reason": "error", "evidence": "test", "impact": "API"}]
            with self.assertRaisesRegex(ValueError, "not increased"):
                o.audit_design_changes(root, run_dir, data)

    def test_full_run_closes_reported_design_correction(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "repo"
            (root / "sekkeisho").mkdir(parents=True)
            shell(root, "git", "init", "-b", "main")
            body = ("---\ndocument_id: KRL-API-001\nversion: 0.8\nauthor: Owner\n---\n"
                    "| バージョン | 0.8 |\n## 改訂履歴\n| 0.8 | 2026/10/30 | Previous. |\nOld rule.\n")
            (root / "sekkeisho" / "KRL-API-001-api-design.md").write_text(body, encoding="utf-8")
            shell(root, "git", "add", "sekkeisho/KRL-API-001-api-design.md")
            shell(root, "git", "-c", "user.name=Test", "-c", "user.email=test@example.com",
                  "commit", "-m", "initial")
            rel = "sekkeisho/KRL-API-001-api-design.md"
            change = {"file": rel, "section": "API-001", "old_version": "0.8", "new_version": "0.9",
                      "before": "Old rule", "after": "Correct rule", "reason": "Confirmed contract",
                      "evidence": "Source and test", "impact": "API/test"}

            def fake_invoke(phase, prompt, worktree, run_dir, codex_bin, agy_bin, number):
                if phase == "implementation":
                    path = worktree / rel
                    path.write_text(body.replace("version: 0.8", "version: 0.9")
                                    .replace("| バージョン | 0.8 |", "| バージョン | 0.9 |")
                                    .replace("Old rule.", "Correct rule.\n| 0.9 | 2026/11/04 | Fix. |"),
                                    encoding="utf-8")
                    result = answer()
                    result["design_changes"] = [change]
                    return result
                if phase == "verification":
                    result = answer("verified")
                    result["design_reviews"] = [{"file": rel, "status": "verified_closed",
                                                 "evidence": "Checked document and test"}]
                    return result
                return answer()

            args = SimpleNamespace(slug="design-fix", task="Fix a documented contract error", task_file=None,
                                   max_rounds=1, allow_path=[rel], check_command=['python -c "print(1)"'])
            with patch.object(o, "ROOT", root), patch.object(o.shutil, "which", return_value="fake-cli"), \
                 patch.object(o, "invoke", side_effect=fake_invoke):
                self.assertEqual(o.run(args), 0)
            run_dir = next((root / "_work" / "agent-runs").iterdir())
            source = json.loads((run_dir / "source.json").read_text(encoding="utf-8"))
            worktree = Path(source["worktree"])
            report = worktree / "review" / "sekkeisho" / f"{run_dir.name}.md"
            self.assertIn("VERIFIED CLOSED", report.read_text(encoding="utf-8"))
            self.assertTrue(worktree.resolve().is_relative_to(Path(temp).resolve()))
            shell(root, "git", "worktree", "remove", "--force", str(worktree))

    def test_parses_agy_json_fence(self):
        self.assertEqual(o.parse_json('```json\n{"ok": true}\n```'), {"ok": True})

    def test_rejects_duplicate_finding_ids(self):
        finding = {"id": "C-01", "severity": "MAJOR", "location": "x:1",
                   "evidence": "reproduced", "expected": "documented result"}
        with self.assertRaisesRegex(ValueError, "unique"):
            o.validate(answer(findings=[finding, finding]), "challenge")

    def test_antigravity_edit_is_detected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "repo"
            root.mkdir()
            shell(root, "git", "init", "-b", "main")
            target = root / "code.txt"
            target.write_text("before", encoding="utf-8")
            shell(root, "git", "add", "code.txt")
            shell(root, "git", "-c", "user.name=Test", "-c", "user.email=test@example.com",
                  "commit", "-m", "initial")
            run_dir = root / "logs"
            run_dir.mkdir()
            real_command = o.command

            def fake_command(args, cwd, **kwargs):
                if args[0] == "fake-agy":
                    target.write_text("after", encoding="utf-8")
                    envelope = {"status": "SUCCESS", "structured_output": answer()}
                    return subprocess.CompletedProcess(args, 0, json.dumps(envelope), "")
                return real_command(args, cwd, **kwargs)

            with patch.object(o, "command", side_effect=fake_command):
                with self.assertRaisesRegex(RuntimeError, "changed project files"):
                    o.invoke("challenge", "review", root, run_dir, "fake-codex", "fake-agy", 1)

    def test_full_four_turn_state_and_dirty_source_overlay(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "repo"
            root.mkdir()
            shell(root, "git", "init", "-b", "main")
            (root / "AGENT.md").write_text("original\n", encoding="utf-8")
            shell(root, "git", "add", "AGENT.md")
            shell(root, "git", "-c", "user.name=Test", "-c", "user.email=test@example.com",
                  "commit", "-m", "initial")
            (root / "AGENT.md").write_text("dirty source\n", encoding="utf-8")
            (root / "GEMINI.md").write_text("new instruction\n", encoding="utf-8")
            finding = {"id": "C-01", "severity": "MAJOR", "location": "code:1",
                       "evidence": "reproduced", "expected": "fixed result"}
            sequence = [answer(), answer(findings=[finding]),
                        answer(responses=[{"id": "C-01", "disposition": "ACCEPT", "evidence": "fixed"}]),
                        answer("verified", results=[{"id": "C-01", "status": "verified_closed", "evidence": "retested"}])]
            args = SimpleNamespace(slug="small-task", task="Implement a scoped task", task_file=None,
                                   max_rounds=1, allow_path=["code.txt"], check_command=['python -c "print(1)"'])
            with patch.object(o, "ROOT", root), patch.object(o.shutil, "which", return_value="fake-cli"), \
                 patch.object(o, "invoke", side_effect=sequence) as invoke:
                self.assertEqual(o.run(args), 0)
                self.assertEqual(invoke.call_count, 4)
            runs = list((root / "_work" / "agent-runs").iterdir())
            self.assertEqual(len(runs), 1)
            source = json.loads((runs[0] / "source.json").read_text(encoding="utf-8"))
            worktree = Path(source["worktree"])
            self.assertEqual((worktree / "AGENT.md").read_text(encoding="utf-8"), "dirty source\n")
            self.assertEqual((worktree / "GEMINI.md").read_text(encoding="utf-8"), "new instruction\n")
            self.assertEqual((root / "AGENT.md").read_text(encoding="utf-8"), "dirty source\n")
            state = json.loads((runs[0] / "state.json").read_text(encoding="utf-8"))
            self.assertEqual(state["status"], "VERIFIED")
            self.assertTrue((worktree / "audit" / "handoffs" / f"{runs[0].name}.md").exists())
            self.assertTrue(worktree.resolve().is_relative_to(Path(temp).resolve()))
            shell(root, "git", "worktree", "remove", "--force", str(worktree))

    def test_user_decision_resumes_same_worktree(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "repo"
            root.mkdir()
            shell(root, "git", "init", "-b", "main")
            (root / "AGENT.md").write_text("instructions\n", encoding="utf-8")
            shell(root, "git", "add", "AGENT.md")
            shell(root, "git", "-c", "user.name=Test", "-c", "user.email=test@example.com",
                  "commit", "-m", "initial")
            blocked = answer("blocked")
            blocked["decision_request"] = "Choose A or B?"
            args = SimpleNamespace(slug="decision-task", task="Task", task_file=None,
                                   max_rounds=1, allow_path=["code.txt"], check_command=['python -c "print(1)"'])
            with patch.object(o, "ROOT", root), patch.object(o.shutil, "which", return_value="fake-cli"), \
                 patch.object(o, "invoke", return_value=blocked):
                self.assertEqual(o.run(args), 2)
            run_dir = next((root / "_work" / "agent-runs").iterdir())
            source = json.loads((run_dir / "source.json").read_text(encoding="utf-8"))
            worktree = Path(source["worktree"])
            resume_args = SimpleNamespace(resume_run=run_dir.name, decision="Choose A", max_rounds=1)
            sequence = [answer(), answer(), answer(), answer("verified")]
            with patch.object(o, "ROOT", root), patch.object(o.shutil, "which", return_value="fake-cli"), \
                 patch.object(o, "invoke", side_effect=sequence) as invoke:
                self.assertEqual(o.resume(resume_args), 0)
                self.assertIn("Choose A", invoke.call_args_list[0].args[1])
            state = json.loads((run_dir / "state.json").read_text(encoding="utf-8"))
            self.assertEqual(state["status"], "VERIFIED")
            self.assertEqual(len(state["history"]), 5)
            state["status"] = "ERROR"
            (run_dir / "state.json").write_text(json.dumps(state), encoding="utf-8")
            with patch.object(o, "ROOT", root):
                with self.assertRaisesRegex(ValueError, "cannot resume automatically"):
                    o.resume(SimpleNamespace(resume_run=run_dir.name, decision=None, max_rounds=1))
            self.assertTrue(worktree.resolve().is_relative_to(Path(temp).resolve()))
            shell(root, "git", "worktree", "remove", "--force", str(worktree))


if __name__ == "__main__":
    unittest.main()
