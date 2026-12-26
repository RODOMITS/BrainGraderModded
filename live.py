"""Shared owner events and isolated personal events, persisted in SQLite."""

import hashlib
import secrets
from flask import g


class Live:
    def __init__(self, season):
        self.s = season
        self.app = season.app
        self.uid = g.uid
        self.now = season.now
        self.tag = hashlib.sha256(self.uid.encode()).hexdigest()[:16]
        self.private = "live:" + self.uid
        self.key = self.private
        self.data = season.settings(self.key)
        if self.data.get("end", 0) <= self.now:
            self.key = "live-global"
            self.data = season.settings(self.key)

    def profile(self):
        return dict(
            id=self.tag,
            name=self.app.user()["name"],
            username=g.username,
            photo=g.photo_url,
            frame=self.s.state.get("frame"),
        )

    def award(self, uid, item):
        self.app.add_item(item, "live", uid=uid)

    def save(self):
        self.s.put(self.key, self.data)

    def settle(self):
        game = self.data.get("guess")
        if game and self.now >= game["deadline"] and not game.get("over"):
            price = game["price"]
            entries = sorted(
                self.data["answers"].items(),
                key=lambda pair: abs(pair[1]["guess"] - price),
            )
            for uid, _ in entries[: game["max"]]:
                self.award(uid, game["item"])
            game.update(
                over=True,
                top=[
                    dict(
                        name=v["name"],
                        guess=v["guess"],
                        off=abs(v["guess"] - price),
                        win=i < game["max"],
                    )
                    for i, (_, v) in enumerate(entries[:10])
                ],
                winners=[dict(name=v["name"]) for _, v in entries[: game["max"]]],
            )
            self.save()

    def status(self):
        d = self.data
        active = d.get("start", 0) <= self.now < d.get("end", 0)
        soon = (
            dict(id=d.get("id"), at=self.app.iso(d["start"]), title=d["title"])
            if d.get("start", 0) > self.now
            else None
        )
        return dict(
            on=active,
            id=d.get("id"),
            title=d.get("title"),
            soon=soon,
            left=max(0, d.get("end", 0) - self.now),
            test=False,
        )

    def luck(self):
        d = self.data
        return (
            d.get("luck")
            if self.status()["on"] and self.now < d.get("luckEnd", 0)
            else None
        )

    def view(self):
        d = self.data
        if not self.status()["on"]:
            return dict(on=False)
        r = d.get("riddle")
        if r:
            r = dict(r, me=d.get("solver") == self.uid)
        game = d.get("guess")
        if game:
            game = dict(game, now=self.now * 1000)
            if not game.get("over"):
                game.pop("price", None)
                game["item"] = {
                    k: v for k, v in game["item"].items() if k in ("name", "image")
                }
            else:
                game["me"] = (
                    self.uid
                    in sorted(
                        d["answers"],
                        key=lambda u: abs(d["answers"][u]["guess"] - game["price"]),
                    )[: game["max"]]
                )
        poll = d.get("poll")
        if poll:
            poll = dict(poll, closed=self.now >= poll["deadline"])
        drop = d.get("drop")
        if drop:
            drop = dict(drop, me=self.uid in d["awarded"])
        online = self.s.db.execute(
            "SELECT count(*) FROM site_presence WHERE seen>?",
            (self.now - self.app.ONLINE_TTL,),
        ).fetchone()[0]
        return dict(
            on=True,
            event=self.status(),
            me=self.profile(),
            online=max(1, online),
            messages=d["messages"],
            maxLen=240,
            cooldown=2,
            poll=poll,
            myVote=d.get("votes", {}).get(self.uid),
            announce=d.get("announce"),
            riddle=r,
            guess=game,
            drop=drop,
            luck=self.luck(),
            myGuess=d.get("answers", {}).get(self.uid, {}).get("guess"),
        )

    def action(self, action, body):
        d = self.data
        self.settle()
        if not action:
            return self.status()
        if action == "stream":
            return self.view()
        if not self.status()["on"]:
            raise self.app.Problem("Событие завершено")
        result = dict(ok=True)
        if action == "chat":
            text = str(body.get("text", "")).strip()[:240]
            if not text:
                raise self.app.Problem("Пустое сообщение")
            if any(
                m["user"]["id"] == self.tag and m["at"] > self.now - 2
                for m in d["messages"]
            ):
                raise self.app.Problem("Подожди пару секунд")
            d["messages"].append(
                dict(
                    id=secrets.randbits(48), user=self.profile(), text=text, at=self.now
                )
            )
            d["messages"] = d["messages"][-60:]
        elif action == "vote":
            poll = d.get("poll")
            if (
                not poll
                or poll["id"] != body.get("poll")
                or self.now >= poll["deadline"]
            ):
                raise self.app.Problem("Голосование закрыто", "aa_poll_closed")
            if self.uid in d["votes"]:
                raise self.app.Problem("Голос принят")
            i = self.app.integer(body.get("option"), 0, len(poll["options"]) - 1)
            d["votes"][self.uid] = i
            poll["counts"][i] += 1
            result = poll
        elif action == "riddle":
            r = d.get("riddle")
            if not r or r["id"] != body.get("riddle") or r.get("solved"):
                raise self.app.Problem("Загадка закрыта")
            win = (
                str(body.get("answer", "")).strip().casefold()
                == d["solution"].casefold()
            )
            if win:
                self.award(self.uid, r["item"])
                d["solver"] = self.uid
                r.update(
                    solved=True,
                    n=1,
                    winner=self.profile(),
                    winners=[self.profile()],
                    answer=d["solution"],
                )
            result = dict(win=win, n=int(win), max=1)
        elif action == "guess":
            game = d.get("guess")
            if (
                not game
                or game["id"] != body.get("round")
                or game.get("over")
                or self.uid in d["answers"]
            ):
                raise self.app.Problem("Ответ уже принят или раунд окончен")
            result = dict(
                guess=self.app.number(body.get("value")), name=self.profile()["name"]
            )
            d["answers"][self.uid] = result
            game["n"] += 1
        else:
            raise self.app.Problem("Неизвестное действие")
        self.save()
        return result

    def control(self, global_event, b):
        if global_event:
            self.app.require_owner()
        self.key = "live-global" if global_event else self.private
        d = self.data = self.s.settings(self.key)
        self.settle()
        cmd = b.get("action")
        text = str(b.get("text", "")).strip()[:240]
        delay = self.app.integer(b.get("delay", 0), 0, 86400)
        duration = self.app.integer(b.get("duration", 300), 10, 86400)
        uid = secrets.randbits(48)
        if cmd == "start":
            start = self.now + delay
            self.data = dict(
                id=uid,
                start=start,
                end=start + duration,
                title=text or "Админ Абьюз",
                messages=[],
            )
        elif cmd == "stop":
            self.data = {}
        elif not self.status()["on"]:
            raise self.app.Problem("Сначала запусти событие")
        elif cmd == "announce" and text:
            d["announce"] = dict(at=uid, text=text, author=self.profile())
        elif cmd == "luck":
            mult = self.app.integer(b.get("mult", 2), 1, 100)
            d["luckEnd"] = min(d["end"], self.now + duration)
            d["luck"] = dict(
                mult=mult,
                until=self.app.iso(d["luckEnd"]),
                cases=[c["id"] for c in self.app.catalog()["cases"]],
            )
        elif cmd == "poll" and text:
            options = [
                v.strip()[:60] for v in str(b.get("answer", "")).split("|") if v.strip()
            ][:5]
            if len(options) < 2:
                raise self.app.Problem("Укажи варианты через |")
            end = min(d["end"], self.now + duration)
            d.update(
                votes={},
                poll=dict(
                    id=uid,
                    question=text,
                    options=options,
                    counts=[0] * len(options),
                    deadline=end,
                    endsAt=self.app.iso(end),
                ),
            )
        elif cmd in ("drop", "riddle", "guess"):
            item = self.app.find_item(b.get("item"))
            if not item or item.get("coins") or item.get("customSession"):
                raise self.app.Problem("Нужен постоянный предмет")
            if cmd == "drop":
                winners = [dict(id=self.uid, name=self.profile()["name"])]
                if global_event:
                    winners = self.s.db.execute(
                        """SELECT u.id,u.name FROM users u JOIN site_presence p ON u.id=p.user_id
                        WHERE p.seen>? ORDER BY random() LIMIT ?""",
                        (
                            self.now - self.app.ONLINE_TTL,
                            self.app.integer(b.get("count", 1), 1, 100),
                        ),
                    ).fetchall()
                if not winners:
                    raise self.app.Problem("Нет участников онлайн")
                for row in winners:
                    self.award(row["id"], item)
                d.update(
                    awarded=[r["id"] for r in winners],
                    drop=dict(
                        id=uid,
                        item=item,
                        winners=[dict(name=r["name"]) for r in winners],
                    ),
                )
            elif cmd == "riddle":
                solution = str(b.get("answer", "")).strip()[:100]
                if not solution or not text:
                    raise self.app.Problem("Укажи вопрос и ответ")
                d.update(
                    solution=solution,
                    solver=None,
                    riddle=dict(id=uid, question=text, max=1, n=0, item=item),
                )
            else:
                end = min(d["end"], self.now + duration)
                d.update(
                    answers={},
                    guess=dict(
                        id=uid,
                        item=item,
                        price=item["price"],
                        max=1,
                        n=0,
                        deadline=end,
                        endsAt=self.app.iso(end),
                    ),
                )
        else:
            raise self.app.Problem("Укажи текст действия")
        self.save()
        return self.status()
