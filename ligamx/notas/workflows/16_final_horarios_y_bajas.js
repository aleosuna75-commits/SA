export const meta = {
  name: 'ligamx-final-horarios-y-bajas',
  description: 'Cerebro Liga MX: días, horas y estadios de la final Cruz Azul–Chivas según la prensa, y bajas de los dos finalistas, con verificación de cada fuente',
  phases: [
    { title: 'Investigar', detail: 'horarios de la final y bajas de cada finalista' },
    { title: 'Verificar', detail: 'un verificador por encargo relee cada fuente y descarta lo que no sostiene' },
  ],
}

const CONTEXTO = `Proyecto Cerebro Liga MX. Hoy es domingo 6 de diciembre de 2026, ~22:20 hora del centro de México (lunes 7-dic 04:20 UTC). Acaban de terminar las semifinales del Apertura 2026 de la Liga MX:
- S2: ida Toluca 2-1 Cruz Azul (2-dic), vuelta Cruz Azul 2-0 Toluca (sáb 5-dic, Estadio Banorte; goles Gabriel Fernández 56', José Paradela 68'). Avanzó Cruz Azul, global 3-2.
- S1: ida Monterrey 0-0 Chivas (3-dic), vuelta Chivas 1-1 Monterrey (dom 6-dic, Estadio Akron; Stefan Medina 17' para Monterrey, José Castillo 45'+5' para Chivas; Fidel Ambríz de Monterrey expulsado al 6'). Avanzó Chivas por su mejor lugar en la tabla (global 1-1).
La FINAL es Cruz Azul vs Chivas. Chivas fue 1.º de la fase regular y Cruz Azul 2.º, así que se espera que Chivas cierre en casa (Estadio Akron) y la ida sea en casa de Cruz Azul (Estadio Banorte). Las fechas que manejaba la prensa: ida jueves 10-dic y vuelta domingo 13-dic (había una opción 24/27-dic si Toluca llegaba a la final por la Copa Intercontinental; Toluca quedó eliminado).`

const HORARIOS = {
  type: 'object',
  properties: {
    estado: { type: 'string', enum: ['oficial', 'prensa_sin_oficial', 'no_publicado'], description: 'oficial = la Liga MX publicó día y hora (o la prensa lo atribuye a la liga); prensa_sin_oficial = la prensa da días u horas sin atribuirlos a la liga; no_publicado = no hay nada' },
    piernas: { type: 'array', items: { type: 'object', properties: {
      pierna: { type: 'integer', enum: [1, 2] }, local: { type: 'string', enum: ['Cruz Azul', 'Chivas'] }, visitante: { type: 'string', enum: ['Cruz Azul', 'Chivas'] },
      fecha_local: { type: 'string', description: 'AAAA-MM-DD en hora del centro de México, o cadena vacía si no se sabe' },
      hora_local: { type: 'string', description: 'HH:MM en hora del centro de México (UTC-6), o cadena vacía si no se sabe' },
      estadio: { type: 'string' },
      fuentes: { type: 'array', items: { type: 'string', description: 'URL' } },
      cita: { type: 'string', description: 'frase textual de la fuente con el día y la hora' } },
      required: ['pierna', 'local', 'visitante', 'fecha_local', 'hora_local', 'estadio', 'fuentes', 'cita'] } },
    nota: { type: 'string', description: 'cuándo y quién lo publicó, si las fuentes coinciden, aclaración de zona horaria' },
  },
  required: ['estado', 'piernas', 'nota'],
}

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
    disciplinaria: { type: 'string', description: 'suspendidos de este equipo para la ida de la final (expulsión o acumulación de amarillas), con URL; cadena vacía si no hay o no se encontró' },
    nota: { type: 'string', description: 'una línea: qué tan completa y reciente es la información' },
  },
  required: ['equipo', 'tecnico', 'bajas', 'ya_no_son_baja', 'disciplinaria', 'nota'],
}

