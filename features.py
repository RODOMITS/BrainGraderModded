"""Routes shared by the full client and both control panels."""

from season import Season
from live import Live
from ice import Ice


def route(app, path, body, post):
    s = Season(app)
    section, _, action = path.partition("/")
    ice_on = s.cfg.get("iceEnabled", False)
    if (
        section == "ice" or (section == "admin" and body.get("kind") == "safe")
    ) and not ice_on:
        if not post:
            return dict(on=False)
        raise app.Problem("Событие завершено", status=409)
    if section in ("aa", "frames", "event", "ice"):
        read = action in ("", "ping", "stream")
        if read == post:
            raise app.Problem("Неверный метод", status=405)
        if section == "aa":
            return Live(s).action(action, body)
        if section == "ice":
            return Ice(s).handle(action, body)
        if section == "event":
            return s.event(action, body)
        if section == "frames":
            return s.frames(action, body)
    if section == "history" and not post:
        return s.history()
    global_mode = section == "owner"
    if global_mode:
        app.require_owner()
    if not post:
        cat = app.catalog()
        result = dict(
            iceEnabled=ice_on,
            flakes=s.left,
            frames=s.frames("", {})["frames"],
            items=[
                dict(id=i["id"], name=i["name"])
                for i in cat["items"]
                if not i.get("customSession") and not i.get("coins")
            ],
            cases=[
                dict(id=i["id"], name=i["name"])
                for i in cat["cases"]
                if i["items"]
                and i["price"]
                and not i.get("limit")
                and not i.get("freeKind")
            ],
        )
        if global_mode:
            result.update(config=s.cfg, shop=s.shop())
        return result
    kind = body.get("kind")
    if kind == "live":
        return Live(s).control(global_mode, body)
    if global_mode:
        if kind == "toggleIce":
            s.cfg["iceEnabled"] = not ice_on
        elif kind == "launch" and ice_on:
            s.cfg["launch"] = s.now
        elif kind == "rules":
            start = app.integer(body["start"], 0, 10**11)
            end = app.integer(body["end"], start + 60, 10**11)
            if body.get("prizes") and (
                not isinstance(body["prizes"], list) or len(body["prizes"]) != 3
            ):
                raise app.Problem("Укажи три приза")
            for key in ("prizes", "reward"):
                s.cfg.pop(key, None)
            if body.get("prizes"):
                s.cfg["prizes"] = [app.integer(v, 1, 10000000) for v in body["prizes"]]
            if body.get("reward"):
                s.cfg["reward"] = app.integer(body["reward"], 1, 10000)
            s.cfg.update(
                start=start,
                end=end,
                interval=app.integer(body.get("interval"), 30, 86400),
                rate=app.integer(body.get("rate"), 1, 10000),
                ice=dict(
                    guardPrice=app.integer(body.get("guard")),
                    thawPrice=app.integer(body.get("thaw")),
                    thawHours=app.integer(body.get("hours"), 1, 168),
                    hackMax=app.integer(body.get("tries"), 1, 10),
                ),
            )
        elif kind == "price":
            key = body.get("offer")
            if not any(i["key"] == key for i in s.shop()):
                raise app.Problem("Выбери товар")
            s.cfg.setdefault("prices", {})[key] = app.integer(body.get("price"))
        else:
            raise app.Problem("Неизвестная команда")
        s.put("winter-config", s.cfg)
    elif kind == "flakes":
        s.save(app.integer(body.get("amount"), 1, 1000000))
    elif kind == "unlock":
        s.state["owned"] = [f["id"] for f in s.frames("", {})["frames"]]
        s.save()
    elif kind == "safe":
        ice = Ice(s)
        row = ice.add(True, app.integer(body.get("case")))
        if body.get("instant"):
            row.update(until=s.now, thawed=True)
        s.save()
    else:
        raise app.Problem("Неизвестная команда")
    return dict(ok=True, flakes=s.left, iceEnabled=s.cfg.get("iceEnabled", False))
