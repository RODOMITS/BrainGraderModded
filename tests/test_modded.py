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
    env = patch.dict(
        os.environ, DATABASE_PATH=str(Path(directory.name) / "test.db"), BOT_TOKEN=""
    )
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
        item = next(
            i for i in self.client.get("/api/shop").json["items"] if i["price"] >= 5
        )
        stake = self.post("shop/buy", itemId=item["id"])["inventoryId"]
        self.assertEqual(
            self.client.get("/api/admin/state?catalog=0").json["inventoryCount"], 1
        )
        game = self.post("mines/start", id=stake, mines=3, key="start")["game"]
        self.assertFalse(game["bombs"])
        preview = self.client.get(
            "/api/mines/current", headers={"X-BG-Frontend": "original"}
        ).json["game"]["prizes"][0]
        self.assertEqual(
            self.client.get("/api/mines/current").json["game"]["id"], game["id"]
        )
        self.post("admin/next-result", game="mines", mode="safe")
        self.post("mines/reveal", gameId=game["id"], tile=1)
        result = self.post("mines/cashout", gameId=game["id"], key="end")
        self.assertEqual(result["game"]["status"], "cashed")
        self.assertEqual(result["game"]["payout"]["item"]["id"], preview["id"])
        self.assertEqual(
            result, self.post("mines/cashout", gameId=game["id"], key="end")
        )
        self.assertIsNone(self.client.get("/api/mines/current").json["game"])
        self.assertEqual(self.client.post("/api/crash/start", json={}).status_code, 403)

    def test_return_queued_item(self):
        item = self.client.get("/api/shop").json["items"][0]
        iid = self.post("shop/buy", itemId=item["id"])["inventoryId"]
        with main.app.app_context():
            db = main.db()
            db.execute("CREATE TABLE fake_withdrawals(id INTEGER PRIMARY KEY)")
            db.execute("UPDATE inventory SET status='withdrawing' WHERE id=?", (iid,))
            db.commit()
        main.init_db()
        main.init_db()
        with main.app.app_context():
            db = main.db()
            self.assertEqual(
                db.execute(
                    "SELECT status FROM inventory WHERE id=?", (iid,)
                ).fetchone()[0],
                "owned",
            )
            self.assertIsNone(
                db.execute(
                    "SELECT name FROM sqlite_master WHERE name='fake_withdrawals'"
                ).fetchone()
            )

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

    def test_all_mine_tables(self):
        self.client.environ_base["HTTP_X_BG_FRONTEND"] = "original"
        rules = self.client.get("/api/mines").json
        self.assertEqual(len(rules["table"]), 23)
        for count, values in rules["table"].items():
            with self.subTest(mines=count):
                key = "start" + count
                before = self.client.get("/api/me").json["balance"]
                game = self.post("mines/start", mines=int(count), bet=5, key=key)[
                    "game"
                ]
                self.assertEqual(game["mults"], values)
                self.assertEqual(
                    self.post("mines/start", mines=int(count), bet=5, key=key)["game"],
                    game,
                )
                self.assertEqual(self.client.get("/api/me").json["balance"], before - 5)
                self.post(
                    "admin/next-result", game="mines", mode="safe", count=len(values)
                )
                for i, mult in enumerate(values):
                    game = self.post("mines/pick", gameId=game["id"], found=i, cell=i)[
                        "game"
                    ]
                    self.assertEqual(game["mult"], mult)
                self.assertEqual(game["status"], "won")
                self.assertEqual(game["payout"], round(5 * values[-1], 2))
        self.assertEqual(len(self.client.get("/api/mines").json["history"]), 8)

    def test_upgrade_shop(self):
        item = next(
            i for i in self.client.get("/api/shop").json["items"] if i["price"] > 10
        )
        bought = self.post("shop/buy", items=[dict(itemId=item["id"], qty=2)])
        self.assertEqual(len(bought["bought"]), 2)
        ids = [b["inventoryId"] for b in bought["bought"]]
        choice = self.post("upgrade/targets", ids=ids, coins=10)["targets"][0]
        self.assertAlmostEqual(
            choice["chance"],
            (2 * item["price"] + 10) * 85 / choice["price"],
            delta=0.006,
        )
        r = self.post("upgrade", ids=ids, coins=10, targetId=choice["id"])
        self.assertEqual(r["balance"], bought["balance"] - 10)
        self.assertEqual(self.client.get("/api/upgrade/catalog").json["edge"], 15)

    def test_season(self):
        self.post("admin/control", kind="flakes", amount=10000)
        self.post("event/daily")
        self.assertEqual(self.client.post("/api/event/daily", json={}).status_code, 400)
        data = self.client.get("/api/event").json
        self.assertEqual(data["me"]["place"], 1)
        self.assertEqual(len(data["deals"]["items"]), 8)
        self.post("event/buy", item="d12")
        self.post("event/buy", item="d1000")
        self.post("frames/buy", id="ice")
        self.assertEqual(self.post("frames/wear", id="ice")["worn"], "ice")
        self.assertTrue(self.client.get("/api/history").json["list"])

    def test_safe_isolation(self):
        self.assertFalse(self.client.get("/api/ice").json["on"])
        with patch.object(main, "OWNER_UID", self.account["id"]):
            self.post("owner/control", kind="toggleIce")
        case = self.client.get("/api/admin/control").json["cases"][0]
        self.post("admin/control", kind="safe", case=case["id"], instant=True)
        data = self.client.get("/api/ice").json
        safe = next(i for i in data["safes"] if i["mine"])
        path = "cases/%s/open" % case["id"]
        r = self.post(path, safe=safe["id"], count=3)
        self.assertEqual(len(r["drops"]), 1)
        self.assertEqual(r["cost"], 0)
        self.assertEqual(
            self.client.post("/api/" + path, json={"safe": safe["id"]}).status_code, 400
        )
        self.assertFalse(
            any(i["mine"] for i in main.app.test_client().get("/api/ice").json["safes"])
        )

        with patch.object(main, "OWNER_UID", self.account["id"]):
            self.post("owner/control", kind="toggleIce")

    def test_live(self):
        other = main.app.test_client()
        self.assertEqual(
            self.client.post("/api/owner/control", json={}).status_code, 403
        )
        self.post("admin/control", kind="live", action="start", text="Личное")
        self.post(
            "admin/control",
            kind="live",
            action="announce",
            text="Привет",
            author="fake",
        )
        state = self.client.get("/api/aa/stream").json
        self.assertEqual(state["announce"]["author"]["name"], self.account["firstName"])
        self.assertFalse(other.get("/api/aa").json["on"])
        self.post("admin/control", kind="live", action="stop")
        with patch.object(main, "OWNER_UID", self.account["id"]):
            self.post("owner/control", kind="live", action="start", text="Общее")
            self.assertTrue(other.get("/api/aa").json["on"])
            self.post(
                "owner/control", kind="live", action="poll", text="Вопрос", answer="А|Б"
            )
            poll = self.client.get("/api/aa/stream").json["poll"]
            self.assertEqual(
                self.post("aa/vote", poll=poll["id"], option=1)["counts"], [0, 1]
            )
            self.post("owner/control", kind="live", action="stop")

    def test_frontends(self):
        for path in ["/", "/preview"]:
            html = self.client.get(path).text
            self.assertIn("/original/app.js?v=" + main.FRONTEND_BUILD, html)
            self.assertIn("/original/styles.css?v=" + main.FRONTEND_BUILD, html)
        self.assertIn("admin-pass.js", self.client.get("/admin").text)
        self.assertEqual(self.client.get("/experiment").status_code, 404)
        self.assertEqual(self.client.get("/api/withdraw").status_code, 404)
