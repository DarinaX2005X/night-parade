# The always-on half of Night Parade on Modal: the shop and its watch-only testnet wallet.
#   modal deploy container/modal_app.py
# One small container. It works on its own disk and copies orders, songs and the AI budget to a
# volume after every change that matters. Secrets: overpay (OVERPAY_TOKEN, OVERPAY_ENABLED) and
# night-parade-wallet (NP_UFVK, a testnet viewing key, and NP_BIRTHDAY). Nothing here can spend coins.
import os
import sqlite3
import subprocess
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import modal

PUBLIC = "https://night-parade-zec.vercel.app"
NODE = "cdeb8670a0c81f51b4dc4ac61919f9b1ad917b304bf8221eb939570663d240f8"
ZECD = "ec47faf897bc0a0319e21d823424e368c3a3a4f1fa345ba6cde7a33cc1c348d9"
ROOT = Path(__file__).resolve().parent.parent
LOCAL, KEPT = Path("/home/shop"), Path("/kept")
DB, SAVED, BEFORE = LOCAL / "parade.sqlite", KEPT / "parade.sqlite", KEPT / "parade.before.sqlite"

app = modal.App("night-parade")
volume = modal.Volume.from_name("night-parade-data", create_if_missing=True)
turn = modal.Dict.from_name("night-parade-turn", create_if_missing=True)
image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("curl", "ca-certificates", "xz-utils")
    .run_commands(
        "curl -fsSLo /tmp/node.tar.xz https://nodejs.org/dist/v22.23.5/node-v22.23.5-linux-x64.tar.xz",
        f"echo '{NODE}  /tmp/node.tar.xz' | sha256sum -c -",
        "tar xJf /tmp/node.tar.xz -C /usr/local --strip-components=1 && rm /tmp/node.tar.xz",
        "curl -fsSLo /tmp/zecd.tar.gz https://github.com/zecrocks/zecd/releases/download/v0.11.0-rc1/zecd-0.11.0-rc1-linux-amd64.tar.gz",
        f"echo '{ZECD}  /tmp/zecd.tar.gz' | sha256sum -c -",
        "tar xzf /tmp/zecd.tar.gz -C /tmp && install -m 755 /tmp/zecd-*/zecd /usr/local/bin/zecd && rm -r /tmp/zecd*",
        "node --version && zecd --version",
    )
    .add_local_file(str(ROOT / "server.mjs"), "/app/server.mjs")
    .add_local_dir(str(ROOT / "server"), "/app/server", ignore=["**/.*"])
    .add_local_dir(str(ROOT / "src"), "/app/src", ignore=["**/.*"])
)

WALLET = """network = "test"
datadir = "/home/shop/zecd"
default_wallet = "default"
[wallets.default]
dir = "/home/shop/zecd/default"
[backend]
server = "zecrocks"
[rpc]
bind = "127.0.0.1"
port = 18232
cookiefile = "/home/shop/zecd/.cookie"
allowed_methods = ["getblockchaininfo","getwalletinfo","z_getaddressforaccount","getaddressinfo","z_listtransactions","getblockhash","getrawtransaction"]
[health]
enabled = false
[pools]
enabled = ["orchard"]
transparent = false
[sync]
fetch_memos = true
interval_secs = 10
[log]
level = "error"
"""


