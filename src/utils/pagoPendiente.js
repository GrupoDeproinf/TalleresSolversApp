// Reporte de pago que quedó sin respuesta (U6). Se recuerda en el teléfono
// para que, si el taller cierra el formulario o la app y vuelve a reportar el
// mismo plan por el mismo método, se reutilice el mismo intento: el servidor
// reconoce el reporte y no lo guarda dos veces. Se olvida al confirmarse.
import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE = '@pagoPendiente';
const VIGENCIA_MS = 7 * 24 * 60 * 60 * 1000;

/** Intento pendiente para este plan y método, o null. Función pura. */
export const intentoPendientePara = (pendiente, plan, metodo, ahora = Date.now()) => {
  if (!pendiente || typeof pendiente !== 'object') return null;
  if (pendiente.plan !== plan || pendiente.metodo !== metodo) return null;
  if (!(ahora - Number(pendiente.fecha) < VIGENCIA_MS)) return null;
  return typeof pendiente.intento === 'string' ? pendiente.intento : null;
};

export const leerPagoPendiente = async () => {
  try {
    const j = await AsyncStorage.getItem(CLAVE);
    return j ? JSON.parse(j) : null;
  } catch (e) {
    return null;
  }
};

export const guardarPagoPendiente = async (intento, plan, metodo) => {
  try {
    await AsyncStorage.setItem(CLAVE, JSON.stringify({intento, plan, metodo, fecha: Date.now()}));
  } catch (e) {
    // Sin espacio: el servidor igual evita duplicados por referencia.
  }
};

export const olvidarPagoPendiente = async () => {
  try {
    await AsyncStorage.removeItem(CLAVE);
  } catch (e) {
    // Nada que hacer.
  }
};
