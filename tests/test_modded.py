"""Regression checks against a disposable database. Run via unittest discovery."""
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


def setUpModule():
    global main
    directory = tempfile.TemporaryDirectory()
    unittest.addModuleCleanup(directory.cleanup)
    env = patch.dict(os.environ, DATABASE_PATH=str(Path(directory.name) / "test.db"), BOT_TOKEN="")
    env.start()
    unittest.addModuleCleanup(env.stop)
    import main
    main.app.testing = True


class ModdedTest(unittest.TestCase):
    def setUp(self):
        self.client = main.app.test_client()
        self.account = self.client.get("/api/me").get_json()

    def post(self, path, **body):
        res = self.client.post("/api/" + path, json=body)
        self.assertEqual(res.status_code, 200, res.get_data(as_text=True)[:180])
        return res.get_json()

    def test_mines_without_custom_content(self):
        item = self.client.get("/api/shop").json["items"][0]
        stake = self.post("shop/buy", itemId=item["id"])["inventoryId"]
        self.assertEqual(self.client.get("/api/admin/state?catalog=0").json["inventoryCount"], 1)
        game = self.post("mines/start", id=stake, mines=3, key="start")["game"]
        self.assertFalse(game["bombs"])
        self.assertEqual(self.client.get("/api/mines/current").json["game"]["id"], game["id"])
        self.post("admin/next-result", game="mines", mode="safe")
        self.post("mines/reveal", gameId=game["id"], tile=1)
        result = self.post("mines/cashout", gameId=game["id"], key="end")
        self.assertEqual(result["game"]["status"], "cashed")
        self.assertEqual(result, self.post("mines/cashout", gameId=game["id"], key="end"))
        self.assertIsNone(self.client.get("/api/mines/current").json["game"])
        self.assertEqual(self.client.post("/api/crash/start", json={}).status_code, 403)

    def test_personal_pass(self):
        cfg = self.client.get("/api/admin/pass").json["config"]
        cfg["xp"] = 123
        self.post("admin/pass", **cfg)
        self.assertEqual(self.client.get("/api/admin/pass").json["view"]["xp"], 123)
        other = main.app.test_client()
        self.assertEqual(other.get("/api/admin/pass").json["view"]["xp"], 0)

    def test_owner_metrics(self):
        self.assertEqual(self.client.get("/api/owner/stats").status_code, 403)
        with patch.object(main, "OWNER_UID", self.account["id"]):
            data = self.client.get("/api/owner/stats").get_json()
            self.assertEqual(data["mines24h"], {"rounds": 0, "cashed": 0})

    def test_frontends(self):
        for path, build in [("/preview", main.FRONTEND_BUILD), ("/experiment", main.EXPERIMENT_BUILD)]:
            html = self.client.get(path).text
            self.assertIn("/original/app.js?v=" + build, html)
            self.assertIn("/original/styles.css?v=" + build, html)
        self.assertIn("admin-pass.js", self.client.get("/admin").text)
        self.assertEqual(self.client.get("/api/experiment/access").status_code, 401)
