export const meta = {
  name: 'ligamx-bajas-semifinales',
  description: 'Cerebro Liga MX: bajas, dudas y suspendidos de los 4 semifinalistas, con verificación de cada fuente',
  phases: [
    { title: 'Investigar', detail: 'dos agentes: una semifinal cada uno' },
    { title: 'Verificar', detail: 'un verificador por grupo relee cada fuente y descarta lo que no sostiene' },
  ],
}

const GRUPOS = [
  { clave: 'S2', partidos: [
    { local: 'Toluca', visitante: 'Cruz Azul', cuando: 'ida el miércoles 2-dic, 20:00, Nemesio Diez; vuelta el sábado 5-dic, 21:00, Estadio Banorte. Toluca eliminó a Atlas (global 4-2) y Cruz Azul a León (global 6-2; la vuelta fue 2-2). Toluca juega además la Copa Intercontinental de la FIFA en Qatar en estas fechas y, según la prensa, reparte a su plantel entre la liguilla y ese torneo' },
  ] },
  { clave: 'S1', partidos: [
    { local: 'Monterrey', visitante: 'Chivas', cuando: 'ida el jueves 3-dic, 21:00, Estadio BBVA; vuelta el domingo 6-dic, 20:07, Estadio Akron. Monterrey eliminó a América (global 2-0) y Chivas a Pachuca (global 5-3; la vuelta fue 4-1)' },
  ] },
]

const ESQUEMA = {
  type: 'object',
  properties: {
    equipos: { type: 'array', items: { type: 'object', properties: {
      equipo: { type: 'string', description: 'nombre EXACTO como aparece en la lista de partidos' },
      tecnico: { type: 'string', description: 'director técnico actual, o cadena vacía si no se confirmó' },
      bajas: { type: 'array', items: { type: 'object', properties: {
        jugador: { type: 'string' }, motivo: { type: 'string', description: 'texto corto' },
        tipo: { type: 'string', enum: ['lesion', 'duda', 'seleccion', 'suspension', 'otro'] },
        fuente: { type: 'string', description: 'URL' }, fecha_fuente: { type: 'string', description: 'AAAA-MM-DD' } },
        required: ['jugador', 'motivo', 'tipo', 'fuente', 'fecha_fuente'] } },
      ya_no_son_baja: { type: 'array', description: 'jugadores que antes figuraban como baja o duda y una fuente reciente dice que ya están disponibles o fueron convocados', items: { type: 'object', properties: {
        jugador: { type: 'string' }, motivo: { type: 'string' }, fuente: { type: 'string' }, fecha_fuente: { type: 'string' } },
        required: ['jugador', 'motivo', 'fuente', 'fecha_fuente'] } },
      nota: { type: 'string', description: 'una línea: qué tan completa y reciente es la información de este equipo' } },
      required: ['equipo', 'tecnico', 'bajas', 'ya_no_son_baja', 'nota'] } },
    disciplinaria: { type: 'string', description: 'lo que dicen los reportes de la Comisión Disciplinaria de los cuartos de final sobre jugadores de estos equipos (partidos de suspensión), con URL; cadena vacía si no se encontró' },
    fuentes: { type: 'array', items: { type: 'object', properties: { url: { type: 'string' }, titulo: { type: 'string' }, fecha: { type: 'string' } }, required: ['url', 'titulo', 'fecha'] } },
    no_confirmado: { type: 'string' },
  },
  required: ['equipos', 'disciplinaria', 'fuentes', 'no_confirmado'],
}

function previo(g) {
  return g.partidos.map(p => `- ${p.local} vs ${p.visitante}, semifinal del Apertura 2026 (${p.cuando}; horas del centro de México).`).join('\n')
}

function instruccion(g, actuales) {
  return `Tarea de investigación acotada para el proyecto Cerebro Liga MX. Hoy es martes 1 de diciembre de 2026 (madrugada en México). Terminaron los cuartos de final del Apertura 2026 de la Liga MX; las semifinales se juegan del 2 al 6 de diciembre. Investiga las BAJAS de los dos equipos de esta semifinal, para la ida y para la vuelta:
${previo(g)}

Lo que el proyecto tiene hoy (config/actualidad.json, investigado el 27-nov para las vueltas de cuartos) para estos equipos:
${actuales}

Para cada equipo devuelve: director técnico; bajas vigentes para la semifinal (lesionados, dudas, suspendidos; tipo «suspension» para los suspendidos; tipo «otro» para jugadores que no estarán por la Copa Intercontinental u otra razón), con motivo corto, URL y fecha de la fuente; y en «ya_no_son_baja» a quienes figuraban como baja o duda y una fuente reciente dice que ya están disponibles, entrenaron con normalidad o fueron convocados. Busca los reportes de la Comisión Disciplinaria de los cuartos (fmf.mx / ligamx.net) o lo que diga la prensa de suspendidos por expulsión o acumulación de amarillas; ponlo en «disciplinaria». Incluye a los que salieron lesionados o con molestias en las vueltas de cuartos (28 y 29 de noviembre). Para Toluca, averigua con fuentes qué jugadores viajan a Qatar o no estarán en la ida o en la vuelta por la Copa Intercontinental.
Regla dura: nada inventado. Cada dato sale de una fuente publicada (club o Liga MX / FMF, ESPN, Récord, Mediotiempo, TUDN, Fox Sports, Excélsior, medios locales serios, FotMob o similares) con fecha del 28 de noviembre de 2026 en adelante (para lesiones largas vale una fuente reciente que confirme que sigue fuera). Si de un equipo no encuentras nada confiable y reciente, deja sus listas vacías y dilo en «nota». No rellenes con suposiciones.
Presupuesto: económico, unas 30 búsquedas o lecturas como máximo; empieza por las previas de la semifinal y las notas de convocados. Usa WebSearch y WebFetch (si un sitio bloquea, prueba otro). No incluyas datos personales de nadie en las búsquedas más allá de nombres de jugadores y clubes. No escribas ni modifiques ningún archivo: tu resultado es sólo el objeto estructurado. Los nombres de equipo deben ir EXACTAMENTE como en la lista de arriba.`
}

phase('Investigar')
const res = await pipeline(GRUPOS,
  g => agent(instruccion(g, args && args[g.clave] ? args[g.clave] : '(no disponible)'), { label: `bajas · ${g.clave}`, phase: 'Investigar', schema: ESQUEMA }),
  (r, g) => r ? agent(`Verificación adversarial para el proyecto Cerebro Liga MX (1-dic-2026). Otro agente investigó las bajas de esta semifinal de la Liga MX:
${previo(g)}
Su resultado:
${JSON.stringify(r).slice(0, 30000)}

Tu trabajo: relee (WebFetch) la fuente citada de CADA baja, de cada «ya_no_son_baja» y del dato de la Disciplinaria. Conserva sólo lo que la fuente dice de verdad y con fecha del 28-nov en adelante (o, para lesiones largas, una fuente reciente que confirme que sigue fuera); corrige el motivo, el tipo o la fecha si la fuente dice otra cosa; si una fuente no carga, busca otra que lo confirme y cámbiala, o descarta el dato. Si encuentras de paso una baja importante que faltó (titular lesionado, suspendido o ausente por la Copa Intercontinental), agrégala con su fuente. Devuelve el mismo objeto ya depurado, y en «no_confirmado» explica qué descartaste y por qué. No escribas archivos.`, { label: `verificar · ${g.clave}`, phase: 'Verificar', schema: ESQUEMA }) : null,
)
return { S2: res[0], S1: res[1] }