const REGLAS = `Regla dura: nada inventado. Cada dato sale de una fuente publicada (club, Liga MX / FMF, ESPN, Récord, Mediotiempo, TUDN, Fox Sports, Excélsior, Claro Sports, SI México, medios locales serios, FotMob o similares). Si no encuentras nada confiable, dilo y deja la lista vacía. Usa WebSearch y WebFetch (si un sitio bloquea, prueba otro). No incluyas datos personales de nadie en las búsquedas más allá de nombres de jugadores y clubes. No escribas ni modifiques ningún archivo: tu resultado es sólo el objeto estructurado. Presupuesto económico: unas 25 búsquedas o lecturas como máximo.`

const ENCARGOS = [
  { clave: 'horarios', schema: HORARIOS, prompt: `${CONTEXTO}

Encargo: averigua el DÍA, la HORA (centro de México) y el ESTADIO de la ida y la vuelta de la final Cruz Azul–Chivas del Apertura 2026. Busca si la Liga MX ya publicó la programación oficial (normalmente la publica la misma noche del domingo o el lunes tras las semifinales) y qué dice la prensa (Récord, Mediotiempo, ESPN, TUDN, Excélsior, Claro Sports, SI México, Bolavip). Confirma quién es local en cada pierna (pierna 1 = ida, pierna 2 = vuelta) y el estadio de Cruz Azul para la ida (en la vuelta de semis jugó en el Estadio Banorte). Si sólo hay días sin hora, deja hora_local vacía. Si no hay nada publicado, estado «no_publicado» y piernas con lo que se sepa (o vacías). Cita textual de la fuente para cada pierna.
${REGLAS}` },
  { clave: 'Cruz Azul', schema: BAJAS, prompt: null },
  { clave: 'Chivas', schema: BAJAS, prompt: null },
]

function promptBajas(eq) {
  const actuales = args && args[eq] ? args[eq] : '(no disponible)'
  return `${CONTEXTO}

Encargo: investiga las BAJAS de ${eq} para la FINAL (ida ~10-dic, vuelta ~13-dic). Lo que el proyecto tiene hoy (config/actualidad.json, investigado el 4/5-dic para la vuelta de semifinales):
${actuales}

Devuelve: director técnico; bajas vigentes para la final (lesionados, dudas, suspendidos con tipo «suspension», «seleccion» si hay convocatorias, «otro» para otras ausencias) con motivo corto, URL y fecha de la fuente; en «ya_no_son_baja» a quienes figuraban como baja o duda y una fuente reciente dice que ya están disponibles, jugaron la vuelta de semis o fueron convocados. Revisa la crónica de la vuelta de semifinal de ${eq} (quién salió lesionado o con molestias, quién fue expulsado, quién acumula amarillas en la liguilla) y la convocatoria de ese partido. Busca lo que diga la Comisión Disciplinaria o la prensa sobre suspendidos para la ida de la final y ponlo en «disciplinaria». Fuentes con fecha del 4-dic en adelante (para lesiones largas vale una fuente reciente que confirme que sigue fuera).
${REGLAS}`
}

function promptVerificar(e, r) {
  return `${CONTEXTO}

Verificación adversarial. Otro agente investigó «${e.clave}» para la final y devolvió:
${JSON.stringify(r).slice(0, 30000)}

Tu trabajo: relee (WebFetch) la fuente citada de CADA dato (cada pierna con su día, hora y estadio; o cada baja, cada «ya_no_son_baja» y el dato de la Disciplinaria). Conserva sólo lo que la fuente dice de verdad; corrige lo que la fuente diga distinto (día, hora, zona horaria —convierte a hora del centro de México, UTC-6 sin horario de verano, si la fuente da otra—, estadio, tipo, motivo, fecha); si una fuente no carga, busca otra que lo confirme y cámbiala, o descarta el dato. Si encuentras de paso algo importante que faltó (la programación oficial de la liga, un titular lesionado o suspendido), agrégalo con su fuente. Devuelve el mismo objeto ya depurado; en «nota» explica qué descartaste o corregiste y por qué.
${REGLAS}`
}

phase('Investigar')
const res = await pipeline(ENCARGOS,
  e => agent(e.prompt || promptBajas(e.clave), { label: `investigar · ${e.clave}`, phase: 'Investigar', schema: e.schema }),
  (r, e) => r ? agent(promptVerificar(e, r), { label: `verificar · ${e.clave}`, phase: 'Verificar', schema: e.schema }) : null,
)
return { horarios: res[0], 'Cruz Azul': res[1], Chivas: res[2] }
