#!/usr/bin/env bash
# Compiles every shader program collected from the game with the compiler Windows browsers use
# (ANGLE over Direct3D 11 / d3dcompiler_47.dll via Wine).
# Fails if any shader fails to compile or takes longer than LIMIT ms.
# Adapted from flyaroundbkk's tools/windows-shaders/run.sh (MIT).
#
#   npm run check:windows [-- --port=5198 --query="" --wait-ms=3000 --window]
#
# Needs: wine (or wine64), gcc-mingw-w64-x86-64, python3 with pip, and optionally xvfb-run.
# ANGLE DLLs are downloaded from PyQt5-Qt5 on PyPI and verified by SHA-256 into CACHE.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
LIMIT=${LIMIT:-3000}
JOBS=${JOBS:-2}
CACHE=${CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/vandy-windows-shaders}
WHEEL_SUM=750b78e4dba6bdf1607febedc08738e318ea09e9b10aea9ff0d73073f11f6962
wine=${WINE:-$(command -v wine64 || command -v wine || ls /usr/lib/wine/wine64 2>/dev/null || true)}
gcc=${MINGW:-x86_64-w64-mingw32-gcc}
[ -n "$wine" ] || { echo "wine is missing (install wine64 or set WINE)" >&2; exit 2; }
command -v "$gcc" >/dev/null || { echo "$gcc is missing (install gcc-mingw-w64-x86-64 or set MINGW)" >&2; exit 2; }
command -v python3 >/dev/null || { echo "python3 is missing" >&2; exit 2; }
python3 -m pip --version >/dev/null 2>&1 || { echo "python3 pip is missing" >&2; exit 2; }
[[ "$JOBS" =~ ^[1-9][0-9]*$ ]] || { echo "JOBS must be a positive integer, got: $JOBS" >&2; exit 2; }

mkdir -p "$CACHE/bin"
if [ ! -f "$CACHE/bin/libGLESv2.dll" ]; then
  rm -rf "$CACHE/wheel" && mkdir "$CACHE/wheel"
  echo "PyQt5-Qt5==5.15.2 --hash=sha256:$WHEEL_SUM" >"$CACHE/wheel.txt"
  python3 -m pip download --quiet --no-deps --only-binary=:all: --platform win_amd64 --require-hashes -r "$CACHE/wheel.txt" -d "$CACHE/wheel"
  python3 -I - "$CACHE" <<'PY'
import glob, os, sys, zipfile
cache = sys.argv[1]
want = {'libEGL.dll', 'libGLESv2.dll', 'd3dcompiler_47.dll', 'msvcp140.dll', 'msvcp140_1.dll', 'vcruntime140.dll', 'vcruntime140_1.dll'}
with zipfile.ZipFile(glob.glob(cache + '/wheel/*.whl')[0]) as z:
    for n in sorted(z.namelist(), key=lambda n: n.endswith('libGLESv2.dll')):
        if os.path.basename(n) in want:
            want.discard(os.path.basename(n))
            with open(os.path.join(cache, 'bin', os.path.basename(n)), 'wb') as f:
                f.write(z.read(n))
sys.exit(f'not in the package: {want}' if want else 0)
PY
  rm -rf "$CACHE/wheel"
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
node "$here/collect.mjs" "$work/shaders" "$@"

due=$(grep -c . "$work/shaders/names.txt" || true)
[ "$due" -gt 0 ] || { echo "No shader programs collected" >&2; exit 1; }

cp -r "$CACHE/bin/." "$work/"
"$gcc" -O1 -o "$work/compile.exe" "$here/compile.c"

compile() {
  local env_args=(HOME="$HOME" PATH="$PATH" WINEPREFIX="$CACHE/prefix" WINEDEBUG=-all
    WINEDLLOVERRIDES="d3dcompiler_47=n,b;mscoree=;mshtml=" LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=1)
  [ -n "${DISPLAY:-}" ] && env_args+=(DISPLAY="$DISPLAY")
  env -i "${env_args[@]}" "$wine" "$work/compile.exe" shaders "$@" </dev/null
}

cd "$work"
if ! warm_out=$(compile); then
  echo "$warm_out" >&2
  exit 1
fi

split -n "r/$JOBS" shaders/names.txt part.
pids=()
for p in part.*; do
  [ -s "$p" ] || continue
  (
    mapfile -t names <"$p"
    compile "${names[@]}" >"$p.out"
  ) &
  pids+=("$!")
done
for pid in "${pids[@]}"; do
  wait "$pid" || true
done

results() { tr -d '\r' | grep -E '^[0-9]+ \S+ (ok|FAILED)' || true; }
cat part.*.out | results >all.txt

# Re-measure slow shaders twice alone to avoid scheduling jitter.
mapfile -t slow < <(awk -v limit="$LIMIT" '$1 > limit && $3 == "ok" { print $2 }' all.txt)
for _ in 1 2; do
  [ "${#slow[@]}" -eq 0 ] || compile "${slow[@]}" | results >>all.txt
done

# Prefer FAILED over ok if any retry failed; otherwise keep the fastest measured time per shader.
awk '{ rank = ($3 == "FAILED") ? 0 : 1; print rank, $0 }' all.txt \
  | sort -k1,1n -k2,2n \
  | cut -d' ' -f2- \
  | awk '!seen[$2]++' \
  | sort -rn >best.txt

echo "Slowest shaders:"
head -5 best.txt | cut -c1-160
awk -v limit="$LIMIT" -v due="$due" '
  { sum += $1 }
  $3 == "FAILED" { print "FAILED:", $0; bad++ }
  $1 > limit && $3 == "ok" { print "TOO SLOW:", $1, "ms", $2; bad++ }
  END {
    printf "%d of %d programs compiled, %d s total\n", NR, due, sum / 1000
    if (NR < due) { print "Compiler stopped before finishing"; bad++ }
    exit bad > 0
  }' best.txt
