// Grupos de servicio que ve el conductor (requerimiento «Negocios 1»): los
// mismos que elige el negocio al registrarse. Cada grupo reúne una o varias
// categorías del panel; el servidor dice cuáles (uids_categoria). Vienen del
// catálogo público y se guardan en memoria 10 minutos.
import api from '../../axiosInstance';

export const GRUPO_MECANICA_GENERAL = 'mecanica_general';
const VIGENCIA_MS = 10 * 60 * 1000;
let cache = {en: 0, grupos: null};

/** Grupos limpios a partir de la respuesta del catálogo. Función pura. */
export const gruposDeCatalogo = data =>
  (Array.isArray(data?.grupos) ? data.grupos : [])
    .filter(g => g && typeof g.id === 'string' && typeof g.nombre === 'string' && g.nombre.trim())
    .map(g => ({
      id: g.id,
      nombre: g.nombre.trim(),
      icono: typeof g.icono === 'string' ? g.icono : 'wrench',
      imagen: typeof g.imagen === 'string' && /^https:\/\//.test(g.imagen) ? g.imagen : '',
      uids_categoria: Array.isArray(g.uids_categoria) ? g.uids_categoria.filter(x => typeof x === 'string') : [],
    }));

/** Lista de grupos. Lanza si no hay conexión y no hay nada guardado. */
export const obtenerGrupos = async () => {
  if (cache.grupos && Date.now() - cache.en < VIGENCIA_MS) return cache.grupos;
  try {
    const {data} = await api.get('/usuarios/catalogoServicios', {timeout: 15000});
    const grupos = gruposDeCatalogo(data);
    if (grupos.length) cache = {en: Date.now(), grupos};
    return grupos;
  } catch (e) {
    if (cache.grupos) return cache.grupos;
    throw e;
  }
};
