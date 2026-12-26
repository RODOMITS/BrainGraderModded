"""Run the browser version on loopback with its own SQLite file and no bot."""

import os
from pathlib import Path

if __name__ == "__main__":
    os.environ.pop("BOT_TOKEN", None)
    os.environ["DATABASE_PATH"] = str(Path(__file__).parent / "data" / "local.db")
    os.environ["BG_FRONTEND"] = "original"
    from main import app

    app.run(host="127.0.0.1", port=8000, debug=False, use_reloader=True, threaded=True)
