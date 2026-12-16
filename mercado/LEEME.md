# Mercado · inteligencia de valor de futbolistas

## Qué hay aquí
- `pipeline.py` baja dos bases abiertas derivadas de Transfermarkt (dcaribou/transfermarkt-datasets y
  salimt/football-datasets), las une, entrena, corre la prueba retrospectiva y escribe `web/datos/`.
- `modelo.py` es el modelo de precisión: gradient boosting por cuantiles (LightGBM) sobre ~40
  variables por jugador-año, más la prueba retrospectiva de origen móvil y la calibración de bandas.
- `web/` es el sitio estático: mapa, radar, explorador, club, ficha de jugador, lista y metodología.
  Netlify lo copia a `/mercado/`.

## Cómo correrlo
    pip install pandas numpy lightgbm
    python3 mercado/pipeline.py                 # ~30 min: descarga, prueba retrospectiva, entrenamiento, exportación
    python3 mercado/pipeline.py --sin-descarga --sin-retro   # ~4 min: reutiliza datos crudos y la última prueba
    cd mercado/web && python3 -m http.server    # http://localhost:8000

## Decisiones de fondo (y por qué)
- **Euros corrientes, sin deflactor.** Se probó descontar un índice del mercado (500 y 5,000
  jugadores más caros): la precisión no mejoró y el valor máximo quedó peor calibrado, porque la
  élite se infló mucho más que el resto en 2017-2019. Sin deflactor hay un supuesto menos.
- **Modelos directos por horizonte y por cuantil** (1, 3, 5 y 8 años; p10, p50, p90), no una
  cadena año a año: los errores no se componen y cada banda se calibra contra el pasado.
- **Sesgo de selección.** La fuente A sólo incluye a un jugador si alguna vez llegó a una liga
  cubierta; sus fotos anteriores a esa entrada se excluyen de entrenamiento y evaluación.
- **Valor máximo calibrado.** El modelo del máximo a 8 años se corrige con una prueba fuera de
  muestra (`calibrar_pico`), porque sin corregir era optimista.
- **Bandas calibradas fuera de muestra.** Se ensanchan con el error de la prueba retrospectiva; la
  cobertura que se publica deja fuera el año que evalúa.
- **Lo que se probó y no mejoró:** modelos más grandes o más chicos, identidad del club como
  variable, nacionalidad, fechas de debut en selección (la fuente no las trae). El techo lo ponen
  los datos públicos.

## Qué muestra el producto (decisión de diciembre de 2026)
El error a tres años no baja de ~65% ni con más datos, más variables u otros modelos (ver Metodología
en el sitio). Por eso la página se enfoca en lo que tiene evidencia:

- **A un año:** una cifra, con rango y nivel de fiabilidad (1 a 5; error medido de 22% a 54%).
- **A dos años o más:** sólo el rango y el lugar en el ranking de revalorización dentro del grupo de
  edad. No se muestra cifra central.
- **Precio de traspaso estimado**, plantillas a un año y tableros de apuestas y alertas.

## Club actual, escudos y alineación
- **Club vigente:** el campo "club actual" de las fuentes se queda viejo; `pipeline.cargar` lo corrige con el
  destino del último movimiento conocido (traspaso, cesión o regreso). Las fuentes no se actualizan desde
  septiembre de 2026: lo ocurrido después no está.
- **Escudos:** `python3 mercado/escudos.py` (después de `pipeline.py`) baja los escudos del servidor de imágenes
  de Transfermarkt y arma `web/lib/escudos.webp` + `escudos.json`. Son marcas de cada club.
- **Alineación:** la vista de club muestra un 4-3-3 con el jugador más valioso por puesto. Al tocar un puesto se
  ven los jugadores actuales y fichajes recomendados: misma posición, precio estimado dentro de lo que el club
  ha pagado (1.25 veces su fichaje más caro en 5 años), y que no vengan de un club muy superior salvo libres o
  con contrato por vencer. Todo se calcula en el navegador (`fichajes` en `app.js`).

## Fuentes adicionales (rastreo de noviembre de 2026)
Un rastreo con agentes revisó más de 60 conjuntos de datos abiertos; cada uno fue re-medido por un
verificador independiente (cruce con ids de Transfermarkt, fechado, riesgo de fuga). Integrados:

| Qué | De dónde | Dónde se usa |
|---|---|---|
| Partidos, goles y convocatorias por temporada en 1,643 competiciones | salimt (`player_performances`) | `fuentes.rendimiento` |
| 1.1 M de traspasos, cesiones y retornos con valor en la fecha | salimt (`transfer_history`) | `fuentes.historial_traspasos`, `precio.py` |
| Traspasos con cuota 2005-2024, 50 ligas | Zenodo 17921143 (CC BY 4.0) | `precio.py` |
| Media, potencial, contrato, cláusula y salario estimados (FIFA 15 a FC 26) | espejos abiertos de sofifa | `fuentes.ea` |
| Nivel de liga, puesto y puntos por partido del club | salimt (`team_competitions_seasons`) | `fuentes.tabla_club` |
| Elo del club el 1-jul | espejo abierto de ClubElo | `fuentes.elo` |

`derivados/` guarda las tablas pequeñas ya procesadas que no se pueden regenerar con una sola descarga:
el cruce sofifa↔Transfermarkt, la serie EA por jugador-año, la tabla de club por año conocido y el Elo
por club. Los originales de EA pesan gigas y no se vuelven a bajar.

Verificados y **no** integrados todavía, porque cubren pocos jugadores o pocos años: xG de FBref y
Understat (sólo 5-6 ligas), salarios de Capology/FBref (Big-5 desde 2020), guía salarial de la MLS,
Fantasy Premier League, premios. Bloqueados por protección contra robots, que no se evadió: fbref.com,
capology.com, sofascore.com, sofifa.com.

**Resultado medido:** con todas estas fuentes el error típico casi no cambia (a 3 años 66.1% contra
66.7%); mejora el orden entre jugadores y la calidad de las apuestas. El valor de Transfermarkt ya
incorpora casi toda la información pública.

Riesgo legal a tener presente: casi todo es scraping de Transfermarkt o sofifa redistribuido por
terceros, con licencias desiguales. Sirve para análisis propio; venderlo es otra conversación.

## Peso de los datos
`web/datos/det/` son 256 archivos con el detalle por jugador (historia, curvas, fichajes, lesiones,
precedentes); la página pide sólo el que necesita. Pesan ~40 MB y se regeneran completos en cada corrida.
