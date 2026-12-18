// Registro del taller en 4 pasos con guardado automático.
//   1. Cuenta       · responsable, correo, teléfono, contraseña
//   2. Negocio      · nombre, RIF verificado al instante, estado, dirección, mapa, horario
//   3. Servicios    · categorías, métodos de pago y el cupo del plan gratuito
//   4. Documentos   · RIF, fotos del taller, opcionales, resumen y envío
// Si el taller cierra la app o se le acaba la batería, retoma donde iba
// (la contraseña nunca se guarda en el borrador). El plan se elige al final,
// cuando el gratuito esté por vencer: aquí se asigna el gratuito automáticamente.
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  Modal,
  BackHandler,
  Alert,
  TextInput,
  ActivityIndicator,
  PermissionsAndroid,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Dropdown} from 'react-native-element-dropdown';
import api from '../../../../axiosInstance';
import {C, Field, PrimaryButton, Banner, Chip, Card, StepHeader} from '../../../components/registro/ui';
import TermsModal from '../../../components/registro/TermsModal';
import {METODOS_PAGO, datosParaEnviar} from '../../../components/registro/MetodosPago';
import SelectorEspecialidades from '../../../components/registro/SelectorEspecialidades';
import LocationPicker from '../../../components/registro/LocationPicker';
import {elegirArchivo, archivoABase64} from '../../../components/registro/mediaPicker';
import {
  validarNombre,
  validarCorreo,
  validarTelefono,
  validarPassword,
  validarRif,
  normalizarTelefono,
  formatearRif,
  onlyDigits,
  RIF_PREFIJOS,
  mensajeDeError,
} from '../../../components/registro/validators';
import {OPCIONES_HORA, hora12} from '../../../utils/taller';
import {direccionDesdeCoordenadas, buscarDirecciones, mapaEstaticoUrl} from '../../../utils/geocoding';
import PhoneInput from '../../../ui/PhoneInput';
import DatosNegocio from '../../../components/registro/DatosNegocio';
import {erroresDatosNegocio, datosNegocioParaEnviar} from '../../../utils/perfilNegocio';
import useDisponibilidad, {MSG_CORREO_EXISTE, MSG_TELEFONO_EXISTE} from '../../../components/registro/useDisponibilidad';
import IrALogin from '../../../components/registro/IrALogin';
import {mostrarTelefono} from '../../../utils/telefono';
import {iniciarSesionTrasRegistro, obtenerTokenPushSeguro} from '../../../utils/authSession';
import {Icono} from '../../../ui/Icono';
import {eventoRegistro} from '../../../utils/eventosMeta';

const DRAFT_KEY = '@registroTallerDraft';
// Identificador anónimo del borrador, para el aviso de registro incompleto.
const BORRADOR_ID_KEY = '@registroTallerBorradorId';

// Qué le falta al taller, en palabras que entienda quien le va a escribir.
const ETIQUETAS_FALTANTES = {
  responsable: 'Nombre del responsable',
  email: 'Correo',
  phone: 'Teléfono',
  whatsapp: 'WhatsApp',
  password: 'Contraseña',
  nombre: 'Nombre del taller',
  rif: 'Número de RIF',
  estado: 'Estado',
  direccion: 'Dirección',
  ubicacion: 'Ubicación en el mapa',
  horario: 'Horario de atención',
  categorias: 'Servicios que ofrece',
  nombresPersona: 'Nombres y apellidos',
  cedula: 'Cédula',
  zona: 'Zona donde atiende',
  alcance: 'Hasta dónde se desplaza',
};

// Persona natural y servicio a domicilio («Negocios 2 y 3»).
const NEGOCIO_INICIAL = {tipo_persona: 'juridica', modalidad: 'local', zona: '', alcance_km: null, nombres: '', cedula: ''};
// Req. 005: registro en 3 pasos (cuenta, negocio, servicios).
const TOTAL = 3;
// Nombres cortos de los pasos, para el indicador de arriba.
const PASOS = ['Tu cuenta', 'Tu negocio', 'Servicios'];

const ESTADOS = [
  'Amazonas', 'Anzoátegui', 'Apure', 'Aragua', 'Barinas', 'Bolívar', 'Carabobo',
  'Cojedes', 'Delta Amacuro', 'Distrito Capital', 'Falcón', 'Guárico', 'La Guaira',
  'Lara', 'Mérida', 'Miranda', 'Monagas', 'Nueva Esparta', 'Portuguesa', 'Sucre',
  'Táchira', 'Trujillo', 'Yaracuy', 'Zulia',
].map(e => ({label: e, value: e}));

const DIAS = [
  {key: 'lunes', label: 'Lun'},
  {key: 'martes', label: 'Mar'},
  {key: 'miercoles', label: 'Mié'},
  {key: 'jueves', label: 'Jue'},
  {key: 'viernes', label: 'Vie'},
  {key: 'sabado', label: 'Sáb'},
  {key: 'domingo', label: 'Dom'},
];

const HORAS = OPCIONES_HORA;


const DOCS = [
  {key: 'rifIdFiscal', label: 'RIF', help: 'Foto o PDF legible del RIF vigente.', required: true, pdf: true},
  {key: 'fotoFrenteTaller', label: 'Frente del taller', help: 'Que se vea la fachada o el letrero.', required: true},
  {key: 'fotoInternaTaller', label: 'Interior del taller', help: 'El área de trabajo.', required: true},
  {key: 'logotipoNegocio', label: 'Logo del negocio', help: 'Opcional. Se muestra a los conductores.'},
];

// En el registro solo se piden el logo y el RIF; las fotos del taller se suben
// después, desde "Tu negocio" (Req. 005).
const DOCS_REGISTRO = ['logotipoNegocio', 'rifIdFiscal'].map(k => DOCS.find(d => d.key === k));

// Ícono de cada categoría según su nombre (las categorías vienen del panel).
const ICONOS_CATEGORIA = [
  [/aceite|lubric/, 'oil'],
  [/aire|a\/?c\b|climat/, 'snowflake'],
  [/lavado/, 'car-wash'],
  [/electro|bater/, 'car-battery'],
  [/escaneo|ecu|comput|diagn/, 'car-cog'],
  [/freno/, 'car-brake-alert'],
  [/\bgas\b|gnv|glp/, 'gas-cylinder'],
  [/latoner|pintura/, 'spray'],
  [/inyector/, 'engine'],
  [/metalmec/, 'cog'],
  [/mecanic/, 'wrench'],
  [/neumatic|rines|caucho|llanta/, 'tire'],
  [/parabrisa|vidrio/, 'car-windshield'],
  [/radiador/, 'radiator'],
  [/direccion|suspension|tren/, 'steering'],
  [/silenciador|escape/, 'pipe'],
  [/alarma|gps/, 'shield-car'],
  [/moto/, 'motorbike'],
  [/tapicer/, 'car-seat'],
  // Categorías que aún no existen en el panel: quedan con ícono si se crean.
  [/caja|transmision/, 'car-shift-pattern'],
  [/embrague|croche/, 'car-clutch'],
  [/grua|remolque/, 'tow-truck'],
  [/cerraj|llave/, 'key-variant'],
  [/sonido|audio|multimedia/, 'speaker'],
  [/polariz|ahumado/, 'window-closed-variant'],
  [/luces|faro/, 'car-light-high'],
  [/alineacion|balanceo/, 'car-tire-alert'],
  [/pulitura|detailing|estetica/, 'car-wash'],
  [/rectific|motor/, 'engine-outline'],
  [/repuesto/, 'car-wrench'],
];

