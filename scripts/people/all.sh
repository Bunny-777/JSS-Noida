#!/bin/sh
# Make every student again. Needs Blender 4.5 with the MPFB add-on and MakeHuman's CC0 packs (base, skins01/02, shirts01, pants01).
#   BLENDER=/path/to/blender ASSETS=/path/to/unpacked/packs OUT=/tmp/people sh scripts/people/all.sh [ids]
#   python scripts/people/pack.py $OUT public/people
D=$(dirname "$0"); mkdir -p "$OUT"
printf '%s\n' ${@:-m0 m1 m2 m3 m4 sir guard f0 f1 f2 f3 maam sm sf} | xargs -P 3 -I{} sh -c "'$BLENDER' -b --python-exit-code 3 -P '$D/gen.py' -- {} > '$OUT/{}.log' 2>&1"
