// Un solo juego de iconos para toda la app.
//
// Antes la app mezclaba ocho familias (FontAwesome 4 y 5, Material, Ionicons,
// Entypo, AntDesign…), cada una con su grosor y su estilo. Ahora todo sale de
// Lucide (la base del sistema visual desde la 1.4.0) y, para lo que Lucide no
// trae (motor, volante, grúa, marcas…), de Tabler con el mismo dibujo
// (ver iconosAuto.js). Iconos buscados en 21st.dev (2026-12-10).
//
// Uso:
//   <Icono nombre="camara" size={20} color={...} />
//   <Icono de="fa5" name="tools" size={20} color={...} />   // nombre heredado
// El segundo modo existe para migrar sin tocar la lógica: traduce el nombre de
// la familia vieja; si alguno no está traducido, muestra el icono de la
// familia vieja y lo avisa en desarrollo.
import React from 'react';
import {
  CircleAlert, ArrowLeft, ArrowLeftRight, ArrowRight, BadgeCheck, Banknote, Bell, Calendar, CalendarCheck,
  CalendarDays, Camera, Car, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Circle, CircleCheck,
  CircleDot, CircleHelp, CirclePlus, CircleX, ClipboardList, Clock, CloudUpload, CreditCard, Crown, DollarSign,
  Droplet, Droplets, Eye, EyeOff, FileText, Filter, Gauge, Heart, House, IdCard, Image, Images, Info, Landmark,
  Layers, LayoutGrid, LogIn, Mail, Map, MapPin, MapPinned, Maximize2, Minus, Move, Navigation, Paperclip, Pencil,
  Phone, Plus, RefreshCw, Rocket, Rss, Save, Search, Send, Settings, Smartphone, Square, SquareCheck, Star, Store,
  Trash2, TriangleAlert, Upload, User, Wallet, WifiOff, Wind, Wrench, X, Disc, Truck,
} from 'lucide-react-native';
import {ICONOS_TABLER} from './iconosAuto';

const T = ICONOS_TABLER;

/** Nombre del icono → componente. */
export const ICONOS = {
  // Generales
  inicio: House, buscar: Search, filtro: Filter, ajustes: Settings, cuadricula: LayoutGrid, capas: Layers,
  usuario: User, carnet: IdCard, entrar: LogIn, campana: Bell, cohete: Rocket, corona: Crown, tienda: Store,
  rss: Rss, corazon: Heart, estrella: Star, refrescar: RefreshCw, 'sin-internet': WifiOff, mover: Move,
  expandir: Maximize2, velocimetro: Gauge, verificado: BadgeCheck,
  // Acciones
  agregar: Plus, 'agregar-circulo': CirclePlus, menos: Minus, cerrar: X, 'cerrar-circulo': CircleX,
  listo: Check, 'listo-circulo': CircleCheck, borrar: Trash2, guardar: Save, editar: Pencil, ver: Eye,
  ocultar: EyeOff, enviar: Send, subir: Upload, 'subir-nube': CloudUpload, adjunto: Paperclip,
  // Navegación
  atras: ChevronLeft, adelante: ChevronRight, abajo: ChevronDown, arriba: ChevronUp,
  'flecha-izquierda': ArrowLeft, 'flecha-derecha': ArrowRight, intercambio: ArrowLeftRight,
  // Estados
  alerta: TriangleAlert, 'alerta-circulo': CircleAlert, info: Info, ayuda: CircleHelp,
  'radio-on': CircleDot, 'radio-off': Circle, 'casilla-on': SquareCheck, 'casilla-off': Square,
  // Archivos e imágenes
  camara: Camera, imagen: Image, imagenes: Images, documento: FileText, lista: ClipboardList,
  // Tiempo y lugar
  calendario: Calendar, 'calendario-ok': CalendarCheck, 'calendario-dia': CalendarDays, reloj: Clock,
  ubicacion: MapPin, mapa: Map, navegar: Navigation, distancia: MapPinned,
  // Dinero y contacto
  dinero: Banknote, dolar: DollarSign, tarjeta: CreditCard, billetera: Wallet, banco: Landmark, movil: Smartphone,
  telefono: Phone, correo: Mail,
  whatsapp: T['brand-whatsapp'], facebook: T['brand-facebook'], instagram: T['brand-instagram'], tiktok: T['brand-tiktok'],
  // Vehículos y taller
  carro: Car, camioneta: T['car-suv'], herramientas: Wrench, grua: T['car-crane'], choque: T['car-crash'],
  carretera: T.road, motor: T.engine, volante: T['steering-wheel'], caja: T['manual-gearbox'],
  bateria: T['battery-automotive'], aire: T['air-conditioning'], pintura: T.spray, gasolina: T['gas-station'],
  gas: T.cylinder, parabrisas: T.wiper, tapiceria: T.armchair, moto: T.motorbike, frenos: Disc, aceite: Droplet,
  lavado: Droplets, escape: Wind, camion: Truck,
};

