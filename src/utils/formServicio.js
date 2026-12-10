// Formulario de servicio del taller (U30 de la auditoría del 7 dic 2026).
// Funciones puras: qué falta llenar y cómo explicar un error al guardar.

const vacio = v => v == null || String(v).trim() === '' || (typeof v === 'number' && v === 0);

/** Nombres de los campos que faltan, en el orden del formulario. */
export const camposFaltantes = ({nombre, categoria, subcategoria, porConsultar, precio, descripcion, garantia}) => {
  const faltan = [];
  if (vacio(nombre)) faltan.push('nombre del servicio');
  if (vacio(categoria)) faltan.push('categoría');
  if (vacio(subcategoria)) faltan.push('subcategoría');
  if (!porConsultar && (vacio(precio) || Number(String(precio).replace(/[^0-9.]/g, '')) === 0)) {
    faltan.push('precio (o marca «Precio por consultar»)');
  }
  if (vacio(descripcion)) faltan.push('descripción');
  if (vacio(garantia)) faltan.push('garantía');
  return faltan;
};

/** «Falta: a, b y c.» */
export const textoFaltantes = faltan => {
  if (!faltan.length) return '';
  if (faltan.length === 1) return `Falta: ${faltan[0]}.`;
  return `Falta: ${faltan.slice(0, -1).join(', ')} y ${faltan[faltan.length - 1]}.`;
};

/**
 * Mensaje cuando no se pudo guardar. Sin respuesta, o con un error del
 * servidor (5xx), no se sabe si el servicio quedó guardado: volver a guardar
 * es seguro porque el servidor reconoce el mismo intento y no lo duplica.
 * Un rechazo (4xx) ocurre antes de guardar: se muestra el motivo.
 */
export const mensajeAlGuardar = error => {
  const status = error && error.response ? Number(error.response.status) : 0;
  if (!status || status >= 500) {
    return {
      titulo: 'No pudimos confirmar el guardado',
      texto:
        'Tus datos siguen en pantalla. Toca Guardar otra vez: si ya se había guardado, no se repite.',
    };
  }
  const data = error.response.data;
  const msg = typeof data === 'string' ? data : data && data.message;
  const claro = typeof msg === 'string' && msg.length < 160 && !/error:|exception|firebase/i.test(msg);
  return {
    titulo: 'No se pudo guardar el servicio',
    texto: `${claro ? msg : 'Revisa los datos e intenta de nuevo.'} Tus datos siguen en pantalla: corrige lo necesario y toca Guardar otra vez.`,
  };
};

/** Identificador del intento de crear un servicio (lo valida el servidor). */
export const nuevoIntentoServicio = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
