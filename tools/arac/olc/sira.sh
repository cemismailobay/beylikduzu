#!/usr/bin/env bash
# Ağır iş sırası: Blender ve oyun testi aynı anda tek tane çalışır (14 GB bellekte iki tarayıcı oyunu çökertiyor).
# kullanım: tools/arac/olc/sira.sh <en çok saniye> <komut...>
K="${TMPDIR:-/tmp}/beylikduzu-agir-is"; S=$1; shift; t=0
while ! mkdir "$K" 2>/dev/null; do
  p=$(cat "$K/pid" 2>/dev/null); if [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null; then rm -rf "$K"; continue; fi
  [ $t -ge 100 ] && { echo "sira: $(cat "$K/is" 2>/dev/null) hala calisiyor, sonra yeniden dene"; exit 75; }; sleep 2; t=$((t + 2)); done
echo $$ > "$K/pid"; echo "$*" | cut -c1-120 > "$K/is"; trap 'rm -rf "$K"' EXIT; trap 'exit 130' INT TERM
[ $t -gt 0 ] && echo "sira: $t sn beklendi"
timeout "$S" "$@"