// Traducción de los nombres de las familias viejas. Familias: fa (FontAwesome),
// fa5, fa6, mci (MaterialCommunityIcons), ion (Ionicons), ent (Entypo),
// ant (AntDesign), mi (MaterialIcons), fis (Fontisto).
const COMUNES = {
  // Ionicons / nombres compartidos
  add: 'agregar', 'alert-circle': 'alerta-circulo', 'arrow-forward': 'flecha-derecha', 'arrow-back': 'flecha-izquierda',
  'camera-outline': 'camara', checkmark: 'listo', 'checkmark-circle': 'listo-circulo',
  'checkmark-circle-outline': 'listo-circulo', 'chevron-back': 'atras', 'chevron-forward': 'adelante',
  close: 'cerrar', 'close-circle': 'cerrar-circulo', 'close-circle-outline': 'cerrar-circulo',
  'document-attach': 'adjunto', 'document-attach-outline': 'adjunto', 'document-text': 'documento',
  'document-text-outline': 'documento', 'eye-off-outline': 'ocultar', 'eye-outline': 'ver',
  'images-outline': 'imagenes', 'information-circle': 'info', location: 'ubicacion', 'location-outline': 'ubicacion',
  'map-outline': 'mapa', move: 'mover', navigate: 'navegar', 'radio-button-off': 'radio-off',
  'radio-button-on': 'radio-on', search: 'buscar', 'trash-outline': 'borrar', time: 'reloj', 'time-outline': 'reloj',
  // FontAwesome 4 y 5
  'angle-left': 'atras', 'angle-right': 'adelante', 'arrow-right': 'flecha-derecha', 'arrow-left': 'flecha-izquierda',
  calendar: 'calendario', 'calendar-o': 'calendario', 'calendar-alt': 'calendario', 'calendar-check-o': 'calendario-ok',
  'calendar-check': 'calendario-ok', 'calendar-day': 'calendario-dia', camera: 'camara', car: 'carro',
  'car-side': 'carro', check: 'listo', 'check-circle': 'listo-circulo', 'check-square': 'casilla-on',
  'square-o': 'casilla-off', 'chevron-down': 'abajo', 'chevron-left': 'atras', 'chevron-right': 'adelante',
  'chevron-up': 'arriba', 'clock-o': 'reloj', clock: 'reloj', 'credit-card': 'tarjeta', dashboard: 'velocimetro',
  'tachometer-alt': 'velocimetro', exchange: 'intercambio', 'exclamation-triangle': 'alerta',
  'exclamation-circle': 'alerta-circulo', eye: 'ver', 'facebook-square': 'facebook', 'file-text': 'documento',
  'file-text-o': 'documento', 'file-alt': 'documento', 'file-pdf': 'documento', gears: 'ajustes', cogs: 'ajustes',
  heart: 'corazon', home: 'inicio', 'id-card': 'carnet', 'id-card-o': 'carnet', image: 'imagen', instagram: 'instagram',
  map: 'mapa', 'map-marker': 'ubicacion', 'map-marker-alt': 'ubicacion', minus: 'menos', mobile: 'movil',
  money: 'dinero', 'money-bill': 'dinero', plus: 'agregar', 'plus-circle': 'agregar-circulo',
  'question-circle': 'ayuda', 'rss-square': 'rss', save: 'guardar', send: 'enviar', 'sign-in': 'entrar',
  star: 'estrella', times: 'cerrar', 'times-circle': 'cerrar-circulo', 'trash-o': 'borrar', user: 'usuario',
  whatsapp: 'whatsapp', wrench: 'herramientas', tools: 'herramientas', bell: 'campana', 'cloud-upload-alt': 'subir-nube',
  edit: 'editar', pen: 'editar', expand: 'expandir', 'expand-arrows-alt': 'expandir', filter: 'filtro',
  'info-circle': 'info', 'layer-group': 'capas', road: 'carretera', 'th-large': 'cuadricula', tiktok: 'tiktok',
  tint: 'aceite', 'oil-can': 'aceite',
  // MaterialCommunityIcons
  'alert-circle-check-outline': 'verificado', 'alert-circle-outline': 'alerta-circulo',
  'calendar-blank-outline': 'calendario', 'car-emergency': 'choque', 'car-hatchback': 'carro', 'cash-check': 'dinero',
  cash: 'dinero', 'checkbox-blank-circle-outline': 'radio-off', 'checkbox-marked-circle': 'listo-circulo',
  'clipboard-list-outline': 'lista', 'clipboard-text': 'lista', 'clipboard-text-outline': 'lista',
  'clock-outline': 'reloj', 'credit-card-clock-outline': 'tarjeta', 'credit-card-outline': 'tarjeta',
  'credit-card-multiple-outline': 'tarjeta', 'credit-card-wireless-outline': 'tarjeta', crown: 'corona',
  'currency-usd': 'dolar', 'email-outline': 'correo', 'file-document-outline': 'documento',
  'map-marker-distance': 'distancia', 'map-marker-outline': 'ubicacion', 'map-marker-radius': 'distancia',
  navigation: 'navegar', phone: 'telefono', 'phone-outline': 'telefono', refresh: 'refrescar', store: 'tienda',
  'storefront-outline': 'tienda', 'tow-truck': 'grua', 'wifi-off': 'sin-internet', 'wrench-outline': 'herramientas',
  'bank-transfer': 'banco', 'cellphone-wireless': 'movil', 'wallet-outline': 'billetera', 'wallet-plus-outline': 'billetera',
  // Áreas del catálogo de servicios (las manda el servidor en catalogoServicios.js)
  oil: 'aceite', 'car-brake-alert': 'frenos', steering: 'volante', 'car-battery': 'bateria', snowflake: 'aire',
  engine: 'motor', 'car-shift-pattern': 'caja', pipe: 'escape', spray: 'pintura', 'car-wash': 'lavado',
  'car-seat': 'tapiceria', 'car-windshield': 'parabrisas', 'gas-cylinder': 'gas', motorbike: 'moto',
  // Más Ionicons y Material de pantallas del taller
  'call-outline': 'telefono', call: 'telefono', 'construct-outline': 'herramientas', construct: 'herramientas',
  'notifications-outline': 'campana', notifications: 'campana', 'clipboard-outline': 'lista',
  'badge-account-outline': 'carnet', 'card-account-details-outline': 'carnet', 'check-decagram-outline': 'verificado',
  'garage-variant': 'tienda',
  // Entypo / AntDesign
  'chevron-small-right': 'adelante', bells: 'campana', delete: 'borrar', rocket1: 'cohete',
};

