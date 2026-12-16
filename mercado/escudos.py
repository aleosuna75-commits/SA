#!/usr/bin/env python3
"""Baja los escudos de los clubes y los empaqueta en un atlas (una sola imagen) para la página.

Los escudos son marcas de cada club; se usan sólo para identificarlos. Se toman del servidor de imágenes
de Transfermarkt, una petición por club, y se guardan reducidos a 64 px. Salida:
  web/lib/escudos.png   atlas de COLS columnas
  web/lib/escudos.json  {"cols": COLS, "px": 64, "idx": {club_id: posición}}
Uso: python3 mercado/escudos.py   (después de pipeline.py, que escribe web/datos/clubes.json)
"""
import collections
import io
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent
CACHE = RAIZ / "datos_crudos" / "escudos"
URL = "https://tmssl.akamaized.net/images/wappen/head/{}.png"
PX, COLS = 64, 48


def bajar(cid):
    ruta = CACHE / f"{cid}.png"
    if ruta.exists():
        return cid, ruta.stat().st_size > 0
    try:
        with urllib.request.urlopen(urllib.request.Request(URL.format(cid), headers={"User-Agent": "research-script/1.0"}), timeout=30) as r:
            ruta.write_bytes(r.read())
        return cid, True
    except Exception:
        ruta.write_bytes(b"")                                 # no existe: no se reintenta
        return cid, False


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    clubes = json.loads((RAIZ / "web" / "datos" / "clubes.json").read_text())
    plantilla = collections.Counter(r[2] for r in json.loads((RAIZ / "web" / "datos" / "jugadores.json").read_text()))
    ids = [c["id"] for c in clubes if c["nivel"] != 0 and (plantilla[c["id"]] >= 3 or c["nivel"] in (1, 2))]
    with ThreadPoolExecutor(6) as ex:
        ok = [cid for cid, bien in ex.map(bajar, ids) if bien]
    teselas = []
    for cid in ok:
        try:
            im = Image.open(io.BytesIO((CACHE / f"{cid}.png").read_bytes())).convert("RGBA")
        except Exception:
            continue
        if im.getbbox() is None:
            continue
        im.thumbnail((PX, PX), Image.LANCZOS)
        t = Image.new("RGBA", (PX, PX), (0, 0, 0, 0))
        t.paste(im, ((PX - im.width) // 2, (PX - im.height) // 2))
        teselas.append((cid, t))
    filas = -(-len(teselas) // COLS)
    atlas = Image.new("RGBA", (COLS * PX, filas * PX), (0, 0, 0, 0))
    for i, (_, t) in enumerate(teselas):
        atlas.paste(t, ((i % COLS) * PX, (i // COLS) * PX))
    lib = RAIZ / "web" / "lib"
    atlas.save(lib / "escudos.webp", "WEBP", quality=82, method=6)
    (lib / "escudos.json").write_text(json.dumps({"cols": COLS, "px": PX, "filas": filas, "idx": {str(c): i for i, (c, _) in enumerate(teselas)}}, separators=(",", ":")))
    print(f"{len(ids)} clubes pedidos, {len(teselas)} escudos en el atlas ({atlas.width}x{atlas.height})")


if __name__ == "__main__":
    main()
