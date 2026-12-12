export const meta = {
  name: 'ligamx-bajas-final-vuelta',
  description: 'Cerebro Liga MX: bajas de Chivas y Cruz Azul para la vuelta de la final (dom 13-dic), con verificación de cada fuente',
  phases: [
    { title: 'Investigar', detail: 'un agente por finalista' },
    { title: 'Verificar', detail: 'un verificador por equipo relee cada fuente y descarta lo que no sostiene' },
  ],
}

const CONTEXTO = `Proyecto Cerebro Liga MX. Hoy es sábado 12 de diciembre de 2026, ~15:00 hora del centro de México (21:00 UTC). FINAL del Apertura 2026 de la Liga MX, Cruz Azul vs Chivas:
- IDA (jueves 10-dic, Estadio Banorte): Cruz Azul 2-1 Chivas. Goles: José Castillo (Chivas, 11'), Gabriel Fernández (Cruz Azul, 55'), Nicolás Ibáñez (Cruz Azul, 81'). Expulsado Omar Govea (Chivas) al 90'+10' (según ESPN; confirma si fue roja directa o doble amarilla).
- VUELTA: domingo 13-dic, 20:07 h (centro de México), Estadio Akron, Chivas local. Si el global queda empatado: tiempos extra y penales.
Antes de la ida, las bajas eran: Chivas sin Richard Ledezma (lesión muscular, prácticamente fuera de toda la final) ni Bryan «Cotorro» González (Milito lo esperaba para la vuelta), José Castillo en duda (jugó y anotó en la ida); Cruz Azul sin Amaury Morales, Mateo Levy y Cristian Jiménez (lesiones largas), Amaury García en duda.`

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
    convocatoria: { type: 'string', description: 'si el club ya publicó la convocatoria para la vuelta: URL y quiénes faltan; cadena vacía si no' },
    disciplinaria: { type: 'string', description: 'suspendidos de este equipo para la vuelta (resolución de la Comisión Disciplinaria tras la ida o prensa), con URL y número de partidos; cadena vacía si no hay o no se encontró' },
    nota: { type: 'string', description: 'una línea: qué tan completa y reciente es la información' },
  },
  required: ['equipo', 'tecnico', 'bajas', 'ya_no_son_baja', 'convocatoria', 'disciplinaria', 'nota'],
}

const REGLAS = `Regla dura: nada inventado. Cada dato sale de una fuente publicada (club, Liga MX / FMF, ESPN, Récord, Mediotiempo, TUDN, Fox Sports, Excélsior, Claro Sports, SI México, Informador, Telemundo, medios locales serios, FotMob o similares) con fecha del 10-dic en adelante (para lesiones largas vale una fuente reciente que confirme que sigue fuera). Si no encuentras nada confiable y reciente sobre un jugador, conserva lo que había y dilo en «nota». Usa WebSearch y WebFetch (si un sitio bloquea, prueba otro). No incluyas datos personales de nadie en las búsquedas más allá de nombres de jugadores y clubes. No escribas ni modifiques ningún archivo: tu resultado es sólo el objeto estructurado. Presupuesto económico: unas 25 búsquedas o lecturas como máximo.`

const PUNTOS = {
  'Cruz Azul': 'Amaury García (¿se integró a la concentración, fue convocado a la ida o a la vuelta?), las tres lesiones largas (Morales, Levy, Jiménez), cualquier jugador que haya salido lesionado o tocado en la ida, y amonestados o sancionados de Cruz Azul para la vuelta.',
  'Chivas': 'Omar Govea (suspensión por la expulsión en la ida: resolución de la Comisión Disciplinaria y número de partidos), Richard Ledezma (¿sigue fuera para la vuelta?), Bryan «Cotorro» González (¿recuperado y convocado para la vuelta?), José Castillo (¿cómo terminó tras la ida?), cualquier jugador que haya salido lesionado en la ida, y la convocatoria para la vuelta en el Akron.',
}

function promptBajas(eq) {
  const actuales = args && args[eq] ? args[eq] : '(no disponible)'
  return `${CONTEXTO}

Encargo: actualiza las BAJAS de ${eq} para la VUELTA de la final (domingo 13-dic). Lo que el proyecto tiene hoy (config/actualidad.json, investigado el 9-dic por la tarde, antes de la ida):
${actuales}

Puntos a confirmar: ${PUNTOS[eq]}
Devuelve: director técnico; bajas vigentes para la vuelta (lesionados, dudas, suspendidos con tipo «suspension», «otro» para otras ausencias) con motivo corto, URL y fecha de la fuente; en «ya_no_son_baja» a quienes figuraban como baja o duda y una fuente reciente dice que ya están disponibles, entrenan con normalidad, jugaron la ida o fueron convocados; «convocatoria» si el club ya la publicó; «disciplinaria» con lo que haya sobre suspendidos.
${REGLAS}`
}

function promptVerificar(eq, r) {
  return `${CONTEXTO}

Verificación adversarial. Otro agente actualizó las bajas de ${eq} para la vuelta de la final y devolvió:
${JSON.stringify(r).slice(0, 30000)}

Tu trabajo: relee (WebFetch) la fuente citada de CADA baja, de cada «ya_no_son_baja», de la convocatoria y del dato de la Disciplinaria. Conserva sólo lo que la fuente dice de verdad y con fecha del 10-dic en adelante (o, para lesiones largas, una fuente reciente que confirme que sigue fuera); corrige el motivo, el tipo o la fecha si la fuente dice otra cosa; si una fuente no carga, busca otra que lo confirme y cámbiala, o descarta el dato. Si encuentras de paso algo importante que faltó (un titular lesionado o suspendido, la convocatoria oficial, una resolución de la Comisión), agrégalo con su fuente. Devuelve el mismo objeto ya depurado; en «nota» explica qué descartaste o corregiste y por qué.
${REGLAS}`
}

phase('Investigar')
const res = await pipeline(['Cruz Azul', 'Chivas'],
  eq => agent(promptBajas(eq), { label: `investigar · ${eq}`, phase: 'Investigar', schema: BAJAS }),
  (r, eq) => r ? agent(promptVerificar(eq, r), { label: `verificar · ${eq}`, phase: 'Verificar', schema: BAJAS }) : null,
)
return { 'Cruz Azul': res[0], Chivas: res[1] }
