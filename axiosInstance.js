// axiosInstance.js
import axios from 'axios';
import {tokenDeSesion} from './src/utils/sesionSegura';
import {limpiarAlertasVehiculo} from './src/utils/alertasVehiculo';

const api = axios.create({
  baseURL: 'https://apisolvers.solversapp.com/api', timeout: 20000, // Cambia esto a la URL base de tu API
});

// Variable para almacenar la función setLoading
let setLoading = () => {};

// U29: el velo de carga oscuro tapaba la pantalla en CADA consulta, también
// en las de segundo plano y en las pantallas que ya muestran su propia carga.
// Ahora: solo si la consulta tarda más de RETRASO_VELO_MS, se cuenta cuántas
// van (la primera que termina no lo quita si quedan otras) y las marcadas con
// { sinVelo: true } no lo muestran nunca.
export const RETRASO_VELO_MS = 700;
let pendientes = 0;
let temporizador = null;
const empezarVelo = config => {
  if (!config || config.sinVelo || config.__conVelo) return;
  config.__conVelo = true;
  pendientes += 1;
  if (!temporizador) {
    temporizador = setTimeout(() => {
      temporizador = null;
      if (pendientes > 0) setLoading(true);
    }, RETRASO_VELO_MS);
  }
};
const terminarVelo = config => {
  if (!config || !config.__conVelo) return;
  config.__conVelo = false;
  pendientes = Math.max(0, pendientes - 1);
  if (pendientes === 0) {
    if (temporizador) {
      clearTimeout(temporizador);
      temporizador = null;
    }
    setLoading(false);
  }
};

// Interceptor de solicitud
api.interceptors.request.use(
  async (config) => {
    empezarVelo(config);
    // Sesión verificable: el servidor comprueba quién llama (middlewares/auth.js).
    const token = await tokenDeSesion();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    terminarVelo(error && error.config);
    return Promise.reject(error);
  }
);

// Interceptor de respuesta
api.interceptors.response.use(
  (response) => {
    terminarVelo(response && response.config);
    return response;
  },
  (error) => {
    terminarVelo(error && error.config);
    // Con la seguridad activa (AUTH_MODE=enforce), una sesión vencida o vieja
    // (de antes de la 1.4.0) devuelve 401 SIN_SESION: se pide entrar de nuevo.
    if (error?.response?.status === 401 && error?.response?.data?.codigo === 'SIN_SESION') {
      pedirInicioDeSesion();
    }
    return Promise.reject(error);
  }
);

let pidiendoLogin = false;
const pedirInicioDeSesion = async () => {
  if (pidiendoLogin) return;
  pidiendoLogin = true;
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    const {Alert} = require('react-native');
    const {navigationRef} = require('./src/navigation');
    limpiarAlertasVehiculo();
    await AsyncStorage.removeItem('@userInfo');
    if (navigationRef.isReady()) navigationRef.reset({index: 0, routes: [{name: 'Login'}]});
    Alert.alert('Solvers', 'Por seguridad, vuelve a iniciar sesión.');
  } catch (_) {
  } finally {
    setTimeout(() => (pidiendoLogin = false), 5000);
  }
};

// U29: antes el velo oscuro tapaba la pantalla al instante y servía de
// bloqueo contra el doble toque. Ahora aparece solo si tarda; para que un doble
// toque nunca mande dos veces lo mismo, un POST idéntico (misma ruta y mismos
// datos) que ya está en curso no sale de nuevo: el segundo recibe la misma
// respuesta que el primero. { permitirRepetido: true } lo desactiva.
export const claveEnvio = (url, data) => {
  // FormData (hoy no se usa) no se puede comparar como texto: no se agrupa.
  if (typeof FormData !== 'undefined' && data instanceof FormData) return null;
  try {
    return `${url}|${JSON.stringify(data === undefined ? null : data)}`;
  } catch (e) {
    return null; // datos que no se pueden comparar: no se agrupan
  }
};
const enviosEnCurso = new Map();
const postOriginal = api.post.bind(api);
api.post = (url, data, config) => {
  if (config && config.permitirRepetido) return postOriginal(url, data, config);
  const clave = claveEnvio(url, data);
  if (clave == null) return postOriginal(url, data, config);
  const enCurso = enviosEnCurso.get(clave);
  if (enCurso) return enCurso;
  const promesa = postOriginal(url, data, config).finally(() => {
    if (enviosEnCurso.get(clave) === promesa) enviosEnCurso.delete(clave);
  });
  enviosEnCurso.set(clave, promesa);
  return promesa;
};

// Función para establecer la función de setLoading
export const setLoadingFunction = (loadingFunction) => {
  setLoading = loadingFunction;
};

export default api;
