"""Private simulated safe lobbies. No action can transfer another user's items."""

from flask import g


class Ice:
    def __init__(self, season):
        self.s = season
        self.app = season.app
        self.now = season.now
        self.state = season.state.setdefault(
            "ice", dict(safes=[], history=[], serial=0, picks=3, steals=0)
        )
        self.rules = dict(
            guardPrice=25,
            thawPrice=50,
            hackMax=3,
            joinMinutes=1,
            pickChance=45,
            picksPerDay=3,
            protect=1,
            cooldown=1,
            thawHours=12,
            flakeBonus=10,
            hacks=[dict(stake=10, chance=20), dict(stake=50, chance=60)],
        )
        self.rules.update(season.cfg.get("ice", {}))

    def add(self, mine, case_id=None):
        choices = [
            i
            for i in self.app.catalog()["cases"]
            if i.get("items")
            and not i.get("freeKind")
            and not i.get("limit")
            and i["price"] > 0
            and (not case_id or i["id"] == case_id)
        ]
        if not choices:
            raise self.app.Problem("Нет подходящего кейса")
        cs = self.app.RNG.choice(choices)
        self.state["serial"] += 1
        key = self.state["serial"]
        row = dict(
            id=key,
            mine=mine,
            guard=False,
            triesLeft=self.rules["hackMax"],
            name=["Иней", "Полярник", "Снеговик"][key % 3],
            caseId=cs["id"],
            until=self.now + self.rules["thawHours"] * 3600,
            cooldown=0,
            attack=self.now + 1800,
        )
        self.state["safes"].append(row)
        return row

    def sync(self):
        state = self.state
        lobby = state.get("lobby")
        if lobby and self.now >= lobby["end"]:
            if lobby["joined"]:
                num = self.app.RNG.randint(1, 4)
                won = num == 1
                self.add(won)
                state["last"] = dict(
                    id=lobby["id"],
                    joined=True,
                    at=self.app.iso(lobby["end"]),
                    mine=won,
                    myNum=1,
                    winNum=num,
                    n=4,
                    winner=dict(name="Ты" if won else "Иней", me=won),
                )
            state.pop("lobby")
        launch = self.s.cfg.get("launch", 0)
        if (
            launch > state.get("launch", 0)
            and self.now < launch + self.rules["joinMinutes"] * 60
        ):
            state.update(
                launch=launch,
                lobby=dict(
                    id=launch, joined=False, end=launch + self.rules["joinMinutes"] * 60
                ),
            )
        if "lobby" not in state and self.now >= state.get("next", 0):
            state.update(
                lobby=dict(
                    id=self.now,
                    joined=False,
                    end=self.now + self.rules["joinMinutes"] * 60,
                ),
                next=self.now + 1800,
            )
        for row in list(state["safes"]):
            if row["mine"] and self.now >= row["attack"] and self.now < row["until"]:
                row["attack"] = row["until"]
                if row["guard"]:
                    row["guard"] = False
                elif self.app.RNG.random() < 0.2:
                    row["mine"] = False
            if not row["mine"] and self.now >= row["until"]:
                state["safes"].remove(row)
        while sum(not x["mine"] for x in state["safes"]) < 2:
            self.add(False)
        if state.get("day") != self.s.day:
            state.update(day=self.s.day, picks=self.rules["picksPerDay"])

    def show(self, row):
        cs = None
        if row.get("thawed"):
            data = self.app.case(row["caseId"])
            cs = {k: data[k] for k in ("id", "name", "image", "price")}
        return dict(
            id=row["id"],
            mine=row["mine"],
            guard=row["guard"],
            triesLeft=row["triesLeft"],
            status="thawed" if cs else "frozen" if self.now < row["until"] else "ready",
            owner=dict(me=row["mine"], name="Ты" if row["mine"] else row["name"]),
            thawAt=self.app.iso(row["until"]),
            case=cs,
            cooldownUntil=self.app.iso(row["cooldown"])
            if row["cooldown"] > self.now
            else None,
        )

    def charge(self, cost):
        if not self.s.db.execute(
            "UPDATE users SET balance=round(balance-?,2) WHERE id=? AND balance>=?",
            (cost, g.uid, cost),
        ).rowcount:
            raise self.app.Problem("Недостаточно BG")

    def safe(self, key):
        row = next((r for r in self.state["safes"] if r["id"] == key), None)
        if not row:
            raise self.app.Problem("Сейф недоступен", "ice_not_found")
        return row

    def consume(self, key, case):
        row = self.safe(self.app.integer(key))
        if not row["mine"] or not row.get("thawed") or row["caseId"] != case:
            raise self.app.Problem("Сейф уже открыт или недоступен", "ice_opened")
        self.state["safes"].remove(row)
        self.s.save()

    def handle(self, action, body):
        self.sync()
        st = self.state
        lobby = st.get("lobby")
        key = body.get("safe")
        result = {}
        bonus = 0
        if action == "join":
            if not lobby or key != lobby["id"]:
                raise self.app.Problem("Розыгрыш окончен")
            lobby["joined"] = True
        elif action in ("hack", "thaw", "guard"):
            row = self.safe(key)
            frozen = row["until"] > self.now
            if action == "hack":
                if (
                    row["mine"]
                    or not frozen
                    or not row["triesLeft"]
                    or self.now < row["cooldown"]
                ):
                    raise self.app.Problem("Сейф недоступен")
                stake = body.get("stake")
                if stake == "pick":
                    if st["picks"] < 1:
                        raise self.app.Problem("Нет отмычек")
                    st["picks"] -= 1
                    chance = self.rules["pickChance"]
                else:
                    opt = next(
                        (o for o in self.rules["hacks"] if o["stake"] == stake), None
                    )
                    if not opt:
                        raise self.app.Problem("Неверная ставка")
                    self.charge(stake)
                    chance = opt["chance"]
                row["cooldown"] = self.now + 60 * self.rules["cooldown"]
                row["triesLeft"] -= 1
                row["mine"] = self.app.RNG.random() * 100 < chance / (
                    2 if row["guard"] else 1
                )
                if row["mine"]:
                    bonus = self.rules["flakeBonus"]
                    st["steals"] += 1
                    row["attack"] = self.now + 1800
                result.update(won=row["mine"], pick=stake == "pick", flakes=bonus)
            elif not row["mine"] or row.get("thawed"):
                raise self.app.Problem("Недоступно")
            elif action == "guard":
                if not frozen or row["guard"]:
                    raise self.app.Problem("Защита недоступна")
                self.charge(self.rules["guardPrice"])
                row["guard"] = True
            else:
                if frozen:
                    self.charge(self.rules["thawPrice"])
                row.update(thawed=True, until=self.now)
                result["case"] = self.show(row)["case"]
            st["history"].insert(
                0,
                dict(
                    id=self.now,
                    at=self.app.iso(),
                    kind="steal" if action == "hack" and row["mine"] else action,
                    user=dict(name="Ты", me=True),
                ),
            )
            del st["history"][30:]
        elif action not in ("", "ping"):
            raise self.app.Problem("Неизвестное действие")
        self.s.save(bonus)
        result.update(
            on=True,
            picks=st["picks"],
            balance=self.app.user()["balance"],
            last=st.get("last"),
            lobby=dict(
                id=lobby["id"],
                drawAt=self.app.iso(lobby["end"]),
                n=3 + int(lobby["joined"]),
                joined=lobby["joined"],
            )
            if lobby
            else None,
        )
        if not action:
            result.update(
                safes=[self.show(i) for i in st["safes"]],
                rules=self.rules,
                history=st["history"],
                top=[dict(user=dict(name="Ты", me=True), steals=st["steals"], value=0)],
                more=False,
            )
        return result
