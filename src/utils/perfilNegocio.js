// Persona natural y servicio a domicilio («Negocios 2 y 3»), del lado de la
// app. Las mismas reglas que el servidor (TalleresSolverBack,
// src/services/perfilNegocio.js): el servidor es quien decide; aquí se usan
// para guiar al negocio antes de enviar. Funciones puras.

export const TIPOS_PERSONA = [
  {value: 'juridica', label: 'Empresa'},
  {value: 'natural', label: 'Persona natural'},
];
export const MODALIDADES = [
  {value: 'local', label: 'En mi local'},
  {value: 'domicilio', label: 'A domicilio'},
  {value: 'ambos', label: 'Ambos'},
];
export const ALCANCES_KM = [5, 10, 15, 25, 50];

export const tipoPersonaDe = f => (f && f.tipo_persona === 'natural' ? 'natural' : 'juridica');
export const modalidadDe = f =>
  f && ['local', 'domicilio', 'ambos'].includes(f.modalidad) ? f.modalidad : 'local';
export const atiendeEnLocal = f => modalidadDe(f) !== 'domicilio';
export const atiendeADomicilio = f => modalidadDe(f) !== 'local';

/** "v12.345.678" → "V-12345678"; otra cosa → null. */
export const limpiarCedula = v => {
  const m = String(v == null ? '' : v)
    .toUpperCase()
    .replace(/[\s.]/g, '')
    .match(/^([VE])-?(\d{5,9})$/);
  return m ? `${m[1]}-${m[2]}` : null;
};

/** Errores de los datos nuevos del negocio, por campo ('' si está bien). */
export const erroresDatosNegocio = d => {
  const e = {nombresPersona: '', cedula: '', zona: '', alcance: ''};
  if (tipoPersonaDe(d) === 'natural') {
    if (String(d.nombres || '').trim().length < 3) e.nombresPersona = 'Escribe tus nombres y apellidos, como en tu cédula.';
    if (!limpiarCedula(d.cedula)) e.cedula = 'Escribe tu cédula: V o E y el número.';
  }
  if (atiendeADomicilio(d)) {
    if (String(d.zona || '').trim().length < 3) e.zona = 'Escribe la ciudad o el municipio donde atiendes.';
    const km = Number(d.alcance_km);
    if (!Number.isInteger(km) || km < 1 || km > 100) e.alcance = 'Elige hasta dónde te desplazas.';
  }
  return e;
};

/** Campos para enviar al servidor (solo los que corresponden al caso). */
export const datosNegocioParaEnviar = d => {
  const tipo = tipoPersonaDe(d);
  const modalidad = modalidadDe(d);
  return {
    tipo_persona: tipo,
    modalidad,
    ...(modalidad !== 'local' ? {zona: String(d.zona || '').trim(), alcance_km: Number(d.alcance_km)} : {}),
    ...(tipo === 'natural' ? {nombres: String(d.nombres || '').trim(), cedula: limpiarCedula(d.cedula) || ''} : {}),
  };
};

const presente = v => (typeof v === 'string' ? v.trim() !== '' : v != null && v !== '');

/** Documentos que pide su caso (para la pantalla de documentos). */
export const documentosDelCaso = f => {
  const docs = ['rifIdFiscal'];
  if (atiendeEnLocal(f)) docs.push('fotoFrenteTaller', 'fotoInternaTaller');
  else docs.push('fotoEquipo');
  if (tipoPersonaDe(f) === 'natural') docs.push('selfieCedula');
  return docs;
};

/** Lo que falta para pasar a revisión (misma regla que el servidor). */
export const faltantesParaRevision = f => {
  const ficha = f || {};
  const faltan = [];
  if (!presente(ficha.rifIdFiscal)) faltan.push('Documento del RIF');
  if (tipoPersonaDe(ficha) === 'natural') {
    if (!presente(ficha.nombres)) faltan.push('Nombres y apellidos');
    if (!limpiarCedula(ficha.cedula)) faltan.push('Número de cédula');
    const r = ficha.identidad_revisada;
    const aprobada = r && r.resultado === 'Aprobado' && r.cedula && r.cedula === ficha.cedula;
    if (!presente(ficha.selfieCedula) && !aprobada) faltan.push('Selfie con la cédula');
  }
  if (atiendeEnLocal(ficha)) {
    if (!presente(ficha.fotoFrenteTaller)) faltan.push('Foto del frente del local');
    if (!presente(ficha.fotoInternaTaller)) faltan.push('Foto del interior del local');
  } else if (!presente(ficha.fotoEquipo)) {
    faltan.push('Foto de tu equipo de trabajo');
  }
  if (atiendeADomicilio(ficha)) {
    if (!presente(ficha.zona)) faltan.push('Zona donde atiendes');
    if (!(Number(ficha.alcance_km) >= 1)) faltan.push('Distancia que recorres');
  }
  return faltan;
};

/** «A domicilio en Baruta, hasta 15 km» / «En su local y a domicilio…» / ''. */
export const textoModalidad = f => {
  const m = modalidadDe(f);
  if (m === 'local') return '';
  const alcance = Number(f && f.alcance_km) >= 1 ? `, hasta ${Number(f.alcance_km)} km` : '';
  const zona = f && f.zona ? ` en ${String(f.zona).trim()}` : '';
  return m === 'domicilio' ? `Solo a domicilio${zona}${alcance}` : `En su local y a domicilio${zona}${alcance}`;
};

/** Modalidad de un servicio guardado (typeService manda, como en el servidor). */
export const modalidadDeServicio = s => {
  if (s && ['local', 'domicilio', 'ambos'].includes(s.typeService)) return s.typeService;
  if (s && ['local', 'domicilio', 'ambos'].includes(s.modalidad)) return s.modalidad;
  return 'local';
};
