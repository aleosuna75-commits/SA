# Estado: pronósticos automáticos para todos los GP (pedido 9/11/2026)

Pedido: hacer Brasil (ya corrido el 6-8/11: se hace en retrospectiva, cada paso sólo con datos previos a su sesión) y que todo se
actualice solo para los GP restantes: Las Vegas (1300), Qatar (1301), Abu Dhabi (1302). Una sola URL (Artifact
https://claude.ai/artifact/A5ptCSyCPL7Eb63tt5U6zJ) que muestre el GP en curso + archivo; temas por GP.

- [x] Workflow wngpp26f1 (hora límite 05:30 UTC): gp_pipeline.py (auto/retro/pasos, gps/<slug>/, meta.json, post_carrera nuevo)
      + web/plantilla.html + temas + construir_web.py + publicar_sitio.py multi-GP
- [x] Verificación adversarial (sin fugas en retro, evaluaciones correctas, página por tema)
- [x] Publicar: Artifact con reglas db para gp, live, postqualy, carrera, vueltas, postcarrera, meta; sembrar docs de mexico2026 y
      brasil2026 y meta/actual; sitio Netlify; commit
- [x] Tareas programadas por sesión para 1300/1301/1302 (tras FP2, tras FP3, qualy−12 min en vivo, post-qualy, post-carrera)

## RUNBOOK de las tareas programadas (cada una dispara un turno en esta sesión)
Artifact: https://claude.ai/artifact/A5ptCSyCPL7Eb63tt5U6zJ — publicar SIEMPRE con file_path `f1_austin/web/index.html` (misma URL).
Docs: archivo `gps/<slug>/X.json` → colección/doc_id: gp.json→gp, live_qualy.json→live, post_qualy.json→postqualy, carrera.json→carrera,
vueltas.json→vueltas, post_carrera.json→postcarrera; `gps/meta.json`→meta/actual. Antes de escribir un doc existente, leer su versión
(ArtifactData get) y pasar if_version; los nuevos van sin if_version. Agrupar en un batch.
Publicar = docs (batch) + `python3 construir_web.py` + Artifact publish de f1_austin/web/index.html + `python3 publicar_sitio.py` + commit/push.

- RB-1 post-FP2: `python3 gp_pipeline.py auto`; leer `gps/ultimo_auto.json`. Si trae `reintentar`, programar send_later en `reintentar_utc`
  con este mismo RB-1. Publicar los `docs_a_publicar`. Avisar al usuario el Top 10 de qualy pronosticado (corto).
- RB-2 FP3 −12 min: lanzar en segundo plano (run_in_background) el comando de FP3 de `python3 gp_pipeline.py comandos <mk>`
  (respaldo por si OpenF1 bloquea con 401). Nada visible.
- RB-3 post-FP3: `python3 gp_pipeline.py auto` (paso fp3; si OpenF1 da 401 reconstruye desde la grabación). Publicar. Avisar qué cambió.
- RB-4 qualy −12 min: lanzar en segundo plano el colector de qualy de `comandos <mk>` (si se cae, relanzar igual: tiene --precargar).
  Relevo hasta que el snapshot diga estado "terminada": esperar cambios (helper scratchpad/live/esperar_snapshot.sh adaptado a
  gps/<slug>/live_qualy.json, copiando a un archivo fijo antes de enviarlo), ArtifactData set de live/<slug> cada ~70 s y
  construir_web.py + publish cada ~4 min. Al terminar: buscar penalizaciones y sustituciones (WebSearch) → `gps/<slug>/ajustes.json`;
  `python3 gp_pipeline.py auto` (post_qualy: evaluación + carrera + vuelta a vuelta); publicar; avisar resultado vs pronóstico y Top 10 de carrera.
- RB-5 carrera −3 h: revisar parrilla oficial (OpenF1 starting_grid / prensa: pit lane, penalizaciones, lluvia). Si cambió, actualizar
  ajustes.json, `auto` (post_qualy se repite), publicar y avisar. Si no, nada visible.
- RB-6 carrera +2 h 15 min: `python3 gp_pipeline.py auto` (post_carrera; si no está el resultado oficial, programar reintento +1 h).
  Publicar (incluye meta). Avisar cómo le fue al modelo en la carrera.

02:45 UTC 9/11: Artifact v19 'Pole F1 2026' publicado (multi-GP, 7 reglas db); 13 docs sembrados (mexico2026, brasil2026, meta/actual).
02:37 UTC 9/11: 18 tareas programadas (send_later a esta sesión), UTC:
 Las Vegas: RB-1 20/11 05:40 · RB-2 21/11 00:18 · RB-3 21/11 01:50 · RB-4 21/11 03:48 · RB-5 22/11 01:00 · RB-6 22/11 06:15
 Qatar:     RB-1 27/11 18:40 · RB-2 28/11 14:18 · RB-3 28/11 15:50 · RB-4 28/11 17:48 · RB-5 29/11 13:00 · RB-6 29/11 18:15
 Abu Dabi:  RB-1 04/12 14:40 · RB-2 05/12 10:18 · RB-3 05/12 11:50 · RB-4 05/12 13:48 · RB-5 06/12 10:00 · RB-6 06/12 15:15
Resultados retro/evaluación: Brasil qualy 6/10 (pole NOR; modelo ANT), carrera 9/10 con ganador NOR ✓ y podio 2/3; México carrera 7/10
(ganó VER; modelo HAM), podio 1/3.

## Mejora continua (pedido 9/11 ~02:45 UTC): "que mejore automáticamente tras cada sesión"
Workflow wf6fu1mrp (hora límite 06:30 + verificación 07:30 UTC): paso post_fp1 + pronóstico preliminar de carrera tras cada práctica
(historial.json por GP), ciclo campeón/retador `mejora_modelos.py ciclo` tras cada carrera (adopta sólo si mejora > z_crit EE [corregido: era 1 EE] y no
empeora en los últimos 8 GP; bitácora en modelos/bitacora.json → doc bitacora/actual), sección "Evolución del modelo" en la página.
- [x] Integrar: reglas db nuevas (historial, bitacora), publicar, runbook RB-0 (post-FP1) y RB-7 (mejora tras carrera),
      tareas nuevas: post-FP1 (LV 20/11 01:50, QAT 27/11 14:50, ABU 04/12 10:50 UTC) y RB-7 (LV 22/11 08:00, QAT 29/11
      20:00, ABU 06/12 17:00 UTC); RB-6 pasa a `F1_SIN_MEJORA=1 ... auto`

## Mejora continua tras cada sesión (pedido 9/11/2026: "que mejore automáticamente tras cada sesión")
- [x] Paso `post_fp1` (qualy sólo con FP1 + historial, `--fp1`) y carrera PRELIMINAR en post_fp1/pre_qualy/fp3 (parrilla =
      qualy pronosticada; `preliminar: true`); post_qualy la reemplaza. `historial.json` por GP (fases FP1/FP2/FP3/Q y cambios).
- [x] `mejora_modelos.py` (campeón/retador; modelos/registro.json, config_activa.json, bitacora.json, cache/) y paso `mejora`
      en `auto` tras post_carrera (una vez por GP).
- [x] México y Brasil: historial.json rellenado en retro sin fugas (`gp_pipeline.py historial <mk>`).
- [ ] Artifact: agregar reglas db para las colecciones nuevas `historial` y `bitacora` y sembrar historial/mexico2026,
      historial/brasil2026, bitacora/actual (+ republicar carrera/mexico2026, carrera/brasil2026 con `preliminar: false`,
      y meta/actual). La página ya los muestra (#trayecto "Cómo cambió el pronóstico" y #evolucion "Evolución del modelo").
- [x] Tareas programadas RB-0 (post-FP1) — sugeridas, UTC: Las Vegas 20/11 01:50 · Qatar 27/11 14:50 · Abu Dabi 04/12 10:50.
      Sin RB-0, la RB-1 corre post_fp1 + pre_qualy juntos (≈ +8 min; historial igual completo).

Verificación adversarial (9/11 04:30–05:15 UTC): sin fugas (filas de los 89 GP previos idénticas con y sin los datos de
Brasil; FP1/FP2/FP3 preliminares sólo con su corte), México FP2/FP3 y Brasil FP3/carrera se reproducen idénticos. La regla
"> 1 EE" adoptaba ruido (RF idéntico con otra semilla: 7/30 pasaban; Monte Carlo: 4/12) -> regla corregida (abajo); las
adopciones rf_fijo del primer ciclo (qualy FP1 y FP3, z 1,42 y 2,05: dentro del ruido de semilla) se revirtieron (ningún
pronóstico publicado las usó) y el ciclo se rehizo: 0 adopciones, racecraft_form3 descartado. auto: mejora va al final;
F1_SIN_MEJORA; post_fp1 tardío ya no pisa carrera.json de una fase posterior. Página: lista de candidatos rota a 390 px
(columna de nombre de 20 px) corregida.

Cambios al RUNBOOK (verificados 9/11 ~05 UTC; además de lo anterior):
- TODAS las corridas de `auto` con modelos (RB-0, RB-1, RB-3, fin de RB-4, RB-7) van con run_in_background y se espera a que
  termine (pre_qualy ≈ 8 min + carrera preliminar ≈ 2 min + descarga: pasa el tope de 10 min de una llamada en primer plano).
- RB-0 post-FP1 (nuevo; fin de FP1 + 20 min. UTC: Las Vegas 20/11 01:50 · Qatar 27/11 14:50 · Abu Dabi 04/12 10:50):
  `python3 gp_pipeline.py auto` en segundo plano (post_fp1: descarga + `modelo_qualy_austin.py <mk> --fp1` + carrera
  PRELIMINAR; ≈ 10–12 min con la selección automática; la FP2 empieza 2 h 30 después del fin de la FP1). Leer `gps/ultimo_auto.json`. Si trae
  `reintentar` con hora, send_later con este RB-0 a esa hora; si `reintentar_utc` es null lo recoge RB-1 (post_fp1 no
  bloquea a pre_qualy). Publicar `docs_a_publicar` (gp/<slug> fase FP1, carrera/<slug> con preliminar: true,
  historial/<slug>, meta/actual) igual que RB-1 (docs + construir_web + Artifact + publicar_sitio + commit). Avisar corto:
  Top 10 de qualy con sólo la FP1 y ganador PRELIMINAR (parrilla = qualy pronosticada).
- RB-1 / RB-3: además de gp publican carrera (preliminar) e historial. Avisar qué cambió (historial.fases[-1].cambios).
- RB-4: post_qualy publica también historial (fase Q: carrera con la parrilla real, preliminar: false). `auto` sólo corre
  post_qualy desde fin de qualy + 10 min (LV 05:10 UTC): si se llama antes y no aparece post_qualy, repetir a esa hora.
- RB-6 (carrera + 2 h 15): `F1_SIN_MEJORA=1 python3 gp_pipeline.py auto` (sólo post_carrera, ~1 min; el ciclo de mejora
  NO corre aquí). Publicar y avisar como antes. Si OpenF1 aún no tiene el resultado: reintento +1 h (igual).
- RB-7 mejora (nuevo; carrera + 4 h, para que Jolpica ya tenga la carrera. UTC: Las Vegas 22/11 08:00 · Qatar 29/11 20:00 ·
  Abu Dabi 06/12 17:00): `python3 gp_pipeline.py auto` en segundo plano (timeout 2 h): repite post_carrera ("sin
  cambios") y corre `mejora` (descarga, `mejora_modelos.py ciclo`, presupuesto F1_PRESUPUESTO_MEJORA = 40 min; normal
  5–10 min porque la cache sólo recalcula el GP nuevo). Leer `gps/ultimo_auto.json`: publicar bitacora/actual
  (modelos/bitacora.json; leer versión y pasar if_version) + meta si cambió; construir_web + Artifact + publicar_sitio +
  commit. Avisar: adopciones nuevas (bitacora.cambios con fecha de hoy: tarea, de → a, diferencia, EE, z) o "sin
  cambios: el modelo vigente sigue siendo el mejor" (+ 1 línea con aciertos del GP de bitacora.evolucion). Si la acción
  mejora falló o `ultimo_ciclo.sin_tiempo` no está vacío: un reintento con `python3 gp_pipeline.py paso mejora <mk>
  --forzar` en segundo plano 2 h después (antes de la FP1 del GP siguiente − 2 h); si no hubo carrera en Jolpica, la tarea
  carrera la toma el ciclo siguiente. `mejora` es una vez por GP y en `auto` corre siempre al final (después de los pasos
  de un GP en curso).
- Regla de adopción (corregida en la verificación): mejora > z_crit EE con z_crit = max(2, Bonferroni unilateral 10 % sobre
  los k retadores; 2,33 con 10, 2,47 con 15), sin empeorar en los últimos 8 GP, y confirmada con 3 semillas (campeón:
  producción + 1, 2; retador: producción + 3, 4; en carrera el EE suma el ruido de semilla del Monte Carlo).
- Un agente puede proponer variantes: `python3 mejora_modelos.py agregar-candidato '<json>'` (se evalúan en el próximo
  ciclo y sólo se adoptan si pasan esa regla).
05:15 UTC 9/11: Artifact v20 (9 reglas db), docs historial/{mexico2026,brasil2026}, bitacora/actual v1, carrera/mexico2026 v5,
carrera/brasil2026 v2, meta/actual v2. Tareas nuevas: RB-0 LV 20/11 01:50 · QAT 27/11 14:50 · ABU 04/12 10:50; RB-7 LV 22/11 08:00 ·
QAT 29/11 20:00 · ABU 06/12 17:00 (UTC). Total 24 tareas programadas. Primer ciclo de mejora (regla corregida): 0 adopciones.

20/11 02:25 UTC · Las Vegas RB-0: primer intento 401 de OpenF1 (01:51); reintento 02:23 bajó los datos pero la FP1 fue con lluvia (36 de 84 registros de clima con lluvia, todos en neumático WET) y sólo hay 20 vueltas de instalación sin tiempo: `modelo_qualy_austin.py 1300 --fp1` termina con «datos de sólo 0 pilotos». No hay pronóstico con sólo la FP1 y NO se reintenta más: lo recoge RB-1 (05:40 UTC, tras la FP2; post_fp1 no bloquea a pre_qualy). Si la FP2 también sale mojada, avisar al usuario que el pronóstico de qualy se apoya sólo en el historial.
20/11 05:55 UTC · Las Vegas RB-1: pre_qualy ok (610 s). La FP2 se rodó en mojado (413 vueltas, 376 con tiempo, compuestos INTERMEDIATE y WET): el pronóstico de qualy usa ritmo en lluvia. Top 10: RUS (pole 42%), LEC, ANT, NOR, HAM, VER, HAD, PIA, GAS, COL; carrera preliminar: RUS 26.9%, LEC 23.8%, ANT 17.6%. Publicado: gp/carrera/historial lasvegas2026 (v1) y meta/actual v4; Artifact V22. post_fp1 sigue fallando (FP1 sin tiempos) y no bloquea.
21/11 02:06 UTC · Las Vegas RB-3: fp3 ok (805 s). La FP3 fue en seco (631 vueltas, 558 con tiempo, MEDIUM y SOFT). Top 10: RUS (pole 40.6%), LEC, ANT, NOR, VER, HAM, HAD, GAS, PIA, LAW. Cambios frente a la FP2: VER 6→5, HAM 5→6, GAS 9→8, PIA 8→9, LAW 11→10, COL 10→11. Carrera preliminar: RUS 26.5%, ANT 19.3%, LEC 18.5%. Publicado: gp/carrera/historial v2, meta/actual v5; Artifact V23. Qualy 04:00 UTC: RB-4 a las 03:48 (coincide con el vivo de la Liga MX del viernes).
21/11 07:00 UTC · Las Vegas RB-4: qualy relevada en vivo (live/lasvegas2026 v1 a v28, sólo con cambios de contenido, cada ~150 s) en paralelo con el vivo de la Liga MX. Resultado provisional del cronometraje: ANT pole, VER, RUS, NOR, HAD, LIN, PIA, LAW, GAS, COL; LEC 11 y HAM 12 fuera en Q2. post_qualy (05:11, 137 s): 8 de 10 en Q3, pole fallada (ANT era P3 con 13%), error medio 2.18, Spearman 0.875. Carrera con la parrilla real: ANT 38.6%, VER 28.1%, RUS 11.7%, NOR 11.0%. Publicado: postqualy y vueltas v1, carrera e historial v3, meta v6; Artifact V24. Sin penalizaciones confirmadas en prensa (ajustes.json vacío): RB-5 revisa la parrilla oficial. La sesión estuvo parada de 05:07 a 06:55 UTC (límite de uso tras ~75 despertares en 6 h): el aviso al usuario salió con retraso.
22/11 01:15 UTC · Las Vegas RB-5: la parrilla oficial (OpenF1 starting_grid) difiere de la qualy por cinco penalizaciones de unidad de potencia: ANT 1 → 6, PIA 7 → 17, SAI 14 → 20, STR y BEA al fondo; Verstappen hereda la pole (prensa: Crash.net, PlanetF1, RacingNews365; en ajustes.json). post_qualy forzado con la parrilla oficial: VER 38.5% de ganar, ANT 19.0%, RUS 15.9%, NOR 13.9%, HAD 8.0%. Publicado: postqualy y vueltas v2, carrera e historial v4, meta v7; Artifact V25.
22/11 06:55 UTC · Las Vegas RB-6: primer intento 06:16 sin resultado en OpenF1; reintento 06:49 ok. Carrera: VER, NOR, PIA, ANT, GAS, COL, HAM, SAI, RUS, LEC. El simulador acertó al ganador (VER, 38.5%), 2 de 3 del podio y 7 de 10 de los puntos; error medio 4.05 lugares, Spearman 0.677; paradas acertadas en 16 de 19; 149 rebases reales contra 47.6 esperados (subestima mucho los rebases en Las Vegas). Publicado: postcarrera v1, meta v8; Artifact V26. RB-7 (mejora) a las 08:00 UTC.
22/11 08:15 UTC · Las Vegas RB-7: ciclo de mejora (459 s, 4 GP evaluados, 50 candidatos): 0 adopciones en qualy_fp1/fp2/fp3 y carrera; validación de carrera NDCG@10 0.8895 (68 GP). Publicado: postcarrera v2, bitacora/actual v2, meta v9; Artifact V27. Próxima revisión: Qatar (29/11 18:15 UTC). Las Vegas cerrado; siguientes tareas: Qatar RB-0 27/11 14:50 UTC.
27/11 14:52 UTC · Qatar RB-0: OpenF1 en 401 («Live F1 session in progress») aunque la FP1 terminaba a las 14:30; `auto` no pudo leer el calendario (siguió con lasvegas2026, sin acciones ni `reintentar`). Reintento programado a las 15:25 UTC (trig_01UuPaeXDNbXChuKviJhgakE); si sigue en 401, lo recoge RB-1 (18:40).
27/11 15:35 UTC · Qatar RB-0 (reintento): OpenF1 ya abierto, pero `auto` falló con FileNotFoundError en cache/sessions_2026.json: **el contenedor se reinició y se perdió cache/ (no va a git), modelos/cache/ y los .pkl**. Se lanzó `python3 descarga_datos.py` (todo lo que falte, OpenF1 2023-2026 + Jolpica) en segundo plano; después se repite `auto`. Si un reinicio vuelve a borrar la caché: correr `descarga_datos.py` FUERA de una sesión en vivo (OpenF1 da 401 durante las sesiones) y antes del siguiente paso del runbook; `mejora_modelos.py` recalcula modelos/cache/ solo (más lento la primera vez).
27/11 16:10 UTC · Qatar RB-0 hecho tras recuperar la caché (descarga_datos.py: 796 archivos en 8 min; descarga_carreras.py: 91 carreras) y reinstalar lightgbm, xgboost y websocket-client (faltaban tras el reinicio; la carrera preliminar fallaba con KeyError 'fecha' porque degradacion.tabla_estrategia necesita los race_* de descarga_carreras.py). post_fp1 forzado: qualy con la FP1 (pole ANT 38.1%, RUS 20.7%, NOR 13.8%, VER 11.0%) y carrera PRELIMINAR (ganador ANT 35.7%, RUS 19.3%, NOR 15.1%). Publicado: gp/qatar2026 v1, carrera/qatar2026 v1, historial/qatar2026 v1, meta/actual v10; Artifact V28; sitio.
27/11 18:55 UTC · Qatar RB-1: pre_qualy ok. Pole ANT 42.1%, RUS 21.7%, NOR 12.8%, VER 9.1%; Top 10 ANT RUS NOR VER PIA HAM LEC HAD LAW LIN (sube PIA 7→5 y HAM 8→6; baja HAD 5→8). Carrera preliminar: ANT 35.8%, RUS 19.7%, NOR 14.0%, VER 12.8%. Publicado: gp/qatar2026 v2, carrera/qatar2026 v2, historial/qatar2026 v2, meta/actual v11; Artifact V29; sitio.
28/11 16:20 UTC · Qatar RB-2/RB-3: FP3 grabada completa (live/crudo_fp3_qatar2026.jsonl, 14 174 mensajes, 0 errores). post-FP3 (`auto`, paso fp3, 902 s): pole ANT 41.1%, RUS 23.4%, NOR 13.5%, VER 9.4%, HAD 5.7%; Top 10 ANT RUS NOR VER HAD PIA HAM LEC LIN LAW (sube HAD 8→5; bajan PIA 5→6, HAM 6→7, LEC 7→8). Carrera preliminar: ANT 35.7%, RUS 19.6%, NOR 13.9%, VER 12.7%, HAD 7.1%. Publicado: gp/qatar2026 v3, carrera/qatar2026 v3, historial/qatar2026 v3, meta/actual v12; Artifact V30; sitio. Siguiente: RB-4 qualy 17:48 UTC.
28/11 19:20 UTC · Qatar RB-4: qualy relevada en vivo (live/qatar2026 v1 a v28, con cambios de contenido cada ≥100–140 s). Resultado provisional del cronometraje: RUS pole (1:21.695), ANT, NOR, PIA, HAD, VER, LEC, LIN, HAM, LAW. post_qualy (19:11, 162 s): 10 de 10 en Q3, 6/6 eliminados de Q1 y 6/6 de Q2, 8 posiciones exactas, error medio 1.09, Spearman 0.965; pole fallada (ANT 41%; RUS era P2 con 23%). Penalización de Pérez (5 lugares, Las Vegas) en ajustes.json: clasificó P22, no cambia. Carrera con la parrilla real: RUS 32.8%, ANT 28.6%, NOR 13.6%, PIA 7.7%, VER 6.9%, HAD 6.6%; 3 paradas. Publicado: postqualy y vueltas v1, carrera e historial v4, meta v13; Artifact V32; sitio. Durante el relevo el hook de parada pidió commit en cada turno (el colector escribe continuo): un commit por evento. Siguiente: RB-5 29/11 13:00 UTC (parrilla oficial).
29/11 13:20 UTC · Qatar RB-5: la parrilla oficial (OpenF1 starting_grid, session 11424) difiere de la qualy en un caso: Câmara 3 lugares por estorbar a Bortoleto en la Q2 (P15 → P18; suben HUL, SAI, ALB). Prensa: formula1.com, Crash.net, Grande Prêmio (en ajustes.json). post_qualy repetido (124 s) ya con la qualy oficial de OpenF1 (sin "provisional"): mismas métricas (10/10 Q3, error medio 1.09). Carrera sin cambios arriba: RUS 32.8 %, ANT 28.6 %, NOR 13.6 %, PIA 7.7 %, VER 6.9 %, HAD 6.6 %. Publicado: postqualy y vueltas v2, carrera e historial v5, meta v14; Artifact V33; sitio.
29/11 18:55 UTC · Qatar RB-6: primer intento 18:16 sin resultado en OpenF1; reintento 18:50 ok (12 s). Carrera: ANT, RUS, PIA, VER, NOR, HAM, LEC, HAD, LAW, BOR (fuera: LIN, ALO, STR). Falló el ganador (favorito RUS 32.8 %; ganó ANT con 28.6 %, salía 2.º); podio 2/3, puntos 9/10, 1 exacto, error medio 1.68, Spearman 0.960. Paradas: el simulador esperaba 3 y lo común fue 2 (0/18 aciertos; primera parada con error medio de 11.9 vueltas): sesgo de estrategia para Lusail a revisar en la mejora. Rebases 33 reales vs 33.6 esperados. Publicado: postcarrera v1, meta v15; Artifact V34; sitio. RB-7 (mejora) a las 20:00 UTC.
29/11 20:45 UTC · Qatar RB-7: ciclo de mejora (2409 s, presupuesto 40 min agotado: la cache de modelos/cache se recalculó en parte tras el reinicio del contenedor de la madrugada). 0 adopciones en qualy_fp1/fp2/fp3 y carrera; validación de carrera NDCG@10 0.8888 (70 GP). Quedaron sin evaluar por tiempo: qualy_fp2 (rf_sin_circuito, rf_sin_sectores) y 6 retadores de qualy_fp3 → reintento `paso mejora 1301 --forzar` programado 22:45 UTC (trig_01V6W5QRdd9QxRiM7wBrWv96). Publicado: bitacora/actual v3, meta v16; Artifact V35; sitio. Qatar casi cerrado; siguiente: Abu Dabi RB-0 04/12 10:50 UTC.
29/11 23:10 UTC · Qatar RB-7 (reintento, 1001 s): evaluados los 8 retadores que quedaron sin tiempo; 0 adopciones, sin_tiempo vacío. Publicado: bitacora/actual v4, meta v17; Artifact V36; sitio. Qatar cerrado; siguiente: Abu Dabi RB-0 04/12 10:50 UTC.
04/12 10:52 UTC · Abu Dabi RB-0: OpenF1 en 401 tras la FP1 (como en Qatar); `auto` devolvió reintentar 11:20. Reintento programado 11:22 UTC (send_later). Caché y paquetes intactos tras los reinicios del contenedor.
04/12 11:35 UTC · Abu Dabi RB-0 (reintento 11:22, OpenF1 ya abierto; post_fp1 616 s): qualy con la FP1 (Ridge): pole VER 38.6 %, NOR 21.0 %, ANT 13.7 %, PIA 10.6 %; Top 10 VER NOR ANT PIA LEC RUS HAM HAD LAW LIN. Carrera PRELIMINAR: VER 36.5 %, NOR 20.3 %, ANT 19.1 %; 1 parada. Publicado: gp/carrera/historial abudhabi2026 v1, meta/actual v18; Artifact (GP inicial = Abu Dabi); sitio.
04/12 15:00 UTC · Abu Dabi RB-1: pre_qualy ok (768 s; Random Forest). Pole NOR 42.3 %, VER 22.2 %, PIA 12.4 %, RUS 9.3 %; Top 10 NOR VER PIA RUS ANT HAD LEC HAM GAS LAW (NOR 2→1, VER 1→2, RUS 6→4, ANT 3→5, LEC 5→7, entra GAS y sale LIN). Carrera preliminar: NOR 32.5 %, VER 26.0 %, PIA 13.5 %. Publicado: gp/carrera/historial v2, meta v19; Artifact V38; sitio.
05/12 12:10 UTC · Abu Dabi RB-2/RB-3: FP3 grabada completa (live/crudo_fp3_abudhabi2026.jsonl, 13 577 mensajes, 0 errores). post-FP3 (`auto`, paso fp3, 790 s): pole RUS 41.6 %, NOR 22.9 %, PIA 13.1 %, VER 9.6 %, ANT 5.8 %; Top 10 RUS NOR PIA VER ANT HAD HAM LEC LIN LAW (RUS 4→1, NOR 1→2, VER 2→4, HAM 8→7, LEC 7→8, entra LIN 11→9, sale GAS 9→13). Carrera preliminar: RUS 33.2 %, NOR 21.5 %, PIA 13.5 %, VER 13.2 %; 1 parada. Publicado: gp/carrera/historial abudhabi2026 v3, meta/actual v20; Artifact V39; sitio. Siguiente: RB-4 qualy 13:48 UTC.
05/12 15:30 UTC · Abu Dabi RB-4: qualy relevada en vivo (live/abudhabi2026 v1 a v31, cambios cada ≥120–150 s; bandera roja en Q2 por Bortoleto). El colector (80 min) cerró a las 15:08, 1 min después de la bandera: relanzado 8 min con --precargar para la cola (estado completo al reconectar, sin pérdidas). Resultado: HAD pole (1:23.956), ANT, RUS, VER, PIA, HAM, NOR, LEC, LIN, LAW. post_qualy (161 s): 10 de 10 en Q3, 6/6 eliminados de Q1 y 6/6 de Q2, 9 posiciones exactas, error medio 1.36, Spearman 0.942; pole fallada (HAD P6 con 3 %; RUS P1 con 41.6 % quedó P3). Prensa: sin penalizaciones confirmadas (reprimendas a STR y GAS; BOR podría cambiar componentes) → notas en ajustes.json, RB-5 revisa la parrilla oficial. Carrera con la parrilla real: HAD 31.5 %, ANT 27.0 %, RUS 14.3 %, VER 13.1 %, PIA 5.9 %; 1 parada. Publicado: postqualy y vueltas v1, carrera e historial v4, meta v21; Artifact V40; sitio. Lección: el colector de qualy necesita ≥ 90 min (o relanzarlo al ver la bandera) cuando hay bandera roja. Siguiente: RB-5 06/12 10:00 UTC.
06/12 10:05 UTC · Abu Dabi RB-5: parrilla sin cambios frente a la qualy. OpenF1 starting_grid = orden de qualy (HAD, ANT, RUS, VER, PIA, HAM, NOR, LEC, LIN, LAW … BOR 16, PER 22); RaceFans (05/12 15:51) y Sportstralia dan la misma parrilla, sin salidas desde pits ni penalizaciones por componentes (BOR parte 16.º por la avería en Q2; la única sanción es una multa a Haas por suelta insegura de BEA). ajustes.json sin tocar (post_qualy no se repite). Nada visible. Siguiente: RB-6 15:15 UTC.
06/12 15:16 UTC · Abu Dabi RB-6: OpenF1 aún sin el resultado de la carrera (post_carrera no corrió); reintento programado 16:16 UTC (send_later). meta.json marcó el GP como terminado (sin publicar todavía).
06/12 16:25 UTC · Abu Dabi RB-6 (reintento 16:17, post_carrera 17 s): ganó VER desde P4 (13.1 % en el pronóstico), PIA 2.º, ANT 3.º; el favorito HAD (31.5 %) terminó P8. 8 de 10 en los puntos (fallaron LAW y LIN; entraron GAS y BEA), 1 de 3 en el podio, 3 posiciones exactas, error medio 2.42, Spearman 0.896. Abandonos: LIN, BOR, BOT. Estrategia: el simulador esperaba 1 parada y lo común fueron 2 (acertó 4/19); primera parada con error medio de 5.2 vueltas; rebases 215 reales vs 44.5 esperados (sesgo conocido del simulador, igual que en Qatar). Publicado: postcarrera v1, meta v22; Artifact V41; sitio. Siguiente: RB-7 (mejora, cierre de temporada) 17:00 UTC.
06/12 17:10 UTC · Abu Dabi RB-7 (mejora, 380 s; ciclo 351 s de 40 min): 0 adopciones, sin_tiempo vacío; el modelo vigente sigue siendo el mejor en las cuatro tareas (carrera oficial = base, NDCG@10 0.889 en 70 GP). Publicado: bitacora/actual v5, meta v23; Artifact V42; sitio. TEMPORADA CERRADA (6 GP con el sistema automático: Top 10 de qualy 10, 8, 6, 8, 10, 10; puntos en carrera 9, 7, 9, 7, 9, 8; ganador acertado en Austin, Brasil y Las Vegas; pole 0/6). No quedan tareas F1 programadas hasta 2027.
