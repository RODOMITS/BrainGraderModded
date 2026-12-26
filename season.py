"""Season economy and cosmetics. Called inside the gameplay transaction."""

import json
import time
from flask import g, request
from datetime import datetime

SCHEMA = """
CREATE TABLE IF NOT EXISTS winter(
    uid TEXT PRIMARY KEY REFERENCES users(id), earned INTEGER DEFAULT 0,
    flakes INTEGER DEFAULT 0, spent INTEGER DEFAULT 0, state TEXT DEFAULT '{}');
CREATE INDEX IF NOT EXISTS winter_top ON winter(earned DESC,uid);
CREATE INDEX IF NOT EXISTS history_personal ON history(user_id,id DESC);

"""
from pathlib import Path

RULES = json.loads(
    Path(__file__).with_name("source_rules.json").read_text(encoding="utf8")
)
EVENT = RULES["event"]
START = int(datetime.fromisoformat(EVENT["start"]).timestamp())
END = int(datetime.fromisoformat(EVENT["end"]).timestamp())
SHOP = int(datetime.fromisoformat(EVENT["shopUntil"]).timestamp())


class Season:
    def __init__(self, app):
        self.app = app
        self.db = app.db()
        self.now = int(time.time())
        self.day = (self.now + 10800) // 86400
        self.midnight = (self.day + 1) * 86400 - 10800
        self.cfg = {"start": START, "end": END, **self.settings("winter-config")}
        self.row = self.db.execute(
            "SELECT * FROM winter WHERE uid=?", (g.uid,)
        ).fetchone()
        self.state = json.loads(self.row["state"]) if self.row else {}
        self.left = self.row["flakes"] if self.row else 0
        self.earned = self.row["earned"] if self.row else 0
        self.spent = self.row["spent"] if self.row else 0
        self.rate = self.cfg.get("rate", 10)

    def settings(self, key):
        r = self.db.execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
        return json.loads(r[0]) if r else {}

    def put(self, key, value):
        self.db.execute(
            "INSERT OR REPLACE INTO settings VALUES (?,?)", (key, json.dumps(value))
        )

    def save(self, delta=0):
        if self.left + delta < 0:
            raise self.app.Problem("Недостаточно снежинок")
        self.left += delta
        self.earned += max(0, delta)
        self.db.execute(
            """INSERT INTO winter(uid,earned,flakes,spent,state) VALUES(?,?,?,?,?)
            ON CONFLICT(uid) DO UPDATE SET earned=excluded.earned,flakes=excluded.flakes,
            spent=excluded.spent,state=excluded.state""",
            (g.uid, self.earned, self.left, self.spent, json.dumps(self.state)),
        )

    def config(self):
        end = self.cfg["end"]
        start = self.cfg.get("start", 0)
        return dict(
            on=start <= self.now < end + SHOP - END,
            phase="live" if self.now < end else "shop",
            start=self.app.iso(start or 1),
            end=self.app.iso(end),
            shopUntil=self.app.iso(end + SHOP - END),
        )

    def play(self, value, game):
        if not value or not self.config()["on"] or self.config()["phase"] != "live":
            return
        self.spent += round(value * 100)
        unit = (self.rate * 2 if game == "upgrade" else self.rate) * 100
        key = "upgCarry" if game == "upgrade" else "carry"
        delta, self.state[key] = divmod(
            self.state.get(key, 0) + round(value * 100), unit
        )
        self.save(delta)

    def daily(self):
        last = self.state.get("day", -1)
        claimed = last == self.day
        count = self.state.get("count", 0) if last >= self.day - 1 else 0
        return dict(
            streak=count + int(not claimed),
            cycle=7,
            claimed=claimed,
            can=not claimed,
            today=self.state.get("today", 0),
            endsAt=self.app.iso(self.midnight),
            lo=1,
            hi=3,
        )

    def tasks(self):
        rows = self.db.execute(
            "SELECT game,SUM(plays),SUM(cents) FROM pass_events WHERE user_id=? AND created>=? AND game<>? GROUP BY game",
            (g.uid, self.midnight - 86400, "visit"),
        ).fetchall()
        plays = {r[0]: r[1] for r in rows}
        counts = dict(
            cases5=plays.get("case", 0),
            tower3=plays.get("tower", 0),
            wager300=sum(r[2] for r in rows) // 100,
            modes3=len(rows),
        )
        tasks = []
        for template in EVENT["tasks"]:
            key = template["id"]
            have = counts.get(key, sum(t["done"] for t in tasks))
            tasks.append(
                dict(
                    template,
                    have=have,
                    done=have >= template["n"],
                    r=self.cfg.get("reward", template["r"]),
                    claimed=self.state.get(key) == self.day,
                )
            )
        return dict(endsAt=self.app.iso(self.midnight), list=tasks)

    def shop(self):
        cat = self.app.catalog()
        offers = []
        for offer in EVENT["shop"]:
            key = offer["key"]
            rows = cat["cases"] if offer["kind"] == "case" else cat["items"]
            item = next(
                (
                    i
                    for i in rows
                    if i["name"] == offer["name"] and not i.get("customSession")
                ),
                None,
            )
            if not item or (offer["kind"] == "case" and not item["items"]):
                continue
            offers.append(
                dict(
                    offer,
                    image=item["image"],
                    ref=item["id"],
                    cost=self.cfg.get("prices", {}).get(key, offer["cost"]),
                    mine=self.state.get(key, 0)
                    if self.state.get("shopDay") == self.day
                    else 0,
                )
            )
        return offers

    def prizes(self):
        if "prizes" in self.cfg:
            return [
                dict(kind="bg", place=i, label=f"{n} BG", amount=n)
                for i, n in enumerate(self.cfg["prizes"], 1)
            ]
        items = {i["name"]: i for i in self.app.bundled_items()}
        return [dict(p, item=items.get(p.get("name"))) for p in EVENT["prizes"]]

    def settle(self):
        if self.now < self.cfg["end"] or self.settings("winter-paid"):
            return
        prizes = self.prizes()
        rows = self.db.execute(
            "SELECT uid FROM winter WHERE earned>=? ORDER BY earned DESC,uid LIMIT ?",
            (EVENT["topMin"], len(prizes)),
        ).fetchall()
        for row, prize in zip(rows, prizes):
            if prize.get("item"):
                self.app.add_item(prize["item"], "season", uid=row[0])
            else:
                self.db.execute(
                    "UPDATE users SET balance=balance+? WHERE id=?",
                    (prize["amount"], row[0]),
                )
        self.put("winter-paid", dict(at=self.now))

    def event(self, action, body):
        self.settle()
        cfg = self.config()
        remaining = 5 - (
            self.state.get("drops", 0) if self.state.get("dropDay") == self.day else 0
        )
        if not cfg["on"] or (
            cfg["phase"] != "live" and action in ("daily", "task", "drop")
        ):
            raise self.app.Problem("Событие неактивно")
        if action == "daily":
            d = self.daily()
            if d["claimed"]:
                raise self.app.Problem("Подарок уже получен")
            big = d["streak"] % 7 == 0
            amount = 10 if big else self.app.RNG.randint(1, 3)
            self.state.update(day=self.day, count=d["streak"], today=amount)
            self.save(amount)
            return dict(
                amount=amount,
                streak=d["streak"],
                big=big,
                daily=self.daily(),
                left=self.left,
                earned=self.earned,
            )
        if action == "task":
            t = next(
                (t for t in self.tasks()["list"] if t["id"] == body.get("task")), None
            )
            if not t or not t["done"] or t["claimed"]:
                raise self.app.Problem("Задание недоступно")
            self.state[t["id"]] = self.day
            self.save(t["r"])
            return dict(
                amount=t["r"], tasks=self.tasks(), left=self.left, earned=self.earned
            )
        if action == "drop":
            if remaining <= 0 or self.now < self.state.get("nextDrop", 0):
                raise self.app.Problem("Подарок уже получен")
            self.state["nextDrop"] = self.now + self.cfg.get("interval", 300)
            self.state.update(dropDay=self.day, drops=6 - remaining)
            self.save(5)
            return dict(amount=5, left=self.left, earned=self.earned)
        if action == "buy":
            offer = next((i for i in self.shop() if i["key"] == body.get("item")), None)
            if not offer:
                raise self.app.Problem("Предложение недоступно")
            if offer.get("perUser") and offer["mine"] >= offer["perUser"]:
                raise self.app.Problem("Лимит исчерпан")
            if self.state.get("shopDay") != self.day:
                self.state.update({o["key"]: 0 for o in EVENT["shop"]})
                self.state["shopDay"] = self.day
            self.state[offer["key"]] = offer["mine"] + 1
            self.save(-offer["cost"])
            cs = None
            if offer["kind"] == "case":
                cs = self.app.case(offer["ref"])
                item = self.app.RNG.choices(
                    cs["items"], weights=[x["weight"] for x in cs["items"]]
                )[0]
            else:
                item = self.app.find_item(offer["ref"])
            if item.get("coins"):
                self.db.execute(
                    "UPDATE users SET balance=balance+? WHERE id=?",
                    (item["price"], g.uid),
                )
                got = dict(kind="coins", amount=item["price"])
            else:
                got = dict(
                    kind="item", item=item, inventoryId=self.app.add_item(item, "event")
                )
            return dict(
                got=got, case=cs, left=self.left, balance=self.app.user()["balance"]
            )
        if action:
            raise self.app.Problem("Неизвестное действие")
        prizes = self.prizes()
        leaders = self.db.execute("""SELECT w.uid,w.earned,u.name,p.photo FROM winter w JOIN users u ON w.uid=u.id
            LEFT JOIN public_identity p ON w.uid=p.user_id WHERE earned>=300 ORDER BY earned DESC,uid LIMIT 100""")
        top = [
            dict(
                place=i,
                name=r["name"],
                photo=r["photo"],
                flakes=r["earned"],
                me=r["uid"] == g.uid,
                prize=prizes[i - 1]["label"] if i <= len(prizes) else None,
            )
            for i, r in enumerate(leaders, 1)
        ]
        place = (
            self.db.execute(
                "SELECT COUNT(*) FROM winter WHERE earned>? OR (earned=? AND uid<?)",
                (self.earned, self.earned, g.uid),
            ).fetchone()[0]
            + 1
            if self.earned >= 300
            else None
        )
        return dict(
            cfg,
            me=dict(
                place=place,
                earned=self.earned,
                left=self.left,
                needForPrize=max(0, 300 - self.earned),
                prize=prizes[place - 1]["label"]
                if place and place <= len(prizes)
                else None,
            ),
            top=top,
            players=self.db.execute(
                "SELECT count(*) FROM winter WHERE earned>=300"
            ).fetchone()[0],
            topMin=300,
            prizes=prizes,
            daily=self.daily(),
            tasks=self.tasks(),
            shop=[],
            deals=dict(items=self.shop(), endsAt=self.app.iso(self.midnight)),
            rates=dict(
                bgPerFlake=self.rate,
                upgPerFlake=self.rate * 2,
                upgrade=True,
                depPerFlake=0,
            ),
            drop=dict(
                enabled=True,
                left=remaining,
                nextAt=self.app.iso(max(self.now, self.state.get("nextDrop", 0))),
                max=5,
                needDeposit=False,
            ),
        )

    def frames(self, action, body):
        owned = set(self.state.get("owned", []))
        key = body.get("id")
        progress = self.db.execute(
            """SELECT COALESCE(SUM(CASE WHEN game='case' THEN plays ELSE 0 END),0),
            COALESCE(SUM(CASE WHEN created>=? THEN cents ELSE 0 END),0), COALESCE(SUM(cents),0)
            FROM pass_events WHERE user_id=?""",
            (self.now - 2592000, g.uid),
        ).fetchone()
        paid, bets, total = progress
        if action == "check":
            fresh = []
            for frame, eligible in [
                ("ice", paid >= 50),
                ("royal", total >= 15000000),
                ("xmas", self.state.get("count", 0) >= 3),
                ("demon", paid >= 300 or bets >= 3000000),
                ("toxic", self.state.get("toxic")),
                ("cosmic", self.state.get("cosmic")),
            ]:
                if eligible and frame not in owned:
                    owned.add(frame)
                    fresh.append(frame)
            if fresh:
                self.state["owned"] = sorted(owned)
                self.save()
            return dict(fresh=fresh)
        if action == "wear":
            if key and key not in owned:
                raise self.app.Problem("Рамка недоступна")
            self.state["frame"] = key or None
            self.save()
        elif action == "buy":
            if key != "ice" or key in owned:
                raise self.app.Problem("Покупка недоступна")
            self.state["owned"] = sorted(owned | {key})
            self.save(-300)
        return dict(
            worn=self.state.get("frame"),
            flakes=self.left,
            progress=dict(paid=paid, turnover=total / 100, bets30=bets / 100),
            frames=[
                dict(
                    f,
                    owned=f["id"] in owned,
                    buy=300 if f["id"] == "ice" and "ice" not in owned else None,
                )
                for f in RULES["frames"]
            ],
        )

    def achievements(self, path, result):
        game = result.get("game") or {}
        if path.startswith(("tower/", "mines/")) and game.get("status") in (
            "won",
            "cashed",
        ):
            if path.startswith("mines/"):
                mult = game["multiplier"]
            else:
                mult = game["payout"] / game["bet"]
            if mult >= 10:
                self.state["toxic"] = True
                self.save()
        if (path == "upgrade" and result["won"] and result["chance"] <= 5) or any(
            d["item"]["price"] > 10000
            for d in result.get("drops", [])
            if isinstance(d, dict) and "item" in d
        ):
            self.state["cosmic"] = True
            self.save()

    def history(self):
        tab = request.args.get("tab", "all")
        before = request.args.get("before", 2**62, type=int)
        filters = {
            "cases": "kind LIKE 'cases/%/open'",
            "upgrades": "kind='upgrade'",
            "games": "kind IN ('mines/pick','mines/cashout','tower/pick','tower/cashout','mystery','dice','crash/cashout')",
            "money": "kind IN ('shop/buy','inventory/sell','inventory/sell-all','admin/balance')",
            "bonus": "kind IN ('event/task','event/daily','event/drop','promo','pass/claim','streak/claim','admin/grant')",
        }
        where = filters.get(tab, " OR ".join(filters.values()))
        rows = self.db.execute(
            f"SELECT * FROM history WHERE user_id=? AND id<? AND ({where}) ORDER BY id DESC LIMIT 51",
            (g.uid, before),
        )
        entries = []
        for row in rows:
            if len(entries) == 50:
                return dict(list=entries, more=True, next=entries[-1]["id"])
            data = json.loads(row["payload"])
            if not isinstance(data, dict):
                continue
            k = row["kind"].split("/")[0]
            out = dict(
                id=row["id"],
                at=self.app.iso(row["created"]),
                k=k,
                amount=0,
                a=0,
                b=0,
                c=0,
                title=row["kind"],
            )
            if k == "cases":
                items = [d["item"] for d in data["drops"]]
                total = sum(i["price"] for i in items)
                out.update(
                    k="case",
                    a=data.get("cost", 0),
                    b=total,
                    title=data.get("caseName", "Кейс"),
                    name=", ".join(i["name"] for i in items),
                    image=items[0]["image"],
                    amount=total - data.get("cost", 0),
                )
            elif k == "upgrade":
                target = data["target"]
                out.update(
                    a=data.get("inputValue", 0),
                    b=target["price"],
                    c=data["chance"],
                    name=target["name"],
                    title="won" if data["won"] else "lost",
                    image=target["image"],
                )
            elif k == "mines":
                game = data["game"]
                if game["status"] == "active":
                    continue
                out.update(
                    a=game["stakeValue"],
                    b=game["payout"]["total"],
                    c=len(game["revealed"]),
                    title=game["stake"].get("kind", "items"),
                    amount=game["payout"]["total"] - game["stakeValue"],
                )
            elif k == "dice":
                out.update(c=data.get("mult", 0), amount=data.get("net", 0))
            elif k == "mystery":
                out.update(name=data["item"]["name"], b=data["item"]["price"])
            elif k == "tower":
                game = data["game"]
                if game["status"] == "active":
                    continue
                out.update(a=game["bet"], b=game.get("payout", 0), c=game["floor"])
            else:
                out.update(
                    amount=data.get("total", data.get("reward", 0))
                    if k in ("inventory", "promo")
                    else 0
                )
            entries.append(out)
        return dict(list=entries, more=False, next=None)
