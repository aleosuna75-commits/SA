"""
Observar con corrección temporal del encabezado de ESPN para la vuelta de la final (401938872).
ESPN dejó status=STATUS_FULL_TIME (period 2) a los 90' aunque su propia jugada a jugada narra el tiempo
extra. Mientras siga así, el estado, el periodo, el reloj y el marcador del evento del scoreboard se
reconstruyen desde la jugada a jugada (commentary) y las jugadas (details) de ESPN. Nada se inventa:
si ESPN corrige su encabezado, no se toca nada.
"""
import re, sys, json
sys.path.insert(0, "/home/user/SA/ligamx")
import vivo

PID = "401938872"
SUMMARY = f"{vivo.ESPN}/summary?event={PID}"
IDA = {"GDL": 1, "CAZ": 2}            # ida: Cruz Azul 2-1 Chivas


def _textos(summary):
    return [((c.get("time") or {}).get("displayValue") or "", c.get("text") or "") for c in summary.get("commentary") or []]


def corregir(e, pedir):
    st = e.get("status") or {}
    tipo = st.get("type") or {}
    if tipo.get("name") != "STATUS_FULL_TIME":
        return None                               # ESPN ya corrigió (o es otro estado): no se toca
    s = pedir(SUMMARY)
    tx = _textos(s)
    todo = " || ".join(t for _, t in tx)
    if "Extra Time begins" not in todo:
        return None
    comp = e["competitions"][0]
    ids = {c["team"]["id"]: c for c in comp["competitors"]}
    goles = {k: 0 for k in ids}
    for d in comp.get("details") or []:
        if d.get("scoringPlay") and not d.get("shootout"):
            tid = (d.get("team") or {}).get("id")
            if tid in goles:
                goles[tid] += 1
    fin = next((t for _, t in tx if t.startswith("Match ends")), None)
    tanda_fin = next((t for _, t in tx if "Penalty Shootout ends" in t), None)
    tanda = any("Penalty Shootout begins" in t or "shootout" in t.lower() for _, t in tx)
    if tanda_fin or (fin and tanda):
        estado, nombre, periodo = "post", "STATUS_FINAL_PEN", 5
    elif fin:
        estado, nombre, periodo = "post", "STATUS_FINAL_AET", 4
    elif tanda:
        estado, nombre, periodo = "in", "STATUS_SHOOTOUT", 5
    elif "Second Half Extra Time ends" in todo:
        estado, nombre, periodo = "in", "STATUS_END_OF_EXTRATIME", 4
    elif "Second Half Extra Time begins" in todo:
        estado, nombre, periodo = "in", "STATUS_SECOND_HALF_EXTRA_TIME", 4
    elif "First Half Extra Time ends" in todo:
        estado, nombre, periodo = "in", "STATUS_HALFTIME_ET", 3
    else:
        estado, nombre, periodo = "in", "STATUS_FIRST_HALF_EXTRA_TIME", 3
    # el reloj: el minuto más avanzado del tiempo extra (ESPN mete tarde cambios fechados «90'»)
    def _clave(m):
        x = re.match(r"(\d+)'(?:\+(\d+)')?", m or "")
        return (int(x.group(1)), int(x.group(2) or 0)) if x else (0, 0)
    extra_min = [m for m, _ in tx if _clave(m)[0] > 90]
    reloj = max(extra_min, key=_clave) if extra_min else "91'"
    mm = re.match(r"(\d+)'(?:\+(\d+)')?", reloj)
    seg = (int(mm.group(1)) + int(mm.group(2) or 0)) * 60.0 if mm else None
    st["type"] = dict(tipo, name=nombre, state=estado, completed=(estado == "post"),
                      detail=f"corregido desde la jugada a jugada de ESPN ({nombre})", shortDetail=reloj)
    st["period"] = periodo
    st["displayClock"] = reloj
    if seg is not None:
        st["clock"] = seg
    e["status"] = st
    comp["status"] = st
    for tid, c in ids.items():
        ab = (c.get("team") or {}).get("abbreviation")
        c["score"] = str(goles[tid])
        if ab in IDA:
            c["aggregateScore"] = float(IDA[ab] + goles[tid])
        c["winner"] = None if estado == "in" else c.get("winner")
    if estado == "post" and nombre == "STATUS_FINAL_AET":
        a, b = list(ids.values())
        ga, gb = goles[a["team"]["id"]], goles[b["team"]["id"]]
        a["winner"], b["winner"] = ga > gb, gb > ga
    if nombre == "STATUS_FINAL_PEN":
        for c in ids.values():
            c["winner"] = None            # quién ganó la tanda: sólo si ESPN la publica (shootoutScore)
    return f"{nombre} p{periodo} {reloj} " + " ".join(f"{(c.get('team') or {}).get('abbreviation')}={goles[t]}" for t, c in ids.items())


_ultimo = [None]


def pedir(url, *a, **k):
    d = vivo.pedir_json(url, *a, **k)
    if "/scoreboard" in url and isinstance(d, dict):
        for e in d.get("events") or []:
            if str(e.get("id")) == PID:
                try:
                    r = corregir(e, vivo.pedir_json)
                except Exception as ex:
                    r = f"no se pudo corregir ({type(ex).__name__}: {ex})"
                if r != _ultimo[0]:
                    vivo.log(f"corrección tiempo extra: {r}")
                    _ultimo[0] = r
    return d


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "prueba":
        d = pedir(f"{vivo.ESPN}/scoreboard?dates=20261213")
        crudas = [c for c in (vivo.normalizar_evento(e) for e in d["events"]) if c]
        for c in crudas:
            print({k: c[k] for k in ("id", "estado", "estado_espn", "periodo", "minuto", "anadido", "gl", "gv", "global_l", "global_v", "gana")})
            print([(j["min"], j["anadido"], j["clase"], j["lado"], j["jugador"]) for j in c["jugadas"] if j["clase"] == "gol"])
        sys.exit(0)
    sys.exit(vivo.observar(motor=vivo.Motor(pedir=pedir)))
