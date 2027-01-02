#!/bin/sh
# Writes examples/NN-name/animation.gif for every example (4 at a time). Usage: sh scripts/gifs-all.sh [folder ...]
# Of an example with stories the GIF shows the one where something goes wrong (named below), else the first.
# 48-cloud-move is made for the 3D view, so its GIF shows that, with 12.5 pictures a second to look smooth; the flat ones have 3.
# The 3D view of the other examples is an animated SVG (scripts/svgs-all.mjs), which is smoother and smaller.
[ $# -gt 0 ] || set -- examples/*/
printf '%s\n' "$@" | sed 's#/*$#/#' | xargs -P4 -I{} sh -c '
gif() { python3 scripts/gif.py {}index.html "{}$1" --width 800 $2 >/dev/null || echo "FAILED {}$1"; }
s=; for id in provider-down region-lost bad-file; do grep -q "\"id\": *\"$id\"" {}spec.json && s="--story $id"; done
case {} in *48-cloud-move/) gif animation.gif "--view 3d --fps 12.5"; exit;; esac
gif animation.gif "--fps 3 $s"'
