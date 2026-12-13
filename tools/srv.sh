#!/bin/sh
# Oyunu http://localhost:8080 adresinde, yerel PeerJS sunucusunu 9000'de başlatır (testler bunları kullanır)
D=$(cd "$(dirname "$0")" && pwd)
curl -s -o /dev/null http://localhost:8080/ || (cd "$D/.." && nohup python3 -m http.server 8080 >/dev/null 2>&1 &)
curl -s -o /dev/null http://127.0.0.1:9000/ || (cd "$D" && nohup node peersrv.js >/dev/null 2>&1 &)
sleep 1