// Si un nombre no está traducido se usa la familia vieja (se cargan solo si hace falta).
const FAMILIAS = {
  fa: () => require('react-native-vector-icons/FontAwesome').default,
  fa5: () => require('react-native-vector-icons/FontAwesome5').default,
  fa6: () => require('react-native-vector-icons/FontAwesome6').default,
  mci: () => require('react-native-vector-icons/MaterialCommunityIcons').default,
  ion: () => require('react-native-vector-icons/Ionicons').default,
  ent: () => require('react-native-vector-icons/Entypo').default,
  ant: () => require('react-native-vector-icons/AntDesign').default,
  mi: () => require('react-native-vector-icons/MaterialIcons').default,
  fis: () => require('react-native-vector-icons/Fontisto').default,
};

// Figuras que en la familia vieja eran sólidas y deben seguir rellenas
// (estrellas de calificación, corazón de favorito).
const RELLENAS = new Set(['star', 'heart']);

// Sin equivalente en el juego nuevo a propósito (logos): usan su familia sin avisar.
const SIEMPRE_VIEJOS = new Set(['alpha-z-circle-outline']);

/** Nombre nuevo para un nombre viejo (o null si no hay traducción). Función pura. */
export const traducir = viejo => (typeof viejo === 'string' && COMUNES[viejo] ? COMUNES[viejo] : null);

/**
 * Icono de la app.
 * @param nombre  nombre nuevo (ver ICONOS)
 * @param de, name  familia y nombre viejos (para migrar)
 * @param relleno  rellena la figura con el color (estrellas de calificación, corazón)
 * @param enTexto  el icono va dentro de un <Text>: ahí un dibujo SVG no se muestra, así
 *                 que se usa la letra de la familia vieja
 */
export function Icono({nombre, de, name, size = 22, color = '#1F2344', strokeWidth = 2, relleno, enTexto = false, style, ...rest}) {
  const clave = nombre || traducir(name);
  const Comp = clave && !(enTexto && de) ? ICONOS[clave] : null;
  if (Comp) {
    const lleno = relleno ?? (!nombre && RELLENAS.has(name));
    return <Comp size={size} color={color} strokeWidth={strokeWidth} fill={lleno ? color : 'none'} style={style} {...rest} />;
  }
  if (de && FAMILIAS[de] && name) {
    if (__DEV__ && !enTexto && !SIEMPRE_VIEJOS.has(name)) console.warn(`[Icono] sin traducción: ${de}/${name}`);
    const Vieja = FAMILIAS[de]();
    return <Vieja name={name} size={size} color={color} style={style} {...rest} />;
  }
  if (__DEV__) console.warn(`[Icono] desconocido: ${nombre || name}`);
  return null;
}

export default Icono;
