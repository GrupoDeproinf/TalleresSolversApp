// Alertas del conductor: todo lo que tiene vencido o por vencer, junto.
//
// (No importa axiosInstance arriba: axiosInstance importa este archivo para
// limpiar el aviso cuando la sesión caduca; se pide al usarlo.)
//
// Reúne los documentos del conductor (licencia, certificado médico), los de
// cada vehículo (RCV, trimestres) y los mantenimientos activos. Antes solo
// los mantenimientos se veían dentro de la app; lo demás llegaba únicamente
// por notificación. Con este resumen se pinta el punto de aviso en la pestaña
// Perfil y en «Mis vehículos».
import {useEffect, useState} from 'react';
import {countActiveMaintenanceByAlertLevel} from './homeMaintenanceDue';

/** Días de antelación con los que un documento pasa a «por vencer». */
export const DIAS_AVISO_DOCUMENTO = 30;

/** Fecha a partir de lo que guarda la API (texto, número, Date o Timestamp). */
export const fechaDe = valor => {
  if (valor == null || valor === '') return null;
  let d = null;
  if (valor instanceof Date) d = valor;
  else if (typeof valor === 'number') d = new Date(valor);
  else if (typeof valor === 'string') d = valor.trim() ? new Date(valor.trim()) : null;
  else if (typeof valor === 'object') {
    const seg = valor._seconds ?? valor.seconds;
    if (seg != null) d = new Date(Number(seg) * 1000);
  }
  return d && !isNaN(d.getTime()) ? d : null;
};

const inicioDelDia = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** 'vencido' | 'por_vencer' | 'al_dia', o null si no hay fecha. Función pura. */
export const estadoDeFecha = (valor, hoy = new Date()) => {
  const f = fechaDe(valor);
  if (!f) return null;
  const dias = Math.round((inicioDelDia(f) - inicioDelDia(hoy)) / 86400000);
  if (dias < 0) return 'vencido';
  return dias <= DIAS_AVISO_DOCUMENTO ? 'por_vencer' : 'al_dia';
};

const idVehiculo = v => String(v?.id ?? v?.uid ?? v?.vehiculo_uid ?? '').trim();

/**
 * Resumen de alertas. Función pura.
 * @returns {{vencidos: number, porVencer: number, total: number,
 *   conductor: {vencidos: number, porVencer: number},
 *   porVehiculo: Object<string, {vencidos: number, porVencer: number}>}}
 */
export const resumirAlertas = ({usuario, vehiculos, hoy = new Date()} = {}) => {
  const r = {vencidos: 0, porVencer: 0, total: 0, conductor: {vencidos: 0, porVencer: 0}, porVehiculo: {}};
  const sumar = (donde, estado) => {
    if (estado === 'vencido') {
      donde.vencidos += 1;
      r.vencidos += 1;
    } else if (estado === 'por_vencer') {
      donde.porVencer += 1;
      r.porVencer += 1;
    }
  };
  const u = usuario && typeof usuario === 'object' ? usuario : {};
  sumar(r.conductor, estadoDeFecha(u.licencia_fecha_vencimiento, hoy));
  sumar(r.conductor, estadoDeFecha(u.certificado_medico_fecha_vencimiento, hoy));

  const bloques = Array.isArray(u.notificacionesVehiculos) ? u.notificacionesVehiculos : [];
  (Array.isArray(vehiculos) ? vehiculos : []).forEach(v => {
    const id = idVehiculo(v);
    if (!id) return;
    const dv = {vencidos: 0, porVencer: 0};
    sumar(dv, estadoDeFecha(v.rcv_fecha_vencimiento, hoy));
    sumar(dv, estadoDeFecha(v.trimestres_fecha_vencimiento, hoy));
    let m = {vencidos: 0, porVencer: 0};
    try {
      m = countActiveMaintenanceByAlertLevel(v, bloques.find(b => String(b?.uidvehicle ?? '') === id));
    } catch (e) {}
    dv.vencidos += m.vencidos || 0;
    dv.porVencer += m.porVencer || 0;
    r.vencidos += m.vencidos || 0;
    r.porVencer += m.porVencer || 0;
    r.porVehiculo[id] = dv;
  });
  r.total = r.vencidos + r.porVencer;
  return r;
};

