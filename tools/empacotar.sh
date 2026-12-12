#!/usr/bin/env bash
# Gera dist/bigodes-<versão>.zip com a versão do system.json e aponta o download para ele.
# Uso: tools/empacotar.sh   (rode na raiz do repositório depois de subir a versão no system.json)
set -euo pipefail
cd "$(dirname "$0")/.."
v=$(python3 -c "import json;print(json.load(open('system.json'))['version'])")
python3 - "$v" <<'PY'
import json,sys
v=sys.argv[1]; p='system.json'; d=json.load(open(p))
d['download']=f"https://raw.githubusercontent.com/DParallax/bigodes-foundry/main/dist/bigodes-{v}.zip"
json.dump(d,open(p,'w'),ensure_ascii=False,indent=2); open(p,'a').write("\n")
PY
rm -rf dist && mkdir dist
zip -qr "dist/bigodes-$v.zip" system.json bigodes.mjs module templates styles lang README.md packs assets -x "packs/_fonte/*" "packs/*/LOCK" "packs/*/LOG*"
echo "dist/bigodes-$v.zip"