// Grupos en que se muestran las categorías al elegir servicios. Cada
// categoría cae en el primer grupo que la reconoce; el resto va a "Otros".
const GRUPOS_CATEGORIA = [
  {titulo: 'Mecánica y motor', icono: 'engine', re: /mecanic|aceite|lubric|inyector|radiador|silenciador|escape|\bgas\b|gnv|glp|motor|caja|transmision|embrague|croche|rectific|turbo/},
  {titulo: 'Frenos, suspensión y cauchos', icono: 'car-brake-alert', re: /freno|tren|direccion|suspension|neumatic|rines|caucho|llanta|alineacion|balanceo/},
  {titulo: 'Electricidad y electrónica', icono: 'car-battery', re: /electro|electric|bater|escaneo|ecu|comput|diagn|aire|climat|alarma|gps|sonido|audio|multimedia|luces|faro/},
  {titulo: 'Carrocería y estética', icono: 'spray', re: /latoner|pintura|parabrisa|vidrio|tapicer|lavado|pulitura|detailing|estetica|polariz|ahumado/},
  {titulo: 'Otros servicios', icono: 'tools', re: /./},
];
const agruparCategorias = lista => {
  const grupos = GRUPOS_CATEGORIA.map(g => ({...g, items: []}));
  lista.forEach(c => {
    const n = sinAcentos(c.nombre);
    (grupos.find(g => g.re.test(n)) || grupos[grupos.length - 1]).items.push(c);
  });
  return grupos.filter(g => g.items.length);
};
const sinAcentos = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const iconoCategoria = nombre => {
  const n = sinAcentos(nombre);
  const hit = ICONOS_CATEGORIA.find(([re]) => re.test(n));
  return hit ? hit[1] : 'tools';
};
const nombreBonito = v => {
  const t = String(v || '').trim().toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const horarioVacio = () =>
  DIAS.reduce((acc, d) => {
    acc[d.key] = {enabled: false, open: '08:00', close: '17:00'};
    return acc;
  }, {});

const PRESETS = [
  {label: 'Lun–Vie 8 a. m.–5 p. m.', dias: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'], open: '08:00', close: '17:00'},
  {label: 'Sáb 8 a. m.–12 p. m.', dias: ['sabado'], open: '08:00', close: '12:00'},
];

const INICIAL = {
  step: 1,
  responsable: '',
  email: '',
  phone: '',
  whatsappIgual: true,
  whatsapp: '',
  nombre: '',
  rifPrefijo: 'J',
  rifNumero: '',
  estado: '',
  direccion: '',
  direccionMapa: '',
  lat: null,
  lng: null,
  // De dónde salió el pin: 'direccion' (búsqueda), 'gps' o 'manual' (mapa).
  pinOrigen: '',
  horario: horarioVacio(),
  categorias: [],
  // Catálogo del cliente: áreas elegidas y servicios (incluye los agregados a mano).
  areas: [],
  especialidades: [],
  metodosPago: [],
  metodosPagoDatos: {},
  descripcion: '',
  docs: {},
  negocio: NEGOCIO_INICIAL,
};

const resumenHorario = h => {
  const on = DIAS.filter(d => h?.[d.key]?.enabled);
  if (!on.length) return 'Sin horario';
  return on.map(d => `${d.label} ${hora12(h[d.key].open, {corto: true})}–${hora12(h[d.key].close, {corto: true})}`).join(' · ');
};

const SignUpTaller = ({navigation}) => {
  const [f, setF] = useState(INICIAL);
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendStage, setSendStage] = useState('');
  const [banner, setBanner] = useState({type: 'error', text: ''});
  const [termsVisible, setTermsVisible] = useState(false);
  const [mapVisible, setMapVisible] = useState(false);
  const [pickerFor, setPickerFor] = useState(null);
  const [categoriasDisp, setCategoriasDisp] = useState([]);
  const [catsError, setCatsError] = useState('');
  const [planGratis, setPlanGratis] = useState(null);
  // Tope de servicios en el registro: el cupo del plan gratuito (5 si no carga).
  const maxServicios = parseInt(planGratis?.cantidad_servicios, 10) > 0 ? parseInt(planGratis.cantidad_servicios, 10) : 5;
  const scrollRef = useRef(null);

  // ── Borrador: cargar y guardar automáticamente ───────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(DRAFT_KEY);
        if (raw) {
          const d = JSON.parse(raw);
          setF({...INICIAL, ...d, step: Math.min(Math.max(Number(d.step) || 1, 1), TOTAL), whatsappIgual: true, horario: {...horarioVacio(), ...(d.horario || {})}});
          if (d.step > 1 || d.email || d.nombre) setResumed(true);
        }
      } catch (e) {}
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(f)).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [f, loaded]);

  // ── Datos para el paso 3 ────────────────────────────────────────────────
  const cargarCategorias = useCallback(async () => {
    setCatsError('');
    try {
      // Catálogo de servicios del cliente (8 áreas con sus servicios).
      const r = await api.get('/usuarios/catalogoServicios');
      const list = (r?.data?.grupos || []).filter(g => g && g.id && Array.isArray(g.servicios));
      if (!list.length) throw new Error('catálogo vacío');
      setCategoriasDisp(list);
    } catch (e) {
      setCatsError(mensajeDeError(e, 'No pudimos cargar los servicios.'));
    }
  }, []);

  useEffect(() => {
    cargarCategorias();
    api
      .get('/usuarios/getPlanes')
      .then(r => {
        const planes = Array.isArray(r?.data) ? r.data : [];
        const g = planes.find(p => ['gratis', 'plan gratis', 'gratuito'].includes(String(p?.nombre || '').toLowerCase()));
        if (g) setPlanGratis(g);
      })
      .catch(() => {});
  }, [cargarCategorias]);

  // ── Dirección escrita del pin ────────────────────────────────────────────
  const [buscandoDireccion, setBuscandoDireccion] = useState(false);
  const buscarDireccion = useCallback(async (lat, lng) => {
    setBuscandoDireccion(true);
    const dir = await direccionDesdeCoordenadas(lat, lng);
    setBuscandoDireccion(false);
    if (!dir) return;
    setF(prev => {
      // Si el pin cambió mientras se buscaba, no pisar.
      if (prev.lat !== lat || prev.lng !== lng) return prev;
      // Si aún no escribió la dirección, se la sugerimos para que la complete.
      const direccion = String(prev.direccion || '').trim() ? prev.direccion : dir;
      return {...prev, direccionMapa: dir, direccion};
    });
  }, []);

  // ── Pin automático a partir de la dirección ──────────────────────────────
  // Cuando el taller termina de escribir la dirección, se busca en el mapa y
  // se coloca el pin en la mejor coincidencia. Ubica la calle, no el local:
  // el taller lo confirma viendo el mapa y lo ajusta si hace falta. Un pin
  // puesto a mano o con el GPS no se mueve solo.
  const [sugerencias, setSugerencias] = useState([]);
  const [buscandoPin, setBuscandoPin] = useState(false);
  const direccionEditadaRef = useRef(false);
  useEffect(() => {
    const texto = String(f.direccion || '').trim();
    if (!direccionEditadaRef.current || texto.length < 8) return undefined;
    if (f.pinOrigen === 'manual' || f.pinOrigen === 'gps') return undefined;
    // Pin de un borrador anterior (sin origen registrado): se respeta.
    if (!f.pinOrigen && Number.isFinite(f.lat) && Number.isFinite(f.lng)) return undefined;
    let cancelado = false;
    const espera = setTimeout(async () => {
      setBuscandoPin(true);
      const lista = await buscarDirecciones(texto, f.estado);
      if (cancelado) return;
      setBuscandoPin(false);
      setSugerencias(lista);
      if (lista.length) {
        const mejor = lista[0];
        setF(prev =>
          prev.pinOrigen === 'manual' || prev.pinOrigen === 'gps'
            ? prev
            : {...prev, lat: mejor.lat, lng: mejor.lng, direccionMapa: mejor.texto, pinOrigen: 'direccion'},
        );
      }
    }, 1100);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.direccion, f.estado]);

  const elegirSugerencia = sug => {
    setF(prev => ({...prev, lat: sug.lat, lng: sug.lng, direccionMapa: sug.texto, pinOrigen: 'direccion'}));
    setTouched(prev => ({...prev, ubicacion: true}));
  };

  // ── Pin con la ubicación del teléfono ────────────────────────────────────
  const [ubicando, setUbicando] = useState(false);
  const usarMiUbicacion = async () => {
    if (ubicando) return;
    try {
      if (Platform.OS === 'android') {
        const permiso = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        if (permiso !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert('Solvers', 'Para usar tu ubicación, permite el acceso en los ajustes del teléfono. También puedes marcar el punto en el mapa.');
          return;
        }
      } else {
        Geolocation.requestAuthorization();
      }
      setUbicando(true);
      Geolocation.getCurrentPosition(
        pos => {
          const lat = Number(pos.coords.latitude.toFixed(6));
          const lng = Number(pos.coords.longitude.toFixed(6));
          setUbicando(false);
          setSugerencias([]);
          setF(prev => ({...prev, lat, lng, direccionMapa: '', pinOrigen: 'gps'}));
          setTouched(prev => ({...prev, ubicacion: true}));
          buscarDireccion(lat, lng);
        },
        () => {
          setUbicando(false);
          Alert.alert('Solvers', 'No pudimos obtener tu ubicación. Revisa que el GPS esté encendido o marca el punto en el mapa.');
        },
        {enableHighAccuracy: true, timeout: 12000, maximumAge: 5000},
      );
    } catch (_) {
      setUbicando(false);
    }
  };

  // Borradores viejos con pin pero sin dirección escrita.
  useEffect(() => {
    if (loaded && Number.isFinite(f.lat) && Number.isFinite(f.lng) && !f.direccionMapa) {
      buscarDireccion(f.lat, f.lng);
    }
  }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Helpers de estado ────────────────────────────────────────────────────
  const set = (k, v) => setF(prev => ({...prev, [k]: v}));
  const touch = k => () => setTouched(t => ({...t, [k]: true}));
  const touchMany = keys => setTouched(t => keys.reduce((a, k) => ({...a, [k]: true}), {...t}));

  // Correo y teléfono: se verifica si ya tienen cuenta mientras se escribe.
  const dispEmail = useDisponibilidad('email', f.email.trim().toLowerCase(), !validarCorreo(f.email));
  const dispPhone = useDisponibilidad('phone', normalizarTelefono(f.phone), !validarTelefono(f.phone));

  const errores = useMemo(() => {
    const e = {
      responsable: validarNombre(f.responsable, 'el nombre del responsable'),
      email: validarCorreo(f.email) || (dispEmail === 'taken' ? MSG_CORREO_EXISTE : ''),
      phone: validarTelefono(f.phone) || (dispPhone === 'taken' ? MSG_TELEFONO_EXISTE : ''),
      whatsapp: '', // Req. 005: un solo número; el WhatsApp es el mismo teléfono
      password: validarPassword(password),
      nombre: validarNombre(f.nombre, 'el nombre del taller'),
      rif: validarRif(f.rifPrefijo, f.rifNumero),
      estado: f.estado ? '' : 'Elige el estado donde está el taller.',
      direccion: String(f.direccion).trim().length >= 8 ? '' : 'Escribe la dirección con una referencia (ej: Av. Bolívar, frente a la plaza).',
      ubicacion: Number.isFinite(f.lat) && Number.isFinite(f.lng) ? '' : 'Marca en el mapa dónde está el taller para que los conductores lleguen.',
      horario: '',
      categorias: !(f.especialidades || []).length
        ? 'Elige al menos un servicio que hagas.'
        : f.especialidades.length > maxServicios
          ? `Elegiste ${f.especialidades.length} servicios y tu plan gratuito incluye hasta ${maxServicios}. Quita ${f.especialidades.length - maxServicios} para seguir.`
          : '',
    };
    // Req. 005: el horario ya no se pide en el registro; se carga en el perfil.
    Object.assign(e, erroresDatosNegocio(f.negocio || NEGOCIO_INICIAL));
    return e;
  }, [f, password, dispEmail, dispPhone, maxServicios]);

  const CAMPOS_PASO = {
    1: ['responsable', 'email', 'phone', 'whatsapp', 'password'],
    2: ['nombre', 'rif', 'estado', 'direccion', 'ubicacion', 'nombresPersona', 'cedula', 'zona', 'alcance'],
    3: ['categorias'],
  };
  const pasoValido = n => !CAMPOS_PASO[n].some(k => errores[k]);
  const show = k => (touched[k] ? errores[k] : '');

  const faltantesDocs = DOCS.filter(d => d.required && !f.docs?.[d.key]?.uri).map(d => d.label);

  // ── Aviso de registro incompleto (Req. 003) ──────────────────────────────
  // Al pasar del paso 1 (ya hay teléfono válido) y en cada cambio de paso se
  // informa el avance al servidor. Es silencioso y nunca afecta al registro.
  const borradorIdRef = useRef('');
  useEffect(() => {
    if (!loaded || f.step < 2) return;
    (async () => {
      try {
        if (!borradorIdRef.current) {
          let id = await AsyncStorage.getItem(BORRADOR_ID_KEY);
          if (!id) {
            id = `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`;
            await AsyncStorage.setItem(BORRADOR_ID_KEY, id);
          }
          borradorIdRef.current = id;
        }
        const phone = normalizarTelefono(f.phone);
        const faltantes = [
          ...Object.keys(ETIQUETAS_FALTANTES)
            .filter(k => k !== 'password' && errores[k])
            .map(k => ETIQUETAS_FALTANTES[k]),
          ...faltantesDocs.map(d => `Documento: ${d}`),
        ];
        await api.post(
          '/usuarios/registroProgreso',
          {
            borradorId: borradorIdRef.current,
            paso: f.step,
            responsable: f.responsable.trim(),
            nombre: f.nombre.trim(),
            email: f.email.trim().toLowerCase(),
            phone,
            whatsapp: phone,
            faltantes,
          },
          {timeout: 15000},
        );
      } catch (e) {}
    })();
    // Solo al cambiar de paso: no en cada tecla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.step, loaded]);

  // ── Lectura y verificación del documento RIF ─────────────────────────────
  // Al subir el RIF, el servidor lee el número del documento (PDF del SENIAT
  // o el código QR de la foto) y la app lo llena sola. Si el taller ya había
  // escrito un número, se compara. Es una ayuda: nunca impide continuar, y lo
  // que no se pueda leer lo revisa una persona.
  const [rifCheck, setRifCheck] = useState({estado: '', mensaje: '', leido: ''});
  const rifLeidoRef = useRef({uri: '', texto: ''});
  const rifDocUri = f.docs?.rifIdFiscal?.uri || '';
  const rifDeclarado = errores.rif ? '' : `${f.rifPrefijo}-${formatearRif(f.rifNumero)}`;
  const rifEscrito = onlyDigits(f.rifNumero);

  /** "J-41073612-7" → llena la letra y el número del formulario. */
  const usarRifDelDocumento = texto => {
    const m = String(texto || '').match(/^([A-Z?])-(\d{8})-(\d)$/);
    if (!m) return false;
    setF(prev => ({
      ...prev,
      rifPrefijo: RIF_PREFIJOS.includes(m[1]) ? m[1] : prev.rifPrefijo,
      rifNumero: `${m[2]}${m[3]}`,
    }));
    return true;
  };

  // Observación 1.4.6: la dirección y el estado del comprobante se llenan
  // solos, pero solo si el taller aún no los escribió.
  const [domicilioAviso, setDomicilioAviso] = useState('');
  const formRef = useRef(f);
  formRef.current = f;
  const usarDomicilio = domicilio => {
    const direccion = String(domicilio?.direccion || '').replace(/\s+/g, ' ').trim();
    const estado = ESTADOS.some(e => e.value === domicilio?.estado) ? domicilio.estado : '';
    const actual = formRef.current;
    const llenarDireccion = direccion.length >= 8 && String(actual.direccion || '').trim().length < 8;
    const llenarEstado = !!estado && !actual.estado;
    if (!llenarDireccion && !llenarEstado) return;
    setF(prev => ({
      ...prev,
      ...(llenarDireccion && String(prev.direccion || '').trim().length < 8 ? {direccion} : {}),
      ...(llenarEstado && !prev.estado ? {estado} : {}),
    }));
    // Con la dirección escrita se busca el pin en el mapa, como si la tecleara.
    if (llenarDireccion) direccionEditadaRef.current = true;
    setTouched(prev => ({...prev, ...(llenarDireccion ? {direccion: true} : {}), ...(llenarEstado ? {estado: true} : {})}));
    setDomicilioAviso(
      llenarDireccion && llenarEstado
        ? 'Llenamos la dirección y el estado con los datos de tu RIF. Revísalos y agrega una referencia (ej: frente a la plaza).'
        : llenarDireccion
          ? 'Llenamos la dirección con los datos de tu RIF. Revísala y agrega una referencia (ej: frente a la plaza).'
          : 'Elegimos el estado según tu RIF. Revisa que sea el correcto.',
    );
  };

  const compararConLeido = leido => {
    const soloNumeros = t => onlyDigits(t);
    const mismaLetra = leido.startsWith('?') || leido[0] === f.rifPrefijo;
    if (soloNumeros(leido) === rifEscrito && mismaLetra) {
      // Si se acaba de llenar solo, se conserva ese aviso.
      setRifCheck(prev =>
        prev.estado === 'verificado' && prev.leido === leido
          ? prev
          : {estado: 'verificado', mensaje: 'El RIF coincide con el documento.', leido},
      );
    } else {
      setRifCheck({
        estado: 'no_coincide',
        mensaje: `El documento es del RIF ${leido} y abajo dice otro número.`,
        leido,
      });
    }
  };

  useEffect(() => {
    if (!rifDocUri) {
      rifLeidoRef.current = {uri: '', texto: ''};
      setRifCheck({estado: '', mensaje: '', leido: ''});
      return undefined;
    }
    // Documento ya leído: solo se compara con lo escrito, sin volver a enviarlo.
    if (rifLeidoRef.current.uri === rifDocUri) {
      const leido = rifLeidoRef.current.texto;
      if (leido && rifEscrito.length === 9) compararConLeido(leido);
      return undefined;
    }
    let cancelado = false;
    setRifCheck({estado: 'revisando', mensaje: '', leido: ''});
    (async () => {
      try {
        const documento = await archivoABase64(rifDocUri);
        const {data} = await api.post(
          '/usuarios/validarRifDocumento',
          {rif: rifDeclarado, nombre: f.nombre.trim(), documento, domicilio: true},
          {timeout: 45000},
        );
        if (cancelado) return;
        usarDomicilio(data?.domicilio);
        const leido = /^[A-Z?]-\d{8}-\d$/.test(data?.rifDocumento || '') ? data.rifDocumento : '';
        rifLeidoRef.current = {uri: rifDocUri, texto: leido};
        if (!leido) {
          setRifCheck({
            estado: 'no_legible',
            mensaje: 'No pudimos leer el número en el documento. Escríbelo abajo; nuestro equipo lo revisará.',
            leido: '',
          });
        } else if (rifEscrito.length < 9) {
          // Aún no había escrito el número: se llena con el del documento.
          usarRifDelDocumento(leido);
          setRifCheck({
            estado: 'verificado',
            mensaje: `Leímos tu RIF del documento: ${leido.replace('?-', '')}. Ya lo llenamos por ti.`,
            leido,
          });
        } else {
          compararConLeido(leido);
        }
      } catch (e) {
        // Sin conexión o servidor sin respuesta: se omite el aviso; el
        // documento se revisa igual al aprobar el negocio.
        if (!cancelado) setRifCheck({estado: '', mensaje: '', leido: ''});
      }
    })();
    return () => {
      cancelado = true;
    };
    // El nombre no dispara una nueva lectura: solo viaja como referencia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rifDocUri, rifEscrito, f.rifPrefijo]);

  // ── Navegación entre pasos ───────────────────────────────────────────────
  const irA = n => {
    set('step', n);
    setBanner({type: 'error', text: ''});
    requestAnimationFrame(() => scrollRef.current?.scrollTo({y: 0, animated: false}));
  };

  const atras = useCallback(() => {
    if (f.step > 1) {
      irA(f.step - 1);
      return true;
    }
    navigation.goBack();
    return true;
  }, [f.step, navigation]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', atras);
    return () => sub.remove();
  }, [atras]);

  const continuar = async () => {
    const campos = CAMPOS_PASO[f.step];
    touchMany(campos);
    if (!pasoValido(f.step)) {
      setBanner({type: 'error', text: 'Revisa lo marcado en rojo para continuar.'});
      return;
    }
    if (f.step === 1) {
      // Avisar temprano si el correo o el teléfono ya existen.
      setChecking(true);
      try {
        const email = f.email.trim().toLowerCase();
        const phone = normalizarTelefono(f.phone);
        const [p, e] = await Promise.allSettled([
          api.post('/home/validatePhone', {phone}),
          api.post('/home/validateEmail', {email}),
        ]);
        if (e.status === 'rejected' && e.reason?.response?.status === 409) {
          setBanner({type: 'error', text: 'Este correo ya tiene una cuenta. Inicia sesión o recupera tu contraseña.'});
          return;
        }
        if (p.status === 'rejected' && p.reason?.response?.status === 409) {
          setBanner({type: 'error', text: 'Este teléfono ya está registrado con otra cuenta.'});
          return;
        }
        const sinRed = [p, e].find(x => x.status === 'rejected' && !x.reason?.response);
        if (sinRed) {
          setBanner({type: 'error', text: mensajeDeError(sinRed.reason)});
          return;
        }
      } finally {
        setChecking(false);
      }
    }
    irA(f.step + 1);
  };

  // ── Documentos ───────────────────────────────────────────────────────────
  const elegirDoc = async source => {
    const key = pickerFor;
    setPickerFor(null);
    if (!key) return;
    // Esperar a que cierre la hoja antes de abrir cámara/galería (iOS).
    await new Promise(r => setTimeout(r, 350));
    try {
      const file = await elegirArchivo(source);
      if (file) setF(prev => ({...prev, docs: {...prev.docs, [key]: file}}));
    } catch (e) {
      setBanner({type: 'error', text: e.friendly || 'No pudimos abrir el archivo. Intenta con otra foto.'});
    }
  };

  const quitarDoc = key => setF(prev => {
    const docs = {...prev.docs};
    delete docs[key];
    return {...prev, docs};
  });

  // ── Envío ────────────────────────────────────────────────────────────────
  const sinRifAceptadoRef = useRef(false);
  const onEnviar = () => {
    // Revalida todo por si viene de un borrador viejo.
    for (const n of [1, 2, 3]) {
      if (!pasoValido(n)) {
        touchMany(CAMPOS_PASO[n]);
        irA(n);
        setBanner({type: 'error', text: n === 1 && errores.password ? 'Por seguridad, vuelve a escribir tu contraseña.' : 'Falta completar este paso.'});
        return;
      }
    }
    // El RIF se puede subir después, pero sin él no aprobamos el negocio:
    // se avisa claro antes de enviar (una sola vez por registro).
    if (!f.docs?.rifIdFiscal?.uri && !sinRifAceptadoRef.current) {
      Alert.alert(
        'Te falta el RIF',
        'Puedes registrarte ahora, pero tu negocio quedará en espera de documentos y no pasará a revisión hasta que subas el RIF desde "Tu negocio".',
        [
          {text: 'Subir el RIF ahora', onPress: () => irA(2)},
          {
            text: 'Enviar sin el RIF',
            onPress: () => {
              sinRifAceptadoRef.current = true;
              setTermsVisible(true);
            },
          },
        ],
      );
      return;
    }
    setTermsVisible(true);
  };

  const enviar = async () => {
    setTermsVisible(false);
    setSending(true);
    setBanner({type: 'error', text: ''});
    try {
      setSendStage('Preparando documentos…');
      const docsB64 = {};
      const ilegibles = [];
      for (const d of DOCS) {
        const file = f.docs?.[d.key];
        if (!file?.uri) continue;
        try {
          docsB64[d.key] = await archivoABase64(file.uri);
        } catch (e) {
          ilegibles.push(d.label);
        }
      }
      if (ilegibles.length) {
        setF(prev => {
          const docs = {...prev.docs};
          DOCS.filter(d => ilegibles.includes(d.label)).forEach(d => delete docs[d.key]);
          return {...prev, docs};
        });
        throw {friendly: `No pudimos leer: ${ilegibles.join(', ')}. Vuelve a subirlo(s) y envía de nuevo.`};
      }

      setSendStage('Creando tu cuenta…');
      const token = await obtenerTokenPushSeguro();
      const email = f.email.trim().toLowerCase();
      const phone = normalizarTelefono(f.phone);
      const whatsapp = phone; // Req. 005: un solo número
      const metodos = METODOS_PAGO.reduce((acc, m) => ({...acc, [m.value]: f.metodosPago.includes(m.value)}), {});
      // Las categorías del panel salen de las áreas elegidas (así los
      // conductores lo encuentran por categoría).
      const porUid = new Map();
      categoriasDisp
        .filter(g => (f.areas || []).includes(g.id) && (f.especialidades || []).some(e => e.grupo === g.id))
        .forEach(g => (g.categorias || []).forEach(c => c && c.uid && porUid.set(c.uid, {uid: c.uid, nombre: c.nombre})));
      const categorias = [...porUid.values()];

      const res = await api.post(
        '/usuarios/SaveTallerExtended',
        {
          nombre: f.nombre.trim(),
          responsable: f.responsable.trim(),
          rif: `${f.rifPrefijo}-${onlyDigits(f.rifNumero)}`,
          phone,
          whatsapp,
          typeUser: 'Taller',
          email,
          password,
          Direccion: f.direccion.trim(),
          RegComercial: '',
          Caracteristicas: f.descripcion.trim(),
          Experiencia: '',
          LinkFacebook: '',
          LinkInstagram: '',
          LinkTiktok: '',
          seguro: '',
          agenteAutorizado: 'no',
          metodos_pago: metodos,
          metodos_pago_datos: datosParaEnviar(metodos, f.metodosPagoDatos),
          horarios_atencion: f.horario,
          estado: f.estado,
          categorias,
          especialidades: (f.especialidades || []).slice(0, maxServicios),
          base64: docsB64.logotipoNegocio || '',
          rifIdFiscal: docsB64.rifIdFiscal || '',
          permisoOperacion: docsB64.permisoOperacion || '',
          logotipoNegocio: docsB64.logotipoNegocio || '',
          fotoFrenteTaller: docsB64.fotoFrenteTaller || '',
          fotoInternaTaller: docsB64.fotoInternaTaller || '',
          ubicacion: {lat: f.lat, lng: f.lng},
          lat: f.lat,
          lng: f.lng,
          token,
          // Empresa o persona natural, y dónde atiende. La selfie con la
          // cédula y la foto del equipo se suben después, en «Tus documentos».
          ...datosNegocioParaEnviar(f.negocio || NEGOCIO_INICIAL),
        },
        {timeout: 90000},
      );
      const uid = res?.data?.uid;
      // Solo si el servidor confirmó la cuenta creada.
      if (uid) eventoRegistro('taller');

      // Plan gratuito automático: sus días arrancan cuando lo aprueben.
      setSendStage('Activando tu plan gratuito…');
      if (uid) {
        try {
          await api.post('/usuarios/AsociarPlan', {uid, plan_uid: 'gratis'});
        } catch (e) {
          console.warn('AsociarPlan gratis:', e?.message);
        }
      }

      await AsyncStorage.removeItem(DRAFT_KEY).catch(() => {});
      await AsyncStorage.removeItem(BORRADOR_ID_KEY).catch(() => {});
      setSendStage('Entrando…');
      try {
        await iniciarSesionTrasRegistro(email, password);
        navigation.reset({index: 0, routes: [{name: 'LoaderScreen'}]});
      } catch (e) {
        navigation.reset({index: 0, routes: [{name: 'Login'}]});
        Alert.alert('Solvers', 'Tu negocio quedó registrado. Inicia sesión para ver el estado de la revisión.');
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err?.friendly || mensajeDeError(err, 'No pudimos enviar tu registro. Tus datos siguen guardados: toca Reintentar.'),
      });
    } finally {
      setSending(false);
      setSendStage('');
    }
  };

  const empezarDeCero = () => {
    Alert.alert('Empezar de cero', 'Se borrará lo que llevas escrito en este registro.', [
      {text: 'Cancelar', style: 'cancel'},
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          AsyncStorage.removeItem(DRAFT_KEY).catch(() => {});
          if (borradorIdRef.current) {
            api.post('/usuarios/registroProgreso', {borradorId: borradorIdRef.current, completado: true}).catch(() => {});
          }
          AsyncStorage.removeItem(BORRADOR_ID_KEY).catch(() => {});
          borradorIdRef.current = '';
          setF(INICIAL);
          setPassword('');
          setTouched({});
          setResumed(false);
        },
      },
    ]);
  };

  // ── Pasos ────────────────────────────────────────────────────────────────
  const paso1 = (
    <>
      <StepHeader pasos={PASOS} step={1} total={TOTAL} savedLabel="Se guarda automáticamente" title="Tu cuenta" subtitle="Con estos datos entrarás a Solvers." />
      <Field label="Nombre del responsable" placeholder="Nombre y apellido" value={f.responsable}
        onChangeText={v => set('responsable', v)} onBlur={touch('responsable')} error={show('responsable')}
        ok={touched.responsable && !errores.responsable} autoCapitalize="words" textContentType="name" />
      <Field label="Correo" placeholder="taller@gmail.com" value={f.email} onChangeText={v => set('email', v)}
        onBlur={touch('email')} error={dispEmail === 'taken' ? MSG_CORREO_EXISTE : show('email')}
        ok={dispEmail === 'ok' || (touched.email && !errores.email && dispEmail === 'error')}
        okText={dispEmail === 'ok' ? 'Correo disponible' : undefined}
        help={dispEmail === 'checking' ? 'Verificando que el correo esté disponible…' : 'Lo usarás para entrar. Te avisamos aquí cuando revisemos tu negocio.'}
        keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="emailAddress" />
      {dispEmail === 'taken' ? <IrALogin onPress={() => navigation.navigate('Login')} /> : null}
      <PhoneInput label="Teléfono" value={f.phone} onChange={v => set('phone', v)} onBlur={touch('phone')}
        error={dispPhone === 'taken' ? MSG_TELEFONO_EXISTE : show('phone')}
        ok={dispPhone === 'ok' || (touched.phone && !errores.phone && dispPhone === 'error')}
        help={dispPhone === 'checking' ? 'Verificando que el teléfono esté disponible…' : 'También lo usamos como tu WhatsApp para los conductores.'} />
      {dispPhone === 'taken' ? <IrALogin onPress={() => navigation.navigate('Login')} /> : null}
      <Field label="Contraseña" placeholder="Mínimo 6 caracteres" value={password} onChangeText={setPassword}
        onBlur={touch('password')} error={show('password')} secure autoCapitalize="none" textContentType="newPassword"
        help="Mínimo 6 caracteres. Por seguridad no se guarda en el borrador." />
      <Text style={[st.help, {marginTop: 12}]}>
        Guardamos tu avance. Si no terminas el registro, podemos escribirte por WhatsApp para ayudarte a completarlo.
      </Text>
    </>
  );

  const rifError = show('rif');
  const rifOk = !errores.rif;
  // Documentos del negocio (Req. 003: se cargan en el paso 2, junto al RIF).
  const filaDocumento = d => {
        const file = f.docs?.[d.key];
        const esImagen = file?.type?.startsWith('image/');
        return (
          <View key={d.key} style={[st.docRow, file ? {borderColor: C.ok} : null]}>
            {file && esImagen ? (
              <Image source={{uri: file.uri}} style={st.docThumb} />
            ) : (
              <View style={[st.docThumb, st.docThumbEmpty]}>
                <Icono de="ion" name={file ? 'document-text' : d.required ? 'camera-outline' : 'add'} size={24} color={file ? C.ok : C.muted} />
              </View>
            )}
            <View style={{flex: 1, marginHorizontal: 12}}>
              <Text style={st.docTitle}>
                {d.label} {d.required ? <Text style={st.opt}>(necesario para aprobarte)</Text> : <Text style={st.opt}>(opcional)</Text>}
              </Text>
              <Text style={[st.docHelp, file && {color: C.ok}]}>
                {file
                  ? `✓ ${file.name || 'Listo'}`
                  : d.key === 'rifIdFiscal'
                    ? 'PDF del SENIAT o foto donde se vea el código QR.'
                    : d.help}
              </Text>
              {d.key === 'rifIdFiscal' && file && rifCheck.estado ? (
                <Text
                  style={[
                    st.docHelp,
                    {marginTop: 4},
                    rifCheck.estado === 'verificado' && {color: C.ok},
                    rifCheck.estado === 'no_coincide' && {color: C.error},
                  ]}>
                  {rifCheck.estado === 'revisando'
                    ? 'Leyendo tu RIF…'
                    : rifCheck.estado === 'verificado'
                      ? `✓ ${rifCheck.mensaje}`
                      : rifCheck.mensaje}
                </Text>
              ) : null}
              {d.key === 'rifIdFiscal' && file && domicilioAviso ? (
                <Text style={[st.docHelp, {marginTop: 4, color: C.ok}]}>✓ También llenamos tu dirección y estado con el RIF: revísalos abajo.</Text>
              ) : null}
              {d.key === 'rifIdFiscal' && file && rifCheck.estado === 'no_coincide' && rifCheck.leido ? (
                <TouchableOpacity
                  onPress={() => usarRifDelDocumento(rifCheck.leido)}
                  style={{marginTop: 6, minHeight: 32, justifyContent: 'center'}}
                  accessibilityRole="button">
                  <Text style={st.docActionText}>Usar el RIF del documento</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            {file ? (
              <TouchableOpacity onPress={() => quitarDoc(d.key)} style={st.docAction} accessibilityLabel={`Quitar ${d.label}`}>
                <Icono de="ion" name="trash-outline" size={22} color={C.error} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => setPickerFor(d.key)} style={st.docAction} accessibilityLabel={`Subir ${d.label}`}>
                <Text style={st.docActionText}>Subir</Text>
              </TouchableOpacity>
            )}
          </View>
        );
  };
  const docDe = clave => DOCS_REGISTRO.find(d => d && d.key === clave);

  const tienePin = Number.isFinite(f.lat) && Number.isFinite(f.lng);

  const paso2 = (
    <>
      <StepHeader pasos={PASOS} step={2} total={TOTAL} savedLabel="Se guarda automáticamente" title="Tu negocio" subtitle="Lo que verán los conductores en Solvers." />
      <DatosNegocio
        parte="persona"
        valor={f.negocio || NEGOCIO_INICIAL}
        onCambio={neg => {
          setF(prev => ({
            ...prev,
            negocio: neg,
            // Una persona natural tiene RIF V o E.
            rifPrefijo: neg.tipo_persona === 'natural' && !['V', 'E'].includes(prev.rifPrefijo) ? 'V' : prev.rifPrefijo,
          }));
        }}
        errores={{nombresPersona: show('nombresPersona'), cedula: show('cedula')}}
        mostrarErrores
      />
      <Field label={(f.negocio || {}).tipo_persona === 'natural' ? 'Nombre con el que te verán los conductores' : 'Nombre del taller'}
        placeholder={(f.negocio || {}).tipo_persona === 'natural' ? 'Mecánica Luis a domicilio' : 'Taller Los Hermanos'} value={f.nombre} onChangeText={v => set('nombre', v)}
        onBlur={touch('nombre')} error={show('nombre')} ok={touched.nombre && !errores.nombre} autoCapitalize="words" />

      {docDe('logotipoNegocio') ? filaDocumento(docDe('logotipoNegocio')) : null}

      <Text style={[st.label, {marginTop: 8}]}>RIF</Text>
      <Text style={st.help}>Sube tu RIF y llenamos el número por ti. Si no lo podemos leer, lo escribes abajo.</Text>
      {docDe('rifIdFiscal') ? filaDocumento(docDe('rifIdFiscal')) : null}

      <View style={st.chipsRow}>
        {RIF_PREFIJOS.map(p => (
          <Chip key={p} label={p} selected={f.rifPrefijo === p} onPress={() => set('rifPrefijo', p)} style={st.rifChip} />
        ))}
      </View>
      <Field placeholder="12345678-9" value={formatearRif(f.rifNumero)} onChangeText={v => set('rifNumero', onlyDigits(v).slice(0, 9))}
        onBlur={touch('rif')} error={rifError} ok={rifOk && onlyDigits(f.rifNumero).length === 9}
        okText="RIF con formato y dígito verificador correctos" help="9 números, tal como aparece en tu RIF." keyboardType="number-pad" maxLength={10} />

      <Text style={st.label}>Estado</Text>
      <Dropdown
        style={[st.dropdown, show('estado') ? {borderColor: C.error} : null]}
        data={ESTADOS}
        labelField="label"
        valueField="value"
        value={f.estado}
        placeholder="Elige el estado"
        placeholderStyle={{color: '#9AA0B4', fontSize: 16}}
        selectedTextStyle={{color: C.text, fontSize: 16}}
        search
        searchPlaceholder="Buscar…"
        onChange={i => {
          set('estado', i.value);
          touch('estado')();
        }}
      />
      {show('estado') ? <Text style={st.err}>{show('estado')}</Text> : <View style={{height: 16}} />}

      <DatosNegocio
        parte="modalidad"
        valor={f.negocio || NEGOCIO_INICIAL}
        onCambio={neg => set('negocio', neg)}
        errores={{zona: show('zona'), alcance: show('alcance')}}
        mostrarErrores
      />

      <Field label={(f.negocio || {}).modalidad === 'domicilio' ? 'Dirección desde donde sales (no se publica)' : 'Dirección'} placeholder="Av. Bolívar Norte, local 3, frente a la plaza" value={f.direccion}
        onChangeText={v => {
          direccionEditadaRef.current = true;
          set('direccion', v);
        }}
        onBlur={touch('direccion')} error={show('direccion')}
        ok={touched.direccion && !errores.direccion} multiline inputStyle={{minHeight: 56, textAlignVertical: 'top'}} />
      {domicilioAviso ? (
        <Text style={[st.help, {marginTop: -8, marginBottom: 12, color: C.ok}]}>✓ {domicilioAviso}</Text>
      ) : null}

      <Text style={st.label}>Ubicación en el mapa</Text>
      {tienePin ? (
        <View style={[st.mapCard, {borderColor: C.ok}]}>
          <TouchableOpacity onPress={() => setMapVisible(true)} activeOpacity={0.9} accessibilityRole="button" accessibilityLabel="Ajustar el pin en el mapa">
            <Image source={{uri: mapaEstaticoUrl(f.lat, f.lng)}} style={st.mapImg} resizeMode="cover" />
            <View style={st.mapAjustar}>
              <Icono de="ion" name="move" size={14} color={C.navy} />
              <Text style={st.mapAjustarText}>Ajustar pin</Text>
            </View>
          </TouchableOpacity>
          <View style={st.mapPie}>
            <Icono de="ion" name="location" size={18} color={C.ok} />
            <Text style={[st.mapSub, {flex: 1, marginLeft: 8, marginTop: 0}]}>
              {buscandoDireccion
                ? 'Buscando la dirección…'
                : f.pinOrigen === 'direccion'
                  ? `Pusimos el pin según tu dirección: ${f.direccionMapa}. Revisa que esté sobre tu taller.`
                  : f.direccionMapa || 'Pin colocado en el mapa.'}
            </Text>
          </View>
        </View>
      ) : (
        <Text style={st.help}>
          {buscandoPin
            ? 'Buscando tu dirección en el mapa…'
            : 'Escribe la dirección y ponemos el pin por ti, o usa una de estas opciones.'}
        </Text>
      )}

      {f.pinOrigen === 'direccion' && sugerencias.length > 1 ? (
        <View style={{marginTop: 8}}>
          <Text style={st.help}>¿No es ahí? Elige otra coincidencia:</Text>
          {sugerencias.slice(0, 4).map(sug => {
            const activa = sug.lat === f.lat && sug.lng === f.lng;
            return (
              <TouchableOpacity key={`${sug.lat},${sug.lng}`} style={[st.sugRow, activa && {borderColor: C.ok}]}
                onPress={() => elegirSugerencia(sug)} accessibilityRole="button">
                <Icono de="ion" name={activa ? 'radio-button-on' : 'radio-button-off'} size={18} color={activa ? C.ok : C.muted} />
                <Text style={st.sugText} numberOfLines={2}>{sug.texto}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      <View style={st.mapAcciones}>
        <TouchableOpacity style={st.mapAccion} onPress={usarMiUbicacion} disabled={ubicando} accessibilityRole="button">
          {ubicando ? <ActivityIndicator size="small" color={C.navy} /> : <Icono de="ion" name="navigate" size={18} color={C.navy} />}
          <Text style={st.mapAccionText}>{ubicando ? 'Ubicando…' : 'Estoy en el taller'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[st.mapAccion, {marginLeft: 8}]} onPress={() => setMapVisible(true)} accessibilityRole="button">
          <Icono de="ion" name="map-outline" size={18} color={C.navy} />
          <Text style={st.mapAccionText}>{tienePin ? 'Mover en el mapa' : 'Marcar en el mapa'}</Text>
        </TouchableOpacity>
      </View>
      {show('ubicacion') ? <Text style={st.err}>{show('ubicacion')}</Text> : <View style={{height: 16}} />}

    </>
  );

  const cupo = planGratis?.cantidad_servicios;
  const paso3 = (
    <>
      <StepHeader pasos={PASOS} step={3} total={TOTAL} savedLabel="Se guarda automáticamente" title="Especialidades" subtitle="Selecciona las áreas principales que trabaja tu negocio y los servicios que haces. El primero que elijas será tu especialidad destacada." />
      {catsError ? (
        <Banner text={catsError} actionLabel="Reintentar" onAction={cargarCategorias} />
      ) : !categoriasDisp.length ? (
        <Text style={st.help}>Cargando especialidades…</Text>
      ) : null}
      {categoriasDisp.length ? (
        <SelectorEspecialidades
          grupos={categoriasDisp}
          areas={f.areas || []}
          especialidades={f.especialidades || []}
          maximo={maxServicios}
          onChange={(areas, especialidades) => {
            setF(prev => ({...prev, areas, especialidades}));
            touch('categorias')();
          }}
        />
      ) : null}
      {show('categorias') ? <Text style={st.err}>{show('categorias')}</Text> : null}

      <Card style={{marginTop: 12, backgroundColor: '#F2F4FF', borderColor: '#D9DEFA'}}>
        <Text style={st.cardTitle}>Tu plan gratuito</Text>
        <Text style={st.cardBody}>
          {cupo ? `Incluye hasta ${cupo} servicios publicados` : 'Incluye tus primeros servicios publicados'}
          {planGratis?.vigencia ? ` durante ${planGratis.vigencia} días` : ''}. Empieza a contar cuando aprobemos tu negocio;
          el plan pago lo eliges después, cuando el gratuito esté por vencer.
        </Text>
        <Text style={[st.cardBody, {marginTop: 6}]}>
          Los métodos de pago, el horario y tus redes los completas después en tu perfil.
        </Text>
      </Card>

    </>
  );

  const pasos = {1: paso1, 2: paso2, 3: paso3};
  const esUltimo = f.step === TOTAL;

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={st.topBar}>
        <TouchableOpacity onPress={atras} style={st.topBtn} accessibilityRole="button" accessibilityLabel="Atrás">
          <Icono de="ion" name="chevron-back" size={26} color={C.navy} />
        </TouchableOpacity>
        <Text style={st.topTitle}>Registra tu negocio</Text>
        <View style={st.topBtn} />
      </View>

      <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
          {resumed ? (
            <Banner type="ok" text="Retomamos donde quedaste." actionLabel="Empezar de cero" onAction={empezarDeCero} />
          ) : null}
          <Banner text={banner.text} actionLabel={banner.text && esUltimo && !sending ? 'Reintentar' : ''} onAction={onEnviar} />
          {loaded ? pasos[f.step] : null}
        </ScrollView>

        <View style={st.footer}>
          {sendStage ? <Text style={st.stage}>{sendStage}</Text> : null}
          <PrimaryButton
            title={esUltimo ? 'Enviar a revisión' : 'Continuar'}
            onPress={esUltimo ? onEnviar : continuar}
            loading={checking || sending}
          />
        </View>
      </KeyboardAvoidingView>

      {/* Hoja para elegir cámara / galería / PDF */}
      <Modal visible={!!pickerFor} transparent animationType="fade" onRequestClose={() => setPickerFor(null)}>
        <TouchableOpacity style={st.sheetBg} activeOpacity={1} onPress={() => setPickerFor(null)}>
          <View style={st.sheet}>
            <Text style={st.sheetTitle}>{DOCS.find(d => d.key === pickerFor)?.label}</Text>
            {[
              ['camera', 'camera-outline', 'Tomar foto'],
              ['gallery', 'images-outline', 'Elegir de la galería'],
              ...(DOCS.find(d => d.key === pickerFor)?.pdf ? [['pdf', 'document-outline', 'Subir PDF']] : []),
            ].map(([src, icon, label]) => (
              <TouchableOpacity key={src} style={st.sheetItem} onPress={() => elegirDoc(src)} accessibilityRole="button">
                <Icono de="ion" name={icon} size={24} color={C.navy} />
                <Text style={st.sheetText}>{label}</Text>
              </TouchableOpacity>
            ))}
            <PrimaryButton title="Cancelar" variant="secondary" onPress={() => setPickerFor(null)} style={{marginTop: 8}} />
          </View>
        </TouchableOpacity>
      </Modal>

      <LocationPicker
        visible={mapVisible}
        lat={f.lat}
        lng={f.lng}
        onClose={() => setMapVisible(false)}
        onConfirm={({lat, lng}) => {
          setSugerencias([]);
          setF(prev => ({...prev, lat, lng, direccionMapa: '', pinOrigen: 'manual'}));
          touch('ubicacion')();
          setMapVisible(false);
          buscarDireccion(lat, lng);
        }}
      />

      <TermsModal visible={termsVisible} onClose={() => setTermsVisible(false)} onAccept={enviar} acceptLabel="Acepto y enviar" />
    </SafeAreaView>
  );
};

const st = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#FFFFFF'},
  topBar: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, height: 52},
  topBtn: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  topTitle: {flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', color: C.navy},
  body: {padding: 20, paddingTop: 8, paddingBottom: 32},
  footer: {padding: 16, paddingBottom: 12, borderTopWidth: 1, borderTopColor: C.border, backgroundColor: '#FFFFFF'},
  stage: {textAlign: 'center', color: C.muted, marginBottom: 8, fontSize: 14},
  label: {fontSize: 15, fontWeight: '700', color: C.navy, marginBottom: 8},
  opt: {fontWeight: '400', color: C.muted},
  help: {fontSize: 13, color: C.muted, marginBottom: 8},
  err: {fontSize: 13, color: C.error, marginTop: 6, marginBottom: 12, fontWeight: '600'},
  link: {color: C.blue, fontWeight: '700', fontSize: 15},
  check: {flexDirection: 'row', alignItems: 'center', minHeight: 44, marginTop: -6, marginBottom: 10},
  checkText: {marginLeft: 8, fontSize: 15, color: C.text},
  chipsRow: {flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4},
  rifChip: {minWidth: 48, paddingHorizontal: 12},
  dropdown: {minHeight: 52, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg, paddingHorizontal: 14},
  mapBtn: {flexDirection: 'row', alignItems: 'center', minHeight: 64, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg, paddingHorizontal: 14},
  mapTitle: {fontSize: 16, fontWeight: '700', color: C.navy},
  mapCard: {borderRadius: 14, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg, overflow: 'hidden'},
  mapImg: {width: '100%', height: 150, backgroundColor: '#E6E8F0'},
  mapAjustar: {position: 'absolute', right: 10, top: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, elevation: 2},
  mapAjustarText: {marginLeft: 5, fontSize: 12, fontWeight: '700', color: C.navy},
  mapPie: {flexDirection: 'row', alignItems: 'flex-start', padding: 12},
  mapAcciones: {flexDirection: 'row', marginTop: 10},
  mapAccion: {flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 46, borderRadius: 12, borderWidth: 1.5, borderColor: C.border, backgroundColor: '#FFFFFF', paddingHorizontal: 8},
  mapAccionText: {marginLeft: 6, fontSize: 13.5, fontWeight: '700', color: C.navy},
  sugRow: {flexDirection: 'row', alignItems: 'center', minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: C.border, backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 8, marginTop: 6},
  sugText: {flex: 1, marginLeft: 8, fontSize: 13.5, color: C.text},
  mapSub: {fontSize: 13, color: C.muted, marginTop: 2},
  horaRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 8},
  horaDia: {width: 48, fontSize: 15, fontWeight: '700', color: C.navy},
  horaDrop: {flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg, paddingHorizontal: 12, marginRight: 8},
  cardTitle: {fontSize: 16, fontWeight: '800', color: C.navy, marginBottom: 6},
  cardBody: {fontSize: 14, color: C.text, lineHeight: 21},
  buscador: {flexDirection: 'row', alignItems: 'center', minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg, paddingHorizontal: 14, marginBottom: 12},
  buscadorInput: {flex: 1, marginLeft: 8, fontSize: 16, color: C.text, paddingVertical: 10},
  catGrid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between'},
  grupoCab: {flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 8},
  grupoTitulo: {flex: 1, marginLeft: 8, fontSize: 14.5, fontWeight: '800', color: C.navy},
  grupoCuenta: {fontSize: 12.5, fontWeight: '700', color: C.ok},
  catCard: {width: '48.5%', minHeight: 64, flexDirection: 'row', alignItems: 'center', borderRadius: 14, backgroundColor: C.bg, borderWidth: 1.5, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10},
  catCardSel: {backgroundColor: C.navy, borderColor: C.navy},
  catCardPrincipal: {backgroundColor: C.yellow, borderColor: C.yellow},
  catNombre: {fontSize: 14, fontWeight: '700', color: C.navy},
  catPrincipalText: {fontSize: 11, fontWeight: '600', color: C.navy, marginTop: 2},
  docRow: {flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: C.border, borderRadius: 14, padding: 10, marginBottom: 10},
  docThumb: {width: 52, height: 52, borderRadius: 10},
  docThumbEmpty: {backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center'},
  docTitle: {fontSize: 15, fontWeight: '700', color: C.navy},
  docHelp: {fontSize: 13, color: C.muted, marginTop: 2},
  docAction: {minWidth: 60, minHeight: 44, alignItems: 'center', justifyContent: 'center'},
  docActionText: {color: C.blue, fontWeight: '800', fontSize: 15},
  sumRow: {flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F0F1F6'},
  sumKey: {width: 100, color: C.muted, fontSize: 14},
  sumVal: {flex: 1, color: C.text, fontSize: 14, fontWeight: '600'},
  sheetBg: {flex: 1, backgroundColor: 'rgba(13,14,45,0.55)', justifyContent: 'flex-end'},
  sheet: {backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: Platform.OS === 'ios' ? 36 : 20},
  sheetTitle: {fontSize: 17, fontWeight: '800', color: C.navy, marginBottom: 8},
  sheetItem: {flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: 12},
  sheetText: {fontSize: 16, color: C.text},
});

export default SignUpTaller;