@app.cls(
    image=image,
    volumes={str(KEPT): volume},
    secrets=[modal.Secret.from_name("overpay"), modal.Secret.from_name("night-parade-wallet")],
    cpu=0.125,
    memory=512,
    min_containers=1,
    max_containers=1,
    timeout=180,
)
@modal.concurrent(max_inputs=60)
class Shop:
    @modal.enter()
    def start(self):
        os.umask(0o077)
        LOCAL.mkdir(parents=True, exist_ok=True)
        self.me, self.closing, self.saving = uuid.uuid4().hex, False, threading.Lock()
        # Only one container may write. A new one takes the turn first and then reads what the last one saved.
        turn["writer"] = self.me
        time.sleep(2)
        volume.reload()
        for copy in (SAVED, BEFORE):
            if copy.exists() and self.sound(copy):
                DB.write_bytes(copy.read_bytes())
                break
        else:
            if SAVED.exists():
                raise RuntimeError("The saved orders cannot be read. Not starting an empty shop over them.")
        threading.Thread(target=self.serve_saves, daemon=True).start()
        base = {"PATH": os.environ["PATH"], "HOME": str(LOCAL)}
        self.run("wallet", self.make_wallet, ["zecd", "--conf", str(LOCAL / "zecd/zecd.toml"), "run"], base)
        self.run("shop", None, ["node", "--disable-warning=ExperimentalWarning", "/app/server.mjs"], {
            **base, "NODE_ENV": "production", "PORT": "8080", "NP_PUBLIC_ORIGIN": PUBLIC,
            "NP_DATA_FILE": str(DB), "NP_SAVE_URL": "http://127.0.0.1:9100/",
            "NP_ZCASH_NETWORK": "testnet", "NP_ZECD_COOKIE_FILE": str(LOCAL / "zecd/.cookie"),
            "OVERPAY_ENABLED": os.environ.get("OVERPAY_ENABLED", ""), "OVERPAY_TOKEN": os.environ.get("OVERPAY_TOKEN", ""),
            # At most 10 dollars of AI in total. What was spent is part of the saved database.
            "NP_SONG_USD_DAY": "2", "NP_SONG_USD_TOTAL": "7.5", "NP_TALK_USD_DAY": "0.5", "NP_TALK_USD_TOTAL": "2.5",
            "NP_TALK_PER_PLAYER": "30", "NP_TALK_PER_CONNECTION": "120",
        })

    @staticmethod
    def sound(path):
        try:
            with sqlite3.connect(f"file:{path}?mode=ro&immutable=1", uri=True) as db:
                return db.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
        except sqlite3.Error:
            return False

    def save(self):
        with self.saving:
            if turn.get("writer") != self.me:
                raise RuntimeError("Another container has taken over.")
            fresh = KEPT / "parade.new.sqlite"
            fresh.unlink(missing_ok=True)
            source, target = sqlite3.connect(DB), sqlite3.connect(fresh)
            with target:
                source.backup(target)
            target.execute("PRAGMA journal_mode=DELETE")
            source.close(), target.close()
            if SAVED.exists():
                os.replace(SAVED, BEFORE)
            os.replace(fresh, SAVED)
            volume.commit()

    # The shop asks for a save and waits for the answer before it tells a buyer anything.
    def serve_saves(self):
        shop = self

        class Saves(BaseHTTPRequestHandler):
            def do_POST(self):
                try:
                    shop.save()
                    code = 204
                except Exception as problem:
                    print("a save did not work:", type(problem).__name__)
                    code = 503
                self.send_response(code)
                self.end_headers()

            def log_message(self, *_):
                pass

        ThreadingHTTPServer(("127.0.0.1", 9100), Saves).serve_forever()

    # Rebuilt from the viewing key at every start. The chain is the backup.
    def make_wallet(self):
        folder = LOCAL / "zecd"
        if (folder / "default/keys.toml").exists():
            return
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "zecd.toml").write_text(WALLET)
        subprocess.run(["zecd", "--conf", str(folder / "zecd.toml"), "init", "--ufvk", os.environ["NP_UFVK"].strip(),
                        "--birthday", os.environ["NP_BIRTHDAY"].strip()], check=True, timeout=120,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    def run(self, name, before, command, env):
        def loop():
            pause = 1
            while not self.closing:
                began = time.time()
                try:
                    if before:
                        before()
                    print(name, "starting")
                    subprocess.run(command, env=env, cwd=LOCAL)
                except Exception as problem:
                    print(name, "could not start:", type(problem).__name__)
                pause = 1 if time.time() - began > 60 else min(30, pause * 2)
                time.sleep(pause)

        threading.Thread(target=loop, daemon=True).start()

    @modal.exit()
    def stop(self):
        self.closing = True
        try:
            self.save()
        except Exception as problem:
            print("no last save:", type(problem).__name__)

    @modal.web_server(8080, startup_timeout=90, label="night-parade")
    def web(self):
        pass
