// Eventos de la app para Meta (campañas de anuncios).
//
// El SDK de Meta ya registra solo las instalaciones y las aperturas. Aquí se
// añaden las acciones que importan para optimizar campañas:
//   · registro completado (conductor o taller),
//   · solicitud de servicio enviada,
//   · contacto a un taller (llamada o WhatsApp).
// No se envían datos personales: ni nombres, ni correos, ni teléfonos, ni
// ids de usuario. Si el SDK no está disponible o falla, no pasa nada: la
// medición nunca debe romper la app.
let logger = null;
try {
  logger = require('react-native-fbsdk-next').AppEventsLogger;
} catch (e) {
  logger = null;
}

const NOMBRES = {
  registro: 'fb_mobile_complete_registration',
  contacto: 'Contact',
  solicitud: 'SolicitudEnviada',
};

const registrar = (nombre, parametros) => {
  try {
    if (logger && typeof logger.logEvent === 'function') {
      logger.logEvent(nombre, parametros || {});
    }
  } catch (e) {
    // Medición: nunca bloquea ni muestra errores al usuario.
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn('[Meta AppEvents]', nombre, e?.message);
    }
  }
};

/** 'Whatsapp', 'WhatsApp', 'Llamada'… → 'whatsapp', 'llamada'… */
const normalizar = texto =>
  String(texto || '')
    .trim()
    .toLowerCase()
    .slice(0, 30) || 'otro';

/** Registro completado (cuenta con correo y contraseña). tipo: 'conductor' | 'taller'. */
export const eventoRegistro = tipo =>
  registrar(logger?.AppEvents?.CompletedRegistration || NOMBRES.registro, {
    fb_registration_method: 'email',
    tipo_usuario: tipo === 'taller' ? 'taller' : 'conductor',
  });

/** Solicitud de servicio enviada por un conductor. */
export const eventoSolicitud = () => registrar(NOMBRES.solicitud, {});

/** Contacto a un taller (canal abierto con éxito). metodo: 'llamada' | 'whatsapp' | 'contactar'. */
export const eventoContacto = metodo =>
  registrar(logger?.AppEvents?.Contact || NOMBRES.contacto, {
    metodo: normalizar(metodo),
  });

export const NOMBRES_EVENTOS_META = NOMBRES;
