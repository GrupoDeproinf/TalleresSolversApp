// Permisos en su momento y una sola vez (U29 de la auditoría del 7 dic 2026).
// Antes, al abrir la app: en iPhone un aviso propio de rastreo en CADA
// apertura (mientras no se aceptara) y a los 2 s el de notificaciones; si se
// rechazaban, «Permiso requerido» en cada apertura.
// Ahora:
//  · Rastreo (iPhone): solo el aviso del sistema y solo si nunca se preguntó.
//  · Notificaciones: una sola vez y cuando sirven para algo: el taller al
//    abrir su inicio; el conductor al enviar una solicitud («te avisamos
//    cuando lleguen propuestas»). Si las rechaza, no se insiste.
import {Platform, PermissionsAndroid} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const CLAVE_NOTIFICACIONES = '@permisoNotificacionesPedido';

/** ¿Hay que pedir notificaciones? Función pura. */
export const tocaPedirNotificaciones = ({yaPedido, concedido, plataforma, version}) => {
  if (yaPedido || concedido) return false;
  if (plataforma === 'android') return Number(version) >= 33; // antes de Android 13 no se pide
  return plataforma === 'ios';
};

/** Rastreo de iPhone: el aviso del sistema, solo si nunca se preguntó. */
export const pedirRastreoSiToca = async () => {
  if (Platform.OS !== 'ios') return;
  try {
    const {requestTrackingPermission, getTrackingStatus} = require('react-native-tracking-transparency');
    if ((await getTrackingStatus()) === 'not-determined') await requestTrackingPermission();
  } catch (e) {
    // Sin la librería o en simulador: nada que pedir.
  }
};

let pidiendo = false;
/** Notificaciones: una sola vez por teléfono. Nunca lanza ni muestra avisos propios. */
export const pedirNotificacionesUnaVez = async () => {
  if (pidiendo) return;
  pidiendo = true;
  try {
    const yaPedido = (await AsyncStorage.getItem(CLAVE_NOTIFICACIONES).catch(() => null)) === '1';
    const messaging = require('@react-native-firebase/messaging').default;
    let concedido = false;
    if (Platform.OS === 'ios') {
      const s = await messaging().hasPermission();
      concedido = s === messaging.AuthorizationStatus.AUTHORIZED || s === messaging.AuthorizationStatus.PROVISIONAL;
    } else if (Platform.OS === 'android' && Platform.Version >= 33) {
      concedido = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    }
    if (!tocaPedirNotificaciones({yaPedido, concedido, plataforma: Platform.OS, version: Platform.Version})) return;
    await AsyncStorage.setItem(CLAVE_NOTIFICACIONES, '1').catch(() => {});
    if (Platform.OS === 'ios') {
      await messaging().requestPermission({alert: true, badge: true, sound: true});
    } else {
      await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS, {
        title: 'Avisos de Solvers',
        message: 'Para avisarte cuando te respondan o te llegue una solicitud.',
        buttonPositive: 'Permitir',
        buttonNegative: 'Ahora no',
      });
    }
  } catch (e) {
    // Si algo falla, la app sigue igual; se intentará en otra ocasión.
  } finally {
    pidiendo = false;
  }
};
