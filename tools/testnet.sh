#!/usr/bin/env bash
# Sets up the watch-only Zcash testnet wallet that checks payments for the shop. Linux or WSL2, x86-64.
#   bash tools/testnet.sh setup    download zecd, create a new merchant account, keep only its viewing key online
#   bash tools/testnet.sh run      start the watch-only daemon in the foreground
#   bash tools/testnet.sh status   is it synced
# NP_HOME is where everything lives (default ~/night-parade-testnet). NP_COOKIE moves the RPC cookie,
# for example onto a Windows drive when the game runs on Windows and zecd in WSL.
set -euo pipefail
umask 077
version=0.11.0-rc1   # the first release that follows testnet past NU8, block 4,726,000
sum=ec47faf897bc0a0319e21d823424e368c3a3a4f1fa345ba6cde7a33cc1c348d9
home=${NP_HOME:-$HOME/night-parade-testnet}
port=${NP_RPC_PORT:-18232}
cookie=${NP_COOKIE:-$home/watch/.cookie}
zecd=$home/zecd

setup() {
  [ -e "$home/merchant" ] && { echo "An account already exists in $home. Nothing was changed."; exit 1; }
  mkdir -p "$home/download" "$home/watch"
  archive=$home/download/zecd.tar.gz
  curl -fsSL -o "$archive" "https://github.com/zecrocks/zecd/releases/download/v$version/zecd-$version-linux-amd64.tar.gz"
  echo "$sum  $archive" | sha256sum -c --quiet -
  tar xzf "$archive" -C "$home/download"
  install -m 700 "$home/download/zecd-$version-linux-amd64/zecd" "$zecd"
  rm -r "$home/download"

  # The birthday is read first, so the watcher never misses an early payment.
  birthday=$("$zecd" --testnet --server zecrocks chain-info 2>/dev/null | awk '/^birthday/{print $NF}')
  "$zecd" --datadir "$home/merchant" --testnet --server zecrocks init --birthday "$birthday" >"$home/merchant-recovery.txt" 2>/dev/null
  cat >"$home/watch/zecd.toml" <<TOML
network = "test"
datadir = "$home/watch"
default_wallet = "default"
[wallets.default]
dir = "$home/watch/default"
[backend]
server = "zecrocks"
[rpc]
bind = "127.0.0.1"
port = $port
cookiefile = "$cookie"
allowed_methods = ["getblockchaininfo","getwalletinfo","z_getaddressforaccount","getaddressinfo","z_listtransactions","getblockhash","getrawtransaction"]
[health]
port = $((port + 1))
[pools]
enabled = ["orchard"]
transparent = false
[sync]
fetch_memos = true
interval_secs = 10
TOML
  "$zecd" --conf "$home/watch/zecd.toml" init --birthday "$birthday" \
    --ufvk "$("$zecd" --datadir "$home/merchant" --testnet export-ufvk 2>/dev/null)" >/dev/null 2>&1
  echo "Ready. The watcher holds a viewing key only."
  echo "Move $home/merchant and $home/merchant-recovery.txt off this machine. They can spend what you earn."
  echo "Start it:  bash tools/testnet.sh run"
  echo "The game:  NP_ZCASH_NETWORK=testnet NP_ZECD_COOKIE_FILE=$cookie node server.mjs"
}

case ${1:-} in
  setup) setup ;;
  run) exec "$zecd" --conf "$home/watch/zecd.toml" run ;;
  status) curl -fsS "http://127.0.0.1:$((port + 1))/readyz"; echo ;;
  *) sed -n '2,8p' "$0"; exit 1 ;;
esac
