export const meta = {
  name: 'ligamx-bajas-final-ida',
  description: 'Cerebro Liga MX: bajas de Cruz Azul y Chivas para la ida de la final (jue 10-dic), con verificación de cada fuente',
  phases: [
    { title: 'Investigar', detail: 'un agente por finalista' },
    { title: 'Verificar', detail: 'un verificador por equipo relee cada fuente y descarta lo que no sostiene' },
  ],
}

const CONTEXTO = `Proyecto Cerebro Liga MX. Hoy es miércoles 9 de diciembre de 2026, ~15:00 hora del centro de México (21:00 UTC). La FINAL del Apertura 2026 de la Liga MX es Cruz Azul vs Chivas:
- IDA: jueves 10-dic, 20:00 h (centro de México), Estadio Banorte, Cruz Azul local (horario oficial, ya en el calendario de ESPN).
- VUELTA: domingo 13-dic, 20:07 h, Estadio Akron, Chivas local (cierra en casa por ser 1.º de la tabla).
Semifinales: Cruz Azul eliminó a Toluca (1-2 y 2-0, global 3-2; vuelta sáb 5-dic); Chivas eliminó a Monterrey (0-0 y 1-1, global 1-1, avanza por mejor posición; vuelta dom 6-dic, Richard Ledezma salió lesionado al 25'). Si el global de la final queda empatado: tiempos extra y penales.`

const BAJAS = {
  type: 'object',
  properties: {
    equipo: { type: 'string', enum: ['Cruz Azul', 'Chivas'] },
    tecnico: { type: 'string', description: 'director técnico actual, o cadena vacía si no se confirmó' },
    bajas: { type: 'array', items: { type: 'object', properties: {
      jugador: { type: 'string' }, motivo: { type: 'string', description: 'texto corto' },
      tipo: { type: 'string', enum: ['lesion', 'duda', 'seleccion', 'suspension', 'otro'] },
      fuente: { type: 'string', description: 'URL' }, fecha_fuente: { type: 'string', description: 'AAAA-MM-DD' } },
      required: ['jugador', 'motivo', 'tipo', 'fuente', 'fecha_fuente'] } },
    ya_no_son_baja: { type: 'array', items: { type: 'object', properties: {
      jugador: { type: 'string' }, motivo: { type: 'string' }, fuente: { type: 'string' }, fecha_fuente: { type: 'string' } },
      required: ['jugador', 'motivo', 'fuente', 'fecha_fuente'] } },
    convocatoria: { type: 'string', description: 'si el club ya publicó la convocatoria para la ida: URL y quiénes faltan respecto a la anterior; cadena vacía si no' },
    disciplinaria: { type: 'string', description: 'suspendidos de este equipo para la ida de la final (resolución de la Comisión Disciplinaria o prensa), con URL; cadena vacía si no hay o no se encontró' },
    nota: { type: 'string', description: 'una línea: qué tan completa y reciente es la información' },
  },
  required: ['equipo', 'tecnico', 'bajas', 'ya_no_son_baja', 'convocatoria', 'disciplinaria', 'nota'],
}

const REGLAS = `Regla dura: nada inventado. Cada dato sale de una fuente publicada (club, Liga MX / FMF, ESPN, Récord, Mediotiempo, TUDN, Fox Sports, Excélsior, Claro Sports, SI México, Informador, medios locales serios, FotMob o similares) con fecha del 7-dic en adelante (para lesiones largas vale una fuente reciente que confirme que sigue fuera). Si no encuentras nada confiable y reciente sobre un jugador, conserva lo que había y dilo en «nota». Usa WebSearch y WebFetch (si un sitio bloquea, prueba otro). No incluyas datos personales de nadie en las búsquedas más allá de nombres de jugadores y clubes. No escribas ni modifiques ningún archivo: tu resultado es sólo el objeto estructurado. Presupuesto económico: unas 25 búsquedas o lecturas como máximo.`

const PUNTOS = {
  'Cruz Azul': 'Amaury García (¿ya entrena y va a la convocatoria?), las tres lesiones largas (Amaury Morales, Mateo Levy, Cristian Jiménez) y, sobre todo, si la Comisión Disciplinaria abrió investigación o sancionó a Rodolfo Rotondi por su reclamo al cuarto árbitro en la vuelta ante Toluca (si no hay nada, quítalo de bajas y dilo en «disciplinaria»).',
  'Chivas': 'Richard Ledezma (¿qué lesión tiene, parte médico, entrena?), Bryan «Cotorro» González (¿ya entrena con el grupo?), Miguel Tapias, y la convocatoria para la ida en el Banorte.',
}

function promptBajas(eq) {
  const actuales = args && args[eq] ? args[eq] : '(no disponible)'
  return `${CONTEXTO}

Encargo: actualiza las BAJAS de ${eq} para la IDA de la final (jueves 10-dic). Lo que el proyecto tiene hoy (config/actualidad.json, investigado el 6-dic por la noche):
${actuales}

Puntos a confirmar: ${PUNTOS[eq]}
Devuelve: director técnico; bajas vigentes para la ida (lesionados, dudas, suspendidos con tipo «suspension», «otro» para otras ausencias) con motivo corto, URL y fecha de la fuente; en «ya_no_son_baja» a quienes figuraban como baja o duda y una fuente reciente dice que ya están disponibles, entrenan con normalidad o fueron convocados; «convocatoria» si el club ya la publicó; «disciplinaria» con lo que haya sobre suspendidos.
${REGLAS}`
}

function promptVerificar(eq, r) {
  return `${CONTEXTO}

Verificación adversarial. Otro agente actualizó las bajas de ${eq} para la ida de la final y devolvió:
${JSON.stringify(r).slice(0, 30000)}

Tu trabajo: relee (WebFetch) la fuente citada de CADA baja, de cada «ya_no_son_baja», de la convocatoria y del dato de la Disciplinaria. Conserva sólo lo que la fuente dice de verdad y con fecha del 7-dic en adelante (o, para lesiones largas, una fuente reciente que confirme que sigue fuera); corrige el motivo, el tipo o la fecha si la fuente dice otra cosa; si una fuente no carga, busca otra que lo confirme y cámbiala, o descarta el dato. Si encuentras de paso algo importante que faltó (un titular lesionado o suspendido, la convocatoria oficial, una resolución de la Comisión), agrégalo con su fuente. Devuelve el mismo objeto ya depurado; en «nota» explica qué descartaste o corregiste y por qué.
${REGLAS}`
}

phase('Investigar')
const res = await pipeline(['Cruz Azul', 'Chivas'],
  eq => agent(promptBajas(eq), { label: `investigar · ${eq}`, phase: 'Investigar', schema: BAJAS }),
  (r, eq) => r ? agent(promptVerificar(eq, r), { label: `verificar · ${eq}`, phase: 'Verificar', schema: BAJAS }) : null,
)
return { 'Cruz Azul': res[0], Chivas: res[1] }
