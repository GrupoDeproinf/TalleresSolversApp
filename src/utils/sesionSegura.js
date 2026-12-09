// Sesión verificable con el servidor (seguridad de la API).
//
// Al iniciar sesión el servidor devuelve un `customToken`. Con él se abre una
// sesión de Firebase Auth en el teléfono; Firebase la guarda y renueva el
// ID token sola. axiosInstance manda ese ID token en cada llamada
// (Authorization: Bearer) y el servidor lo verifica (middlewares/auth.js).
//
// Nada de esto bloquea el uso de la app: si Firebase falla, la app sigue como
// antes y el servidor (en modo "report") solo lo registra.
import auth from '@react-native-firebase/auth';

export const abrirSesionFirebase = async customToken => {
  if (!customToken) return false;
  try {
    await auth().signInWithCustomToken(customToken);
    return true;
  } catch (e) {
    console.warn('[sesion] no se pudo abrir la sesión de Firebase:', e?.code || e?.message);
    return false;
  }
};

export const cerrarSesionFirebase = async () => {
  try {
    if (auth().currentUser) await auth().signOut();
  } catch (_) {}
};

// Al abrir la app, Firebase tarda un momento en recuperar la sesión guardada.
// Las primeras peticiones esperan a que avise (como mucho 3 segundos): antes
// salían sin sesión y el servidor respondía la ficha pública (sin documentos),
// que la app guardaba como si fuera la del propio negocio.
const ESPERA_MAX_MS = 3000;
let sesionLista = null;
const esperarSesionInicial = () => {
  if (!sesionLista) {
    sesionLista = new Promise(resolve => {
      let hecho = false;
      let quitar = () => {};
      const listo = () => {
        if (hecho) return;
        hecho = true;
        try {
          quitar();
        } catch (_) {}
        resolve();
      };
      const t = setTimeout(listo, ESPERA_MAX_MS);
      try {
        const desuscribir = auth().onAuthStateChanged(() => {
          clearTimeout(t);
          listo();
        });
        quitar = desuscribir;
        // Por si avisó antes de tener con qué desuscribirse.
        if (hecho) desuscribir();
      } catch (_) {
        clearTimeout(t);
        listo();
      }
    });
  }
  return sesionLista;
};

/** ID token vigente o null (Firebase lo renueva si está por vencer). */
export const tokenDeSesion = async () => {
  try {
    await esperarSesionInicial();
    const u = auth().currentUser;
    return u ? await u.getIdToken() : null;
  } catch (_) {
    return null;
  }
};
