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
            "findings": findings or [], "responses": responses or [], "results": results or []}


class OrchestratorTests(unittest.TestCase):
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
            args = SimpleNamespace(slug="small-task", task="Implement a scoped task", task_file=None, max_rounds=1)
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
            args = SimpleNamespace(slug="decision-task", task="Task", task_file=None, max_rounds=1)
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
            self.assertTrue(worktree.resolve().is_relative_to(Path(temp).resolve()))
            shell(root, "git", "worktree", "remove", "--force", str(worktree))


if __name__ == "__main__":
    unittest.main()