/** Alertas solo de los vehículos (sin los documentos del conductor). */
export const alertasDeVehiculos = a => {
  const c = (a && a.conductor) || {vencidos: 0, porVencer: 0};
  const vencidos = Math.max(0, ((a && a.vencidos) || 0) - c.vencidos);
  const porVencer = Math.max(0, ((a && a.porVencer) || 0) - c.porVencer);
  return {vencidos, porVencer, total: vencidos + porVencer};
};

/** «Vehículos: 2 vencidos · Tu licencia o certificado médico: 1 por vencer». */
export const textoAlertasPorOrigen = a => {
  if (!a || !a.total) return '';
  const v = alertasDeVehiculos(a);
  const c = {...a.conductor, total: a.conductor.vencidos + a.conductor.porVencer};
  return [
    v.total ? `Vehículos: ${textoAlertas(v)}` : null,
    c.total ? `Tu licencia o certificado médico: ${textoAlertas(c)}` : null,
  ]
    .filter(Boolean)
    .join('. ');
};

/** «2 vencidos · 1 por vencer», o '' si no hay nada. */
export const textoAlertas = a => {
  if (!a || !a.total) return '';
  return [
    a.vencidos ? `${a.vencidos} ${a.vencidos === 1 ? 'vencido' : 'vencidos'}` : null,
    a.porVencer ? `${a.porVencer} por vencer` : null,
  ]
    .filter(Boolean)
    .join(' · ');
};

// ── Resumen compartido (pestaña Perfil y fila «Mis vehículos») ─────────────
const SIN_ALERTAS = resumirAlertas();
let actual = SIN_ALERTAS;
let ultimoUid = '';
let ultimaVez = 0;
// Cambia al cerrar sesión: una respuesta que llegue después se descarta.
let sesion = 0;
const oyentes = new Set();
const MINIMO_ENTRE_CONSULTAS_MS = 60000;

const publicar = a => {
  actual = a;
  oyentes.forEach(fn => fn(actual));
};

const datosDeUsuario = cuerpo => {
  const c = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
  const u = c.userData || c.data || c.user || c;
  return u && typeof u === 'object' ? u : {};
};

/**
 * Vuelve a calcular las alertas y las publica. Nunca lanza: si falla una
 * consulta se conserva lo que había.
 * @param {string} [uid] si falta, el último usado
 * @param {{respuestaUsuario?: object, forzar?: boolean}} [op] respuestaUsuario:
 *   cuerpo de getUserByUid si ya se tiene, para no pedirlo otra vez.
 */
export const actualizarAlertasVehiculo = async (uid, {respuestaUsuario, forzar = false} = {}) => {
  const id = String(uid || ultimoUid || '').trim();
  if (!id) return actual;
  if (id !== ultimoUid) publicar(SIN_ALERTAS);
  else if (!forzar && Date.now() - ultimaVez < MINIMO_ENTRE_CONSULTAS_MS) return actual;
  ultimoUid = id;
  ultimaVez = Date.now();
  const miSesion = sesion;
  try {
    const api = require('../../axiosInstance').default;
    const [cuerpo, veh] = await Promise.all([
      respuestaUsuario
        ? Promise.resolve(respuestaUsuario)
        : api.post('usuarios/getUserByUid', {uid: id}).then(x => x?.data),
      api.post('usuarios/getVehiculosByUsuarioUid', {uid: id}).then(x => x?.data),
    ]);
    if (id !== ultimoUid || miSesion !== sesion) return actual;
    const vehiculos = Array.isArray(veh) ? veh : Array.isArray(veh?.data) ? veh.data : [];
    publicar(resumirAlertas({usuario: datosDeUsuario(cuerpo), vehiculos}));
  } catch (e) {
    // Sin conexión: se deja para el próximo intento.
    if (miSesion === sesion) ultimaVez = 0;
  }
  return actual;
};

/** Al cerrar sesión: que no quede el aviso de la cuenta anterior. */
export const limpiarAlertasVehiculo = () => {
  sesion += 1;
  ultimoUid = '';
  ultimaVez = 0;
  publicar(SIN_ALERTAS);
};

export const useAlertasVehiculo = () => {
  const [a, setA] = useState(actual);
  useEffect(() => {
    oyentes.add(setA);
    setA(actual);
    return () => {
      oyentes.delete(setA);
    };
  }, []);
  return a;
};
