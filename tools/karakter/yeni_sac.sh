#!/usr/bin/env bash
# Kadın saçları, üçü birden: bash tools/karakter/yeni_sac.sh <çalışma klasörü> [model ...] → assets/chars/kadin_sac_*.glb
BL="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; IS="$1"; shift; M=("$@"); [ ${#M[@]} = 0 ] && M=(sac_uzun sac_dalgali sac_kakul sac_kut sac_kuyruk sac_topuz)
cal() { SAC="$1" "$BL" -b --factory-startup -P tools/karakter/yeni_sac.py -- "$IS" assets/chars/kadin.glb assets/chars/kadin_ 2>&1 | grep -E "rror|line|YAZ"; }
for ((i = 0; i < ${#M[@]}; i += 3)); do for m in "${M[@]:i:3}"; do cal "$m" & done; wait; done
