import {
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  Modal,
  Alert,
  ScrollView,
  Image,
  Linking,
  Switch,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ActivityIndicator,
  PermissionsAndroid,
} from 'react-native';
import React, {useState, useCallback, useRef, useMemo} from 'react';
import PhoneInput from '../../ui/PhoneInput';
import {mostrarTelefono} from '../../utils/telefono';
import {OPCIONES_HORA} from '../../utils/taller';
import {areasDeEspecialidades} from '../../utils/areasServicio';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation, useRoute, useFocusEffect} from '@react-navigation/native';
import {useValues} from '../../../App';
import api from '../../../axiosInstance';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Button as UIButton, colors as ui} from '../../ui';
import {Check, X as XIcon, CircleAlert, ChevronDown, ChevronRight, MessageCircle, Navigation, Phone} from 'lucide-react-native';
import VisorFotos from '../../ui/VisorFotos';
import {abrirRutaExterna, abrirWhatsApp, llamar, puedeLlamar, puedeWhatsApp} from '../../utils/contacto';
import {puntosRevision, textoEspera, diasDesde, casoDeFicha} from '../../utils/revisionTaller';
import {textoModalidad} from '../../utils/perfilNegocio';
import {serviciosPorCompletar} from '../../utils/serviciosPorCompletar';
import ServiciosPorCompletar from '../../components/registro/ServiciosPorCompletar';
import styles from './style.css';
import TextInputs from '../../commonComponents/textInputs';
import {WebView} from 'react-native-webview';
import Geolocation from '@react-native-community/geolocation';
import notImageFound from '../../assets/noimageNew.png';
import {Dropdown} from 'react-native-element-dropdown';
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';
import DocumentPicker from 'react-native-document-picker';
import {splitDocumentId, esPdf} from '../../utils/documentId';
import {Icono} from '../../ui/Icono';

const DARK_BLUE = '#1F2344';
const YELLOW = '#FFD60A';

const MAPBOX_TOKEN = 'pk.eyJ1IjoibHVpcy1zb2x2ZXJzIiwiYSI6ImNtaTZla2k2ZzJxY3Yyam9sd3d4c2JoeDIifQ.za22tuYJ06Tf8mseJJMqmQ';

/** Picker interactivo con pin central (modo edición). */
const buildLocationPickerHTML = (lat, lng) => `<!DOCTYPE html>
<html><head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"/>
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.3.0/mapbox-gl.css" rel="stylesheet"/>
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.3.0/mapbox-gl.js"><\/script>
  <style>
    *{margin:0;padding:0;box-sizing:border-box;}
    body{width:100vw;height:100vh;overflow:hidden;font-family:-apple-system,sans-serif;background:#1D1E56;}
    #map{width:100%;height:100%;}
    .mapboxgl-ctrl-bottom-left,.mapboxgl-ctrl-bottom-right,.mapboxgl-ctrl-logo{display:none!important;}
    #pin{position:absolute;top:50%;left:50%;transform:translate(-50%,-100%);z-index:10;pointer-events:none;}
    #pin svg{filter:drop-shadow(0 3px 6px rgba(0,0,0,0.4));}
    #bottom{position:absolute;bottom:0;left:0;right:0;background:#1D1E56;border-radius:22px 22px 0 0;padding:16px 20px 40px;box-shadow:0 -4px 24px rgba(0,0,0,0.4);z-index:20;}
    #handle{width:36px;height:4px;background:rgba(255,255,255,0.15);border-radius:2px;margin:0 auto 14px;}
    #confirm-btn{width:100%;padding:17px 0;border:none;border-radius:16px;background:#FFD60A;font-size:16px;font-weight:900;color:#1D1E56;cursor:pointer;}
    #hint{position:absolute;top:80px;left:50%;transform:translateX(-50%);background:rgba(29,30,86,0.82);border-radius:20px;padding:7px 16px;z-index:15;pointer-events:none;white-space:nowrap;}
    #hint span{font-size:12px;color:#FFFFFF;font-weight:600;}
    #locate-btn{position:absolute;top:16px;right:16px;width:46px;height:46px;border-radius:23px;background:#FFFFFF;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 12px rgba(0,0,0,0.3);z-index:15;transition:opacity 0.2s;}
    #locate-btn.loading{opacity:0.5;pointer-events:none;}
    @keyframes spin{to{transform:rotate(360deg);}}
    #locate-btn.loading svg{animation:spin 0.9s linear infinite;}
  </style>
</head><body>
<div id="map"></div>
<div id="pin"><svg width="36" height="44" viewBox="0 0 36 44" fill="none"><path d="M18 0C8.06 0 0 8.06 0 18c0 13.5 18 26 18 26S36 31.5 36 18C36 8.06 27.94 0 18 0z" fill="#E11D48"/><circle cx="18" cy="18" r="7" fill="white"/></svg></div>
<div id="hint"><span>Mueve el mapa para ajustar el pin</span></div>
<button id="locate-btn" onclick="requestLocation()"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="#1D1E56" stroke-width="2.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="#1D1E56" stroke-width="2.2" stroke-linecap="round"/></svg></button>
<div id="bottom"><div id="handle"></div><button id="confirm-btn" onclick="confirm()">Usar esta ubicación</button></div>
<script>
mapboxgl.accessToken='${MAPBOX_TOKEN}';
var map=new mapboxgl.Map({container:'map',style:'mapbox://styles/mapbox/streets-v12',center:[${lng},${lat}],zoom:15,attributionControl:false});
var currentLng=${lng},currentLat=${lat};
map.on('move',function(){var c=map.getCenter();currentLng=+c.lng.toFixed(6);currentLat=+c.lat.toFixed(6);});
setTimeout(function(){var h=document.getElementById('hint');if(h)h.style.display='none';},3000);
function confirm(){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({type:'confirm',lat:currentLat,lng:currentLng}));}
function requestLocation(){var btn=document.getElementById('locate-btn');if(btn)btn.classList.add('loading');window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({type:'requestLocation'}));}
window.flyToLocation=function(lat,lng){currentLat=lat;currentLng=lng;map.flyTo({center:[lng,lat],zoom:16,duration:800,essential:true});var btn=document.getElementById('locate-btn');if(btn)btn.classList.remove('loading');};
<\/script></body></html>`;

/** Visor de solo lectura con marker (modo visualización). */
const buildLocationViewerHTML = (lat, lng) => `<!DOCTYPE html>
<html><head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"/>
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.3.0/mapbox-gl.css" rel="stylesheet"/>
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.3.0/mapbox-gl.js"><\/script>
  <style>
    *{margin:0;padding:0;box-sizing:border-box;}
    body{width:100vw;height:100vh;overflow:hidden;}
    #map{width:100%;height:100%;}
    .mapboxgl-ctrl-bottom-left,.mapboxgl-ctrl-bottom-right,.mapboxgl-ctrl-logo,.mapboxgl-ctrl-top-right,.mapboxgl-ctrl-top-left{display:none!important;}
  </style>
</head><body>
<div id="map"></div>
<script>
mapboxgl.accessToken='${MAPBOX_TOKEN}';
var map=new mapboxgl.Map({container:'map',style:'mapbox://styles/mapbox/navigation-night-v1',center:[${lng},${lat}],zoom:15,attributionControl:false,interactive:true});
new mapboxgl.Marker({color:'#E11D48'}).setLngLat([${lng},${lat}]).addTo(map);
<\/script></body></html>`;

// Etiqueta en 12 h, valor en 24 h (lo que guarda el servidor).
const TIME_OPTIONS = OPCIONES_HORA;

const BUSINESS_DAYS = [
  {key: 'lunes', label: 'Lunes'},
  {key: 'martes', label: 'Martes'},
  {key: 'miercoles', label: 'Miércoles'},
  {key: 'jueves', label: 'Jueves'},
  {key: 'viernes', label: 'Viernes'},
  {key: 'sabado', label: 'Sábado'},
  {key: 'domingo', label: 'Domingo'},
];

const METODOS_PAGO_DEF = [
  {label: 'Efectivo', value: 'efectivo'},
  {label: 'Pago Móvil', value: 'pagoMovil'},
  {label: 'Punto de venta', value: 'puntoVenta'},
  {label: 'Crédito internacional', value: 'tarjetaCreditoI'},
  {label: 'Crédito nacional', value: 'tarjetaCreditoN'},
  {label: 'Transferencia', value: 'transferencia'},
  {label: 'Zelle', value: 'zelle'},
  {label: 'Zinli', value: 'zinli'},
];

const ESTADOS_VZ = [
  {label: 'Seleccione un estado', value: ''},
  {label: 'Amazonas', value: 'Amazonas'},
  {label: 'Anzoátegui', value: 'Anzoátegui'},
  {label: 'Apure', value: 'Apure'},
  {label: 'Aragua', value: 'Aragua'},
  {label: 'Barinas', value: 'Barinas'},
  {label: 'Bolívar', value: 'Bolívar'},
  {label: 'Carabobo', value: 'Carabobo'},
  {label: 'Cojedes', value: 'Cojedes'},
  {label: 'Delta Amacuro', value: 'Delta Amacuro'},
  {label: 'Distrito Capital', value: 'Distrito Capital'},
  {label: 'Falcón', value: 'Falcón'},
  {label: 'Guárico', value: 'Guárico'},
  {label: 'Lara', value: 'Lara'},
  {label: 'La Guaira', value: 'La Guaira'},
  {label: 'Mérida', value: 'Mérida'},
  {label: 'Miranda', value: 'Miranda'},
  {label: 'Monagas', value: 'Monagas'},
  {label: 'Nueva Esparta', value: 'Nueva Esparta'},
  {label: 'Portuguesa', value: 'Portuguesa'},
  {label: 'Sucre', value: 'Sucre'},
  {label: 'Táchira', value: 'Táchira'},
  {label: 'Trujillo', value: 'Trujillo'},
  {label: 'Yaracuy', value: 'Yaracuy'},
  {label: 'Zulia', value: 'Zulia'},
];

const PREFIX_RIF = [
  {label: 'C-', value: 'C-'},
  {label: 'E-', value: 'E-'},
  {label: 'G-', value: 'G-'},
  {label: 'J-', value: 'J-'},
  {label: 'P-', value: 'P-'},
  {label: 'V-', value: 'V-'},
];

const buildDefaultBusinessHours = () =>
  BUSINESS_DAYS.reduce((acc, day) => {
    acc[day.key] = {enabled: false, open: '08:00', close: '17:00'};
    return acc;
  }, {});

const mergeHorariosFromApi = raw => {
  const base = buildDefaultBusinessHours();
  if (!raw || typeof raw !== 'object') return base;
  BUSINESS_DAYS.forEach(({key}) => {
    const item = raw[key];
    if (item && typeof item === 'object') {
      base[key] = {
        enabled: !!item.enabled,
        open: item.open || base[key].open,
        close: item.close || base[key].close,
      };
    }
  });
  return base;
};

const docUrlFromApi = v => {
  if (v == null || v === '') return '';
  const s = typeof v === 'string' ? v.trim() : String(v).trim();
  if (!/^https?:\/\//i.test(s)) return '';
  // Strip previous cache-buster before adding a fresh one
  const base = s.replace(/([?&])t=\d+(&|$)/, '$2').replace(/[?&]$/, '');
  return `${base}${base.includes('?') ? '&' : '?'}t=${Date.now()}`;
};

// ── Section header: ALL CAPS + horizontal line ──────────────────────────────
const SectionHeader = ({title}) => (
  <View style={styles.sectionHeaderRow}>
    <Text style={styles.sectionHeaderText}>{title.toUpperCase()}</Text>
    <View style={styles.sectionHeaderLine} />
  </View>
);

// ── Sección que se pliega al revisar (el certificador abre solo lo que necesita)
const Seccion = ({titulo, plegable, abierta, onToggle, resumen, children}) => (
  <View style={styles.section}>
    {plegable ? (
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{expanded: !!abierta}}
        accessibilityLabel={`${titulo}${resumen ? `: ${resumen}` : ''}. ${abierta ? 'Plegar' : 'Ver'}`}
        style={({pressed}) => [fx.plegable, pressed && {opacity: 0.7}]}>
        <View style={{flex: 1}}>
          <Text style={styles.sectionHeaderText}>{titulo.toUpperCase()}</Text>
          {!abierta && resumen ? (
            <Text style={fx.plegableResumen} numberOfLines={1}>
              {resumen}
            </Text>
          ) : null}
        </View>
        {abierta ? (
          <ChevronDown size={20} color="#5B6078" strokeWidth={2.2} />
        ) : (
          <ChevronRight size={20} color="#5B6078" strokeWidth={2.2} />
        )}
      </Pressable>
    ) : (
      <SectionHeader title={titulo} />
    )}
    {!plegable || abierta ? children : null}
  </View>
);

// ── Field row: text in view mode, input in edit mode ───────────────────────
// Pass `value` for text-based fields. Omit `value` for complex fields
// (Dropdown, Map, RadioButton) — they always render children.
const FieldBlock = ({label, value, children, isEditing = false, vertical = false}) => {
  // Complex field (no value prop) — always render children (no border wrapper)
  if (value === undefined) {
    if (vertical) {
      return (
        <View style={styles.fieldWrap}>
          <Text style={[styles.fieldLabelTop, isEditing && styles.fieldLabelActive]}>
            {label}
          </Text>
          {children}
        </View>
      );
    }
    return (
      <View style={[styles.fieldRow, isEditing ? styles.fieldRowEditing : styles.fieldRowReadonly]}>
        <Text style={[styles.fieldLabelInline, isEditing && styles.fieldLabelActive]} numberOfLines={2}>
          {label}
        </Text>
        <View style={styles.fieldInputCell}>{children}</View>
      </View>
    );
  }

  // Text field — view mode: label + value display
  if (!isEditing) {
    return (
      <View style={styles.fieldDisplayRow}>
        <Text style={styles.fieldDisplayLabel}>{label}</Text>
        <Text style={styles.fieldDisplayValue} numberOfLines={4}>
          {String(value).trim() || '—'}
        </Text>
      </View>
    );
  }

  // Text field — edit mode: input wrapped with border
  if (vertical) {
    return (
      <View style={styles.fieldWrap}>
        <Text style={[styles.fieldLabelTop, styles.fieldLabelActive]}>{label}</Text>
        <View style={styles.fieldInputEditing}>{children}</View>
      </View>
    );
  }
  return (
    <View style={styles.fieldRowEditing}>
      <Text style={[styles.fieldLabelInline, styles.fieldLabelActive]} numberOfLines={2}>
        {label}
      </Text>
      <View style={styles.fieldInputEditing}>{children}</View>
    </View>
  );
};

// ── Edit input: simple bordered TextInput ───────────────────────────────────
const EditInput = ({value, onChangeText, keyboardType, multiline, height, placeholder, autoCapitalize, editable = true}) => (
  <TextInput
    value={value}
    onChangeText={onChangeText}
    keyboardType={keyboardType}
    multiline={multiline}
    textAlignVertical={multiline ? 'top' : 'center'}
    placeholder={placeholder || ''}
    placeholderTextColor="#9CA3AF"
    autoCapitalize={autoCapitalize || 'sentences'}
    editable={editable}
    style={[
      styles.editInput,
      !editable && styles.editInputDisabled,
      multiline && {height: height || 100, paddingTop: 10},
    ]}
  />
);

// ── Payment chip ────────────────────────────────────────────────────────────
const PagoChip = ({method, index, toggleMetodoPago, isEditing}) => (
  <TouchableOpacity
    style={[styles.pagoChip, method.checked && styles.pagoChipActive]}
    onPress={() => toggleMetodoPago(index)}
    disabled={!isEditing}
    activeOpacity={0.75}>
    {method.checked ? (
      <Icono de="fa" name="check" size={11} color="#FFFFFF" style={{marginRight: 5}} />
    ) : null}
    <Text style={[styles.pagoChipText, method.checked && styles.pagoChipTextActive]}>
      {method.label}
    </Text>
  </TouchableOpacity>
);

// ─────────────────────────────────────────────────────────────────────────────
const FormTaller = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute();
  const [isEditing, setIsEditing] = useState(false);

  const [NameTaller, setNameTaller] = useState('');
  const [email, setEmail] = useState('');
  const [cedula, setcedula] = useState('');
  const [Nombre, setNombre] = useState('');
  const [phone, setPhone] = useState('');
  const [Direccion, setDireccion] = useState('');
  const [RegComercial, setRegComercial] = useState('');
  const [Caracteristicas, setCaracteristicas] = useState('');
  const [Tarifa, setTarifa] = useState('');
  const [Experiencia, setExperiencia] = useState('');
  const [LinkFacebook, setLinkFacebook] = useState('');
  const [LinkInstagram, setLinkInstagram] = useState('');
  const [LinkTiktok, setLinkTiktok] = useState('');
  const [Garantia, setGarantia] = useState('');
  const [seguro, setseguro] = useState('');
  const [checked, setChecked] = useState('no');
  const [selectedPrefix, setSelectedPrefix] = useState('J-');
  const [whats, setwhats] = useState('');
  const [metodosPago, setMetodosPago] = useState(
    METODOS_PAGO_DEF.map(m => ({...m, checked: false})),
  );
  const [estadoSelected, setestadoSelected] = useState('');
  const [imagePerfil, setimagePerfil] = useState('');
  const [rifIdFiscalUrl, setRifIdFiscalUrl] = useState('');
  const [rifIdFiscalBase64, setRifIdFiscalBase64] = useState('');
  const [rifIdFiscalLocalUri, setRifIdFiscalLocalUri] = useState('');

  const [permisoOperacionUrl, setPermisoOperacionUrl] = useState('');
  const [permisoOperacionBase64, setPermisoOperacionBase64] = useState('');
  const [permisoOperacionLocalUri, setPermisoOperacionLocalUri] = useState('');

  const [logotipoNegocioUrl, setLogotipoNegocioUrl] = useState('');
  const [logotipoNegocioBase64, setLogotipoNegocioBase64] = useState('');
  const [logotipoNegocioLocalUri, setLogotipoNegocioLocalUri] = useState('');

  const [fotoFrenteTallerUrl, setFotoFrenteTallerUrl] = useState('');
  const [fotoFrenteTallerBase64, setFotoFrenteTallerBase64] = useState('');
  const [fotoFrenteTallerLocalUri, setFotoFrenteTallerLocalUri] = useState('');

  const [fotoInternaTallerUrl, setFotoInternaTallerUrl] = useState('');
  const [fotoInternaTallerBase64, setFotoInternaTallerBase64] = useState('');
  const [fotoInternaTallerLocalUri, setFotoInternaTallerLocalUri] = useState('');
  const [lat, setlat] = useState(10.4806);
  const [lng, setlng] = useState(-66.9036);
  const [locationPicked, setLocationPicked] = useState(false);
  const [locationManuallyModified, setLocationManuallyModified] = useState(false);
  const [locationPickerVisible, setLocationPickerVisible] = useState(false);
  const [locationViewerVisible, setLocationViewerVisible] = useState(false);
  const locationPickerRef = useRef(null);
  const [businessHours, setBusinessHours] = useState(buildDefaultBusinessHours);

  const [profileLoaded, setProfileLoaded] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [accionesModalVisible, setAccionesModalVisible] = useState(false);
  const [tipoAccion, settipoAccion] = useState('');
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [successModalType, setSuccessModalType] = useState(null); // null | 'aprobado' | 'rechazado'
  const [uidTaller, setuidTaller] = useState('');
  const [dataTaller, setdataTaller] = useState(null);
  const [abriendoSelfie, setAbriendoSelfie] = useState(false);
  const scrollRef = useRef(null);
  // Servicios cargados: { total, publicados } o null mientras se consulta.
  const [conteoServicios, setConteoServicios] = useState(null);
  const [saving, setSaving] = useState(false);
  const [imgFullscreen, setImgFullscreen] = useState(null);
  const [abiertas, setAbiertas] = useState({});

  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [photoModalTarget, setPhotoModalTarget] = useState(null); // { setBase64, setLocalUri }

  const {bgFullStyle} = useValues();

  useFocusEffect(
    useCallback(() => {
      const uid = route.params?.uid;
      if (!uid) return;
      setModalVisible(false);
      setAccionesModalVisible(false);
      setIsEditing(false);
      setuidTaller(uid);
      getData(uid);
      setConteoServicios(null);
      api
        .post('/usuarios/getServicesByTalleruid', {uid_taller: uid})
        .then(r => {
          const lista = Array.isArray(r?.data?.services) ? r.data.services : [];
          setConteoServicios({
            total: lista.length,
            publicados: lista.filter(x => x?.estatus === true).length,
            nombres: lista.map(x => ({nombre_servicio: x?.nombre_servicio})),
          });
        })
        // Sin servicios el servidor responde 404: es «ninguno». Con cualquier
        // otro fallo no se sabe cuántos hay, y no se afirma que falten.
        .catch(e => setConteoServicios(e?.response?.status === 404 ? {total: 0, publicados: 0, nombres: []} : null));
    }, [route.params?.uid]),
  );

  const getData = async uid => {
    setProfileLoaded(false);
    try {
      const response = await api.post('/usuarios/getUserByUid', {uid});
      const result = response.data;
      if (response.status !== 200 || !result?.userData) {
        console.warn('Usuario no encontrado');
        return;
      }
      const ud = result.userData;
      const pickDocUrl = key => docUrlFromApi(ud[key] ?? result[key]);

      setdataTaller(ud);
      setNameTaller(ud.nombre || '');
      setNombre(ud.nombre || '');
      setEmail(ud.email || '');
      setPhone(ud.phone != null ? String(ud.phone) : '');
      setDireccion(ud.Direccion || '');
      setRegComercial(ud.RegComercial != null ? String(ud.RegComercial) : '');
      setCaracteristicas(ud.Caracteristicas || '');
      setTarifa(ud.Tarifa || '');
      setExperiencia(ud.Experiencia || '');
      setLinkFacebook(ud.LinkFacebook || '');
      setLinkInstagram(ud.LinkInstagram || '');
      setLinkTiktok(ud.LinkTiktok || '');
      setGarantia(ud.Garantia || '');
      setseguro(ud.seguro || '');
      setimagePerfil(ud.image_perfil ? docUrlFromApi(ud.image_perfil) : '');
      setestadoSelected(ud.estado || '');
      setwhats(ud.whatsapp != null && ud.whatsapp !== '' ? String(ud.whatsapp) : '');

      if (ud.ubicacion?.lat != null && ud.ubicacion?.lng != null) {
        setlat(Number(ud.ubicacion.lat));
        setlng(Number(ud.ubicacion.lng));
        setLocationPicked(true);
        setLocationManuallyModified(false);
      }

      if (ud.metodos_pago && typeof ud.metodos_pago === 'object') {
        setMetodosPago(
          METODOS_PAGO_DEF.map(m => ({...m, checked: !!ud.metodos_pago[m.value]})),
        );
      }

      let horariosRaw = ud.horarios_atencion;
      if (typeof horariosRaw === 'string' && horariosRaw.trim()) {
        try {
          horariosRaw = JSON.parse(horariosRaw);
        } catch {
          horariosRaw = null;
        }
      }
      setBusinessHours(mergeHorariosFromApi(horariosRaw));

      const ag = ud.agenteAutorizado;
      setChecked(
        ag === true || ag === 'si' || ag === 'Sí' || ag === 'SI' ? 'si' : 'no',
      );

      if (ud.rif && String(ud.rif).includes('-')) {
        const parts = splitDocumentId(ud.rif);
        setcedula(parts[1] || '');
        setSelectedPrefix(`${parts[0]}-`);
      } else if (ud.rif != null && ud.rif !== '') {
        setcedula(String(ud.rif));
      }

      setRifIdFiscalUrl(pickDocUrl('rifIdFiscal'));
      setPermisoOperacionUrl(pickDocUrl('permisoOperacion'));
      setLogotipoNegocioUrl(pickDocUrl('logotipoNegocio'));
      setFotoFrenteTallerUrl(pickDocUrl('fotoFrenteTaller'));
      setFotoInternaTallerUrl(pickDocUrl('fotoInternaTaller'));

      setProfileLoaded(true);
    } catch (error) {
      setProfileLoaded(false);
      console.error('Error getUserByUid:', error.response?.data?.message || error.message);
    }
  };

  const getImageName = url =>
    typeof url === 'string' && url ? url.split('/').pop() : '';

  const docImageTodelete = (storedUrl, newBase64) =>
    storedUrl && newBase64 ? getImageName(storedUrl) : '';

  const documentValueForApi = (payloadField, urlStored) => {
    if (payloadField != null && String(payloadField).trim() !== '')
      return String(payloadField).trim();
    return urlStored != null && urlStored !== '' ? String(urlStored) : '';
  };

  const showToast = text => Alert.alert('Solvers Informa', text);

  const handleLocationPickerMessage = useCallback(event => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'confirm') {
        setlat(data.lat);
        setlng(data.lng);
        setLocationPicked(true);
        setLocationManuallyModified(true);
        setLocationPickerVisible(false);
      } else if (data.type === 'requestLocation') {
        const doFly = (latitude, longitude) => {
          locationPickerRef.current?.injectJavaScript(
            `window.flyToLocation(${latitude}, ${longitude}); true;`,
          );
        };
        if (Platform.OS === 'ios') {
          Geolocation.requestAuthorization();
          Geolocation.getCurrentPosition(
            pos => doFly(pos.coords.latitude, pos.coords.longitude),
            () => {},
            {enableHighAccuracy: true, timeout: 10000},
          );
        } else {
          PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          ).then(granted => {
            if (granted === PermissionsAndroid.RESULTS.GRANTED) {
              Geolocation.getCurrentPosition(
                pos => doFly(pos.coords.latitude, pos.coords.longitude),
                () => {},
                {enableHighAccuracy: true, timeout: 10000},
              );
            }
          });
        }
      }
    } catch {}
  }, []);

  const fileToBase64 = uri =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onload = () => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(xhr.response);
      };
      xhr.onerror = reject;
      xhr.open('GET', uri);
      xhr.responseType = 'blob';
      xhr.send();
    });

  const applyPhotoResult = (target, uri, b64) => {
    if (!target) return;
    if (target.setBase64) target.setBase64(b64);
    if (target.setLocalUri) target.setLocalUri(uri);
  };

  const openPhotoOptions = (setBase64Fn, setLocalUriFn) => {
    setPhotoModalTarget({setBase64: setBase64Fn, setLocalUri: setLocalUriFn});
    setPhotoModalVisible(true);
  };

  const handlePickGallery = () => {
    setPhotoModalVisible(false);
    setTimeout(() => {
      launchImageLibrary(
        {mediaType: 'photo', includeBase64: true, selectionLimit: 1},
        response => {
          if (response.didCancel || response.error) return;
          const asset = response.assets?.[0];
          if (asset) applyPhotoResult(photoModalTarget, asset.uri, asset.base64);
        },
      );
    }, 400);
  };

  const handlePickCamera = async () => {
    setPhotoModalVisible(false);
    setTimeout(async () => {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) return;
      }
      launchCamera(
        {mediaType: 'photo', includeBase64: true},
        response => {
          if (response.didCancel || response.error) return;
          const asset = response.assets?.[0];
          if (asset) applyPhotoResult(photoModalTarget, asset.uri, asset.base64);
        },
      );
    }, 400);
  };

  const handlePickDocument = () => {
    setPhotoModalVisible(false);
    setTimeout(async () => {
      try {
        const res = await DocumentPicker.pickSingle({
          type: [DocumentPicker.types.allFiles],
        });
        const b64 = await fileToBase64(res.uri);
        applyPhotoResult(photoModalTarget, res.uri, b64);
      } catch (e) {
        if (!DocumentPicker.isCancel(e)) console.warn(e);
      }
    }, 400);
  };

  const selectDocument = (setBase64, setLocalUri) => {
    launchImageLibrary({mediaType: 'photo', includeBase64: true}, response => {
      if (!response.didCancel && !response.errorCode && response.assets?.[0]) {
        const asset = response.assets[0];
        if (asset.base64) setBase64(asset.base64);
        if (asset.uri) setLocalUri(asset.uri);
      }
    });
  };

  const toggleMetodoPago = index => {
    if (!isEditing) return;
    setMetodosPago(prev => {
      const next = [...prev];
      next[index] = {...next[index], checked: !next[index].checked};
      return next;
    });
  };

  const buildPayload = useCallback(
    () => ({
      nombre: Nombre ?? '',
      rif: `${selectedPrefix}${cedula}`,
      phone: String(phone ?? '').replace(/\s+/g, ''),
      email: email ?? '',
      Direccion: Direccion ?? '',
      RegComercial: RegComercial ?? '',
      Caracteristicas: Caracteristicas ?? '',
      Experiencia: Experiencia ?? '',
      LinkFacebook: LinkFacebook ?? '',
      LinkInstagram: LinkInstagram ?? '',
      LinkTiktok: LinkTiktok ?? '',
      seguro: seguro ?? '',
      agenteAutorizado: checked === 'si',
      whatsapp: String(whats ?? '').replace(/\s+/g, ''),
      metodos_pago: metodosPago.reduce((acc, m) => {
        acc[m.value] = m.checked;
        return acc;
      }, {}),
      estado: estadoSelected ?? '',
      horarios_atencion: businessHours,
      lat,
      lng,
      ubicacion: {lat, lng},
    }),
    [
      Nombre, selectedPrefix, cedula, phone, email, Direccion, RegComercial,
      Caracteristicas, Experiencia, LinkFacebook, LinkInstagram, LinkTiktok,
      seguro, checked, whats, metodosPago, estadoSelected, businessHours, lat, lng,
    ],
  );

  const handleSave = async () => {
    if (!uidTaller || saving) return;
    const payload = buildPayload();
    setSaving(true);
    try {
      const [phoneRes, emailRes] = await Promise.all([
        api.post('/home/validatePhone', {phone: payload.phone, uid: uidTaller}),
        api.post('/home/validateEmail', {email: payload.email, uid: uidTaller}),
      ]);
      if (
        phoneRes.status !== 200 || phoneRes.data.valid !== true ||
        emailRes.status !== 200 || emailRes.data.valid !== true
      ) {
        showToast('El teléfono o correo ya está registrado.');
        return;
      }
      const body = {
        uid: uidTaller,
        ...payload,
        Tarifa: Tarifa ?? '',
        Garantia: Garantia ?? '',
        base64: '',
        imageTodelete: '',
        rifIdFiscal: documentValueForApi(rifIdFiscalBase64, rifIdFiscalUrl),
        permisoOperacion: documentValueForApi(permisoOperacionBase64, permisoOperacionUrl),
        logotipoNegocio: documentValueForApi(logotipoNegocioBase64, logotipoNegocioUrl),
        fotoFrenteTaller: documentValueForApi(fotoFrenteTallerBase64, fotoFrenteTallerUrl),
        fotoInternaTaller: documentValueForApi(fotoInternaTallerBase64, fotoInternaTallerUrl),
        rifIdFiscalTodelete: docImageTodelete(rifIdFiscalUrl, rifIdFiscalBase64),
        permisoOperacionTodelete: docImageTodelete(permisoOperacionUrl, permisoOperacionBase64),
        logotipoNegocioTodelete: docImageTodelete(logotipoNegocioUrl, logotipoNegocioBase64),
        fotoFrenteTallerTodelete: docImageTodelete(fotoFrenteTallerUrl, fotoFrenteTallerBase64),
        fotoInternaTallerTodelete: docImageTodelete(fotoInternaTallerUrl, fotoInternaTallerBase64),
      };
      const response = await api.post('/usuarios/UpdateTallerUsuarioDocs', body);
      if (response.status === 200 || response.status === 201) {
        showToast('Negocio actualizado exitosamente');
        setIsEditing(false);
      } else {
        showToast(response.data?.message || 'Error inesperado');
      }
    } catch (error) {
      showToast(error.response?.data?.message || 'Error en la solicitud');
    } finally {
      setSaving(false);
    }
  };

  const onHandleChange = type => {
    settipoAccion(type);
    setModalVisible(true);
  };

  const onAccionEditarUsuario = () => {
    setAccionesModalVisible(false);
    const entrando = !isEditing;
    setIsEditing(entrando);
    // Antes la lista quedaba a media altura porque los campos cambian de
    // tamaño al volverse editables. Se vuelve arriba para empezar por el inicio.
    if (entrando) setTimeout(() => scrollRef.current?.scrollTo({y: 0, animated: true}), 80);
  };

  // Tocar un documento vacío fuera de edición entra en edición y abre el selector.
  const subirDocumento = onSelect => {
    if (!isEditing) setIsEditing(true);
    onSelect();
  };

  const onAccionAprobar = () => {
    setAccionesModalVisible(false);
    onHandleChange('Aprobar');
  };

  const onAccionRechazar = () => {
    setAccionesModalVisible(false);
    onHandleChange('Rechazar');
  };

  const onCancel = () => {
    setModalVisible(false);
    setMotivoRechazo('');
  };
  const onCerrarMenuAcciones = () => setAccionesModalVisible(false);

  const onConfirm = async () => {
    try {
      const jsonValue = await AsyncStorage.getItem('@userInfo');
      const userLogged = jsonValue != null ? JSON.parse(jsonValue) : null;
      if (!userLogged?.uid || !uidTaller || !dataTaller) {
        Alert.alert('Solvers Informa', 'No se pudo completar la acción.');
        return;
      }
      const nuevoStatus = tipoAccion === 'Aprobar' ? 'Aprobado' : 'Rechazado';
      const response = await api.post('/usuarios/actualizarStatusUsuario', {
        uid: uidTaller,
        nuevoStatus,
        certificador_nombre: userLogged.nombre,
        certificador_key: userLogged.uid,
        ...(tipoAccion === 'Rechazar' && motivoRechazo.trim()
          ? {motivoRechazo: motivoRechazo.trim()}
          : {}),
        // Persona natural: lo que se revisó en pantalla. Si el negocio lo
        // cambió mientras tanto, el servidor no deja decidir (409).
        ...(dataTaller.tipo_persona === 'natural'
          ? {cedula_revisada: dataTaller.cedula || '', selfie_revisada: dataTaller.selfieCedula || ''}
          : {}),
      });
      if (
        response.data?.message ===
        'El estado del usuario ha sido actualizado exitosamente'
      ) {
        setModalVisible(false);
        setMotivoRechazo('');
        try {
          await api.post('/usuarios/sendNotification', {
            token: dataTaller.token,
            title: tipoAccion === 'Aprobar'
              ? 'Notificación de Aprobación de Taller'
              : 'Notificación de Rechazo de Taller',
            body: tipoAccion === 'Aprobar'
              ? '¡Felicitaciones! Su taller ha sido aprobado con éxito.'
              : 'Su taller no fue aprobado. Revise los requisitos e inténtelo nuevamente.',
            secretCode: tipoAccion === 'Aprobar' ? 'Aprovado Taller' : 'Rechazo Taller',
          });
        } catch (e) {
          console.log(e);
        }
        setSuccessModalType(tipoAccion === 'Aprobar' ? 'aprobado' : 'rechazado');
      } else {
        showToast('Ha ocurrido un error');
        setModalVisible(false);
        navigation.goBack();
      }
    } catch (e) {
      if (e?.response?.status === 409) {
        setModalVisible(false);
        Alert.alert(
          'La ficha cambió',
          e?.response?.data?.message || 'El negocio actualizó su información mientras la revisabas. Ábrela de nuevo antes de decidir.',
          [{text: 'Volver a la lista', onPress: () => navigation.goBack()}],
        );
        return;
      }
      console.error(e);
      showToast('Ha ocurrido un error');
      setModalVisible(false);
      navigation.goBack();
    }
  };

  const mapLat = typeof lat === 'number' ? lat : Number(lat);
  const mapLng = typeof lng === 'number' ? lng : Number(lng);
  const showMap = Number.isFinite(mapLat) && Number.isFinite(mapLng);

  // Lo que el certificador revisa antes de aprobar, a la vista y en orden.
  const revision = puntosRevision({
    rif: !!String(cedula || '').trim(),
    docRif: !!(rifIdFiscalUrl || rifIdFiscalLocalUri),
    frente: !!(fotoFrenteTallerUrl || fotoFrenteTallerLocalUri),
    interior: !!(fotoInternaTallerUrl || fotoInternaTallerLocalUri),
    ubicacion: !!locationPicked,
    servicios: conteoServicios ? conteoServicios.total : null,
    ...casoDeFicha(dataTaller),
  });
  const caso = casoDeFicha(dataTaller);

  // Selfie con la cédula: se pide un enlace de 5 minutos al abrirla.
  const verSelfie = async () => {
    if (!uidTaller || abriendoSelfie) return;
    setAbriendoSelfie(true);
    try {
      const {data} = await api.post('/usuarios/selfieCedula', {uid: uidTaller});
      if (data?.url) setImgFullscreen(data.url);
    } catch (e) {
      Alert.alert('Solvers', e?.response?.data?.message || 'No pudimos abrir la selfie. Intenta de nuevo.');
    } finally {
      setAbriendoSelfie(false);
    }
  };
  const revisionOk = revision.filter(r => r.ok).length;
  // Lo que el negocio eligió en el registro y todavía no tiene creado como
  // servicio. El registro guarda la elección, no crea servicios (Req. 005).
  const porCompletar = conteoServicios
    ? serviciosPorCompletar(dataTaller?.especialidades, conteoServicios.nombres)
    : [];
  const textoServicios = !conteoServicios
    ? ''
    : [
        conteoServicios.total > 0
          ? `${conteoServicios.total} servicio${conteoServicios.total === 1 ? '' : 's'}`
          : porCompletar.length
          ? null
          : 'Sin servicios',
        porCompletar.length ? `${porCompletar.length} por completar` : null,
      ]
        .filter(Boolean)
        .join(' · ');
  const porDecidir = ['En espera por aprobación', 'En espera de documentos', 'Pendiente'].includes(dataTaller?.status);
  const statusLabel = STATUS_LABEL[dataTaller?.status] || dataTaller?.status || '';

  // Al revisar, los datos secundarios se pliegan; al editar se ve todo.
  const plegable = porDecidir && !isEditing;
  const alternarSeccion = k => setAbiertas(a => ({...a, [k]: !a[k]}));

  // Fotos para el visor (los PDF se abren en el lector del sistema).
  const fotosVisor = [
    {label: 'RIF', uri: rifIdFiscalLocalUri || rifIdFiscalUrl},
    {label: 'Frente del taller', uri: fotoFrenteTallerLocalUri || fotoFrenteTallerUrl},
    {label: 'Interior del taller', uri: fotoInternaTallerLocalUri || fotoInternaTallerUrl},
    {label: 'Logo', uri: logotipoNegocioLocalUri || logotipoNegocioUrl},
    {label: 'Permiso de operación', uri: permisoOperacionLocalUri || permisoOperacionUrl},
  ].filter(f => f.uri && !esPdf(f.uri));
  // Si la foto tocada no está en la lista (no debería pasar: los PDF no la
  // abren aquí), se muestra sola en vez de otra.
  const indiceTocada = fotosVisor.findIndex(f => f.uri === imgFullscreen);
  const fotosDelVisor = indiceTocada >= 0 ? fotosVisor : imgFullscreen ? [{uri: imgFullscreen, label: 'Foto'}] : [];
  const inicioVisor = Math.max(0, indiceTocada);

  const whatsContacto = whats || phone;
  const hayRuta = locationPicked && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));

  // «Revisar el siguiente»: la lista manda la cola de «Por revisar» en orden.
  const cola = Array.isArray(route.params?.cola) ? route.params.cola : [];
  const siguiente = useMemo(() => {
    const i = cola.findIndex(c => c.uid === uidTaller);
    const resto = i >= 0 ? [...cola.slice(i + 1), ...cola.slice(0, i)] : cola;
    return resto.find(c => c.uid && c.uid !== uidTaller) || null;
  }, [cola, uidTaller]);
  const yendoRef = useRef(false);
  const irAlSiguiente = () => {
    if (yendoRef.current) return;
    yendoRef.current = true;
    setSuccessModalType(null);
    if (siguiente) navigation.replace('FormTaller', {uid: siguiente.uid, cola: cola.filter(c => c.uid !== uidTaller)});
    else navigation.goBack();
  };
  const creadoMs = siguiente?.createdAt || 0;
  const esperaSiguiente = creadoMs ? textoEspera(diasDesde(new Date(creadoMs))) : '';

  const resumenRedes = [LinkFacebook && 'Facebook', LinkInstagram && 'Instagram', LinkTiktok && 'TikTok'].filter(Boolean).join(' · ') || 'Sin redes';
  const resumenPagos = metodosPago.filter(m => m.checked).map(m => m.label).join(' · ') || 'Sin métodos';
  const diasAbiertos = BUSINESS_DAYS.filter(d => businessHours[d.key]?.enabled).length;
  const resumenHorario = diasAbiertos ? `Abre ${diasAbiertos} ${diasAbiertos === 1 ? 'día' : 'días'} a la semana` : 'Sin horario';
  const resumenDetalles =
    areasDeEspecialidades(dataTaller?.especialidades)
      .map(c => String((c && (c.nombre || c.name)) || (typeof c === 'string' ? c : '')).trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(' · ') || (Caracteristicas ? 'Descripción' : 'Sin descripción');

  const statusColor =
    dataTaller?.status === 'Aprobado' ? '#22C55E'
    : dataTaller?.status === 'Rechazado' ? '#EF4444'
    : YELLOW;
  const statusTextColor =
    dataTaller?.status === 'Aprobado' || dataTaller?.status === 'Rechazado'
      ? '#FFFFFF'
      : DARK_BLUE;

  // Requerimiento 001 punto 2: los documentos en PDF no se pueden pintar con
  // <Image>. Antes se intentaba igual y la pantalla se quedaba sin responder.
  // Ahora se detectan y se abren en el lector del sistema.
  const abrirDocumentoExterno = uri => {
    Linking.openURL(uri).catch(() => {
      Alert.alert('Solvers Informa', 'No se pudo abrir el documento.');
    });
  };

  const docThumb = ({label, url, localUri, onSelect}) => {
    // Preview: prefer newly selected local image, else the stored URL
    const previewUri = localUri || url;
    const hasNew = !!localUri;
    const esDocumentoPdf = esPdf(previewUri);

    if (previewUri) {
      return (
        <View key={label} style={styles.docThumbBtn}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              esDocumentoPdf
                ? abrirDocumentoExterno(previewUri)
                : setImgFullscreen(previewUri)
            }
            style={{flex: 1}}>
            {esDocumentoPdf ? (
              <View style={[styles.docThumbImg, {alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F4F6'}]}>
                <Icono de="fa5" name="file-pdf" size={26} color="#DC2626" />
                <Text style={{fontSize: 10, color: '#6B7280', marginTop: 4}}>PDF</Text>
              </View>
            ) : (
              <Image source={{uri: previewUri}} style={styles.docThumbImg} resizeMode="cover" />
            )}
            {hasNew && (
              <View style={styles.docNewBadge}>
                <Text style={styles.docNewBadgeText}>NUEVO</Text>
              </View>
            )}
            {!isEditing && (
              <View style={styles.docThumbOverlay}>
                <Icono de="fa5" name="expand" size={12} color="#FFFFFF" />
              </View>
            )}
          </TouchableOpacity>
          {isEditing && (
            <TouchableOpacity style={styles.docEditBtn} onPress={onSelect} activeOpacity={0.8}>
              <Icono de="fa5" name="camera" size={12} color="#FFFFFF" />
              <Text style={styles.docEditBtnText}>  Cambiar</Text>
            </TouchableOpacity>
          )}
          <Text style={styles.docThumbLabel} numberOfLines={1}>{label}</Text>
        </View>
      );
    }

    // Empty cell
    if (isEditing) {
      return (
        <TouchableOpacity
          key={label}
          style={styles.docEmptyCell}
          onPress={onSelect}
          activeOpacity={0.8}>
          <View style={styles.docUploadIcon}>
            <Icono de="fa5" name="cloud-upload-alt" size={22} color={DARK_BLUE} />
          </View>
          <Text style={styles.docEmptyCellLabel} numberOfLines={1}>{label}</Text>
          <Text style={styles.docEmptyCellSub}>Toca para subir</Text>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        key={label}
        style={styles.docEmptyCell}
        onPress={() => subirDocumento(onSelect)}
        accessibilityRole="button"
        accessibilityLabel={`Subir ${label}`}
        activeOpacity={0.8}>
        <Icono de="fa5" name="file-alt" size={20} color="#9CA3AF" />
        <Text style={styles.docEmptyCellLabel} numberOfLines={1}>{label}</Text>
        <Text style={styles.docEmptyCellSub}>Sin archivo · Toca para subir</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{flex: 1, backgroundColor: '#F4F5F9'}}>

      {/* ── Cabecera compacta: nombre y estatus a la vista ────────────────── */}
      <View style={[styles.profileHeader, fx.cabecera, {paddingTop: insets.top + 6}]}>
        <View style={fx.cabeceraFila}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={[styles.backBtn, {width: 44, height: 44, borderRadius: 22}]}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            activeOpacity={0.85}>
            <Icono de="fa" name="angle-left" size={22} color={YELLOW} />
          </TouchableOpacity>
          <Image
            source={imagePerfil ? {uri: imagePerfil} : notImageFound}
            style={fx.cabeceraAvatar}
            resizeMode="cover"
          />
          <View style={{flex: 1, minWidth: 0}}>
            <Text style={fx.cabeceraNombre} numberOfLines={2} accessibilityRole="header">
              {NameTaller || 'Negocio'}
            </Text>
            {estadoSelected ? (
              <Text style={fx.cabeceraSub} numberOfLines={1}>
                {estadoSelected}
              </Text>
            ) : null}
          </View>
          {dataTaller?.status ? (
            <View style={[styles.statusBadge, {backgroundColor: statusColor}]}>
              <Text style={[styles.statusBadgeText, {color: statusTextColor}]}>{statusLabel}</Text>
            </View>
          ) : null}
        </View>

        <View style={fx.cabeceraBotones}>
          {conteoServicios ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('ServiciosContainer', {uid_taller: uidTaller, nombre_taller: NameTaller})}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`Servicios: ${textoServicios}. Ver servicios`}
              style={[
                fx.servicios,
                {backgroundColor: conteoServicios.total > 0 ? 'rgba(34,197,94,0.18)' : 'rgba(245,158,11,0.22)'},
              ]}>
              <Icono de="fa5"
                name={conteoServicios.total > 0 ? 'check-circle' : 'exclamation-circle'}
                size={12}
                color={conteoServicios.total > 0 ? '#86EFAC' : '#FCD34D'}
              />
              <Text style={fx.serviciosTexto} numberOfLines={1}>
                {`  ${textoServicios}`}
              </Text>
              <Icono de="fa5" name="chevron-right" size={10} color="rgba(255,255,255,0.7)" style={{marginLeft: 6}} />
            </TouchableOpacity>
          ) : (
            <View style={{flex: 1}} />
          )}
          {isEditing ? (
            <>
              <TouchableOpacity style={fx.botonCabecera} onPress={() => setIsEditing(false)} activeOpacity={0.85}>
                <Text style={fx.botonCabeceraTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[fx.botonCabecera, {backgroundColor: '#22C55E'}]}
                onPress={handleSave}
                disabled={saving}
                activeOpacity={0.85}>
                <Text style={[fx.botonCabeceraTexto, {color: '#FFFFFF'}]}>{saving ? 'Guardando…' : 'Guardar'}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[fx.botonCabecera, {backgroundColor: YELLOW}]}
              onPress={() => setAccionesModalVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Más acciones: editar, cargar o ver servicios"
              activeOpacity={0.85}>
              <Text style={[fx.botonCabeceraTexto, {color: DARK_BLUE}]}>Acciones</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Content ─────────────────────────────────────────────────────── */}
      {profileLoaded && uidTaller ? (
        <ScrollView
          ref={scrollRef}
          style={{flex: 1}}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">

          {!isEditing && porDecidir ? (
            <View style={fx.revision} accessibilityRole="summary">
              <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 10}}>
                <Text style={fx.revisionTitulo}>Revisión</Text>
                <Text style={[fx.revisionConteo, revisionOk === revision.length && {color: ui.ok}]}>
                  {revisionOk} de {revision.length}
                </Text>
              </View>
              <View style={[styles.docGrid, {marginBottom: 6}]}>
                {docThumb({label: 'RIF', url: rifIdFiscalUrl, localUri: rifIdFiscalLocalUri, onSelect: () => openPhotoOptions(setRifIdFiscalBase64, setRifIdFiscalLocalUri)})}
                {caso.conLocal ? (
                  <>
                    {docThumb({label: 'Frente del taller', url: fotoFrenteTallerUrl, localUri: fotoFrenteTallerLocalUri, onSelect: () => openPhotoOptions(setFotoFrenteTallerBase64, setFotoFrenteTallerLocalUri)})}
                    {docThumb({label: 'Interior del taller', url: fotoInternaTallerUrl, localUri: fotoInternaTallerLocalUri, onSelect: () => openPhotoOptions(setFotoInternaTallerBase64, setFotoInternaTallerLocalUri)})}
                  </>
                ) : (
                  docThumb({label: 'Equipo de trabajo', url: dataTaller?.fotoEquipo || '', localUri: '', onSelect: () => {}})
                )}
              </View>
              {caso.natural ? (
                <View style={fx.caso}>
                  <Text style={fx.casoTitulo}>Persona natural</Text>
                  <Text style={fx.casoTexto}>
                    {dataTaller?.nombres || 'Sin nombres'} · {dataTaller?.cedula || 'Sin cédula'}
                  </Text>
                  {dataTaller?.selfieCedula ? (
                    <Pressable
                      onPress={verSelfie}
                      disabled={abriendoSelfie}
                      accessibilityRole="button"
                      style={({pressed}) => [fx.casoBoton, pressed && {opacity: 0.7}]}>
                      <Text style={fx.casoBotonTexto}>{abriendoSelfie ? 'Abriendo…' : 'Ver selfie con la cédula'}</Text>
                    </Pressable>
                  ) : (
                    <Text style={[fx.casoTexto, {color: ui.warn}]}>Aún no subió la selfie con su cédula.</Text>
                  )}
                  <Text style={fx.casoAyuda}>Comprueba que la cara y la cédula coinciden con los nombres y el número.</Text>
                </View>
              ) : null}
              {textoModalidad(dataTaller) ? (
                <Text style={[fx.casoTexto, {marginBottom: 8}]}>{textoModalidad(dataTaller)}</Text>
              ) : null}
              {revision.map(r => (
                <View key={r.key} style={fx.revisionFila} accessibilityLabel={`${r.label}: ${r.ok ? 'listo' : 'falta'}`}>
                  {r.ok ? (
                    <Check size={18} color={ui.ok} strokeWidth={2.6} />
                  ) : (
                    <CircleAlert size={18} color={ui.warn} strokeWidth={2.4} />
                  )}
                  <Text style={[fx.revisionTexto, !r.ok && {color: ui.warn}]}>
                    {r.label}
                    {r.ok ? '' : ' · falta'}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {!isEditing && porDecidir && uidTaller ? (
            <ServiciosPorCompletar
              pendientes={porCompletar}
              titulo="Servicios por completar"
              ayuda="Los eligió al registrarse y aún no tienen precio ni foto. Puedes completárselos tú si quieres; si no, el negocio los verá pendientes en su cuenta."
              style={{marginHorizontal: 0, marginTop: 0, marginBottom: 14}}
              onCompletar={({nombre, categoriaUid}) =>
                navigation.navigate('FormService', {
                  uid: '',
                  uid_taller: uidTaller,
                  nombre_taller: NameTaller,
                  ...(nombre ? {nombreSugerido: nombre} : {}),
                  ...(categoriaUid ? {categoriaUid} : {}),
                })
              }
            />
          ) : null}

          {!isEditing ? (
            <View style={fx.contacto}>
              <Pressable
                onPress={() => llamar(phone)}
                disabled={!puedeLlamar(phone)}
                accessibilityRole="button"
                accessibilityLabel="Llamar al taller"
                accessibilityState={{disabled: !puedeLlamar(phone)}}
                style={({pressed}) => [fx.contactoBtn, pressed && {opacity: 0.7}, !puedeLlamar(phone) && {opacity: 0.4}]}>
                <Phone size={20} color={DARK_BLUE} strokeWidth={2.2} />
                <Text style={fx.contactoTexto}>Llamar</Text>
              </Pressable>
              <Pressable
                onPress={() => abrirWhatsApp(whatsContacto, `Hola, te escribo de Solvers sobre el registro de ${NameTaller || 'tu negocio'}.`)}
                disabled={!puedeWhatsApp(whatsContacto)}
                accessibilityRole="button"
                accessibilityLabel="Escribir por WhatsApp"
                accessibilityState={{disabled: !puedeWhatsApp(whatsContacto)}}
                style={({pressed}) => [fx.contactoBtn, pressed && {opacity: 0.7}, !puedeWhatsApp(whatsContacto) && {opacity: 0.4}]}>
                <MessageCircle size={20} color={ui.whatsapp} strokeWidth={2.2} />
                <Text style={[fx.contactoTexto, {color: ui.whatsapp}]}>WhatsApp</Text>
              </Pressable>
              <Pressable
                onPress={() => abrirRutaExterna({lat: Number(lat), lng: Number(lng)}, NameTaller)}
                disabled={!hayRuta}
                accessibilityRole="button"
                accessibilityLabel="Cómo llegar al taller"
                accessibilityState={{disabled: !hayRuta}}
                style={({pressed}) => [fx.contactoBtn, pressed && {opacity: 0.7}, !hayRuta && {opacity: 0.4}]}>
                <Navigation size={20} color={DARK_BLUE} strokeWidth={2.2} />
                <Text style={fx.contactoTexto}>Cómo llegar</Text>
              </Pressable>
            </View>
          ) : null}

          {isEditing ? (
            <View
              accessibilityLiveRegion="polite"
              style={{flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF7D6', borderRadius: 14, padding: 14, marginBottom: 12}}>
              <Icono de="fa5" name="pen" size={14} color="#8A6D00" />
              <Text style={{flex: 1, color: '#5C4A00', fontSize: 14, lineHeight: 20}}>
                <Text style={{fontWeight: '800'}}>Modo edición. </Text>
                Cambia lo que necesites y toca Guardar arriba.
              </Text>
            </View>
          ) : null}

          {/* ── Información general ─────────────────────────────────────── */}
          <View style={styles.section}>
            <SectionHeader title="Información general" />
            <FieldBlock
              label="Nombre del negocio"
              value={Nombre}
              isEditing={isEditing}>
              <EditInput value={Nombre} onChangeText={setNombre} />
            </FieldBlock>
            {dataTaller?.responsable ? (
              <FieldBlock label="Responsable" value={dataTaller.responsable} isEditing={false}>
                <View />
              </FieldBlock>
            ) : null}
            <FieldBlock
              label="RIF"
              value={`${selectedPrefix}${cedula}`}
              isEditing={isEditing}
              vertical>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                <View style={{width: '32%'}}>
                  <Dropdown
                    disable={!isEditing}
                    style={[styles.dropdownField, {minHeight: 46}]}
                    data={PREFIX_RIF}
                    labelField="label"
                    valueField="value"
                    value={selectedPrefix}
                    onChange={item => setSelectedPrefix(item.value)}
                  />
                </View>
                <View style={[styles.rifInput, !isEditing && styles.rifInputReadonly]}>
                  <TextInput
                    value={cedula}
                    onChangeText={setcedula}
                    keyboardType="numeric"
                    editable={isEditing}
                    placeholder="Número"
                    placeholderTextColor="#9CA3AF"
                    style={styles.rifInputText}
                  />
                </View>
              </View>
            </FieldBlock>
            <FieldBlock
              label="Correo electrónico"
              value={email}
              isEditing={isEditing}>
              <EditInput value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" editable={false} />
            </FieldBlock>
          </View>

          {/* ── Ubicación ───────────────────────────────────────────────── */}
          <View style={styles.section}>
            <SectionHeader title="Ubicación" />
            <FieldBlock
              label="Estado"
              isEditing={isEditing}
              vertical>
              <Dropdown
                disable={!isEditing}
                style={[
                  styles.dropdownField,
                  !isEditing && styles.dropdownFieldReadonly,
                ]}
                placeholderStyle={{color: '#6B7280', fontSize: 14}}
                selectedTextStyle={{color: isEditing ? '#111827' : '#374151', fontSize: 14}}
                data={ESTADOS_VZ}
                labelField="label"
                valueField="value"
                value={estadoSelected}
                onChange={item => setestadoSelected(item.value)}
                search
              />
            </FieldBlock>
            {/* ── Location card ─────────────────────────────────────────── */}
            <View style={{
              flexDirection: 'row', alignItems: 'center',
              backgroundColor: '#FFFFFF', borderRadius: 14,
              padding: 14, marginBottom: 10,
              shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: {width: 0, height: 2},
              elevation: 2,
            }}>
              {/* Icon */}
              <View style={{
                width: 44, height: 44, borderRadius: 22,
                backgroundColor: locationPicked ? '#DCFCE7' : '#F3F4F6',
                alignItems: 'center', justifyContent: 'center', marginRight: 12, flexShrink: 0,
              }}>
                <Icono de="fa5" name="map-marker-alt" size={18} color={locationPicked ? '#16A34A' : '#9CA3AF'} />
              </View>

              {/* Text block */}
              <View style={{flex: 1, minWidth: 0}}>
                <Text numberOfLines={1} style={{fontSize: 14, fontWeight: '700', color: '#1F2937'}}>
                  Ubicación del negocio
                </Text>
                {locationPicked && (
                  <View style={{
                    alignSelf: 'flex-start',
                    backgroundColor: locationManuallyModified ? '#DBEAFE' : '#DCFCE7',
                    borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2, marginTop: 3,
                  }}>
                    <Text style={{
                      fontSize: 10, fontWeight: '700',
                      color: locationManuallyModified ? '#1D4ED8' : '#16A34A',
                    }}>
                      {locationManuallyModified ? 'Modificada' : 'Guardada'}
                    </Text>
                  </View>
                )}
                <Text style={{fontSize: 12, color: '#6B7280', marginTop: 3}}>
                  {locationManuallyModified
                    ? 'Ubicación actualizada correctamente'
                    : locationPicked
                      ? 'Ubicación guardada del perfil'
                      : 'Sin ubicación registrada'}
                </Text>
              </View>

              {/* Action button */}
              <TouchableOpacity
                style={{
                  backgroundColor: isEditing ? DARK_BLUE : '#F3F4F6',
                  borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8,
                  flexShrink: 0, marginLeft: 8,
                }}
                activeOpacity={0.8}
                onPress={() => isEditing ? setLocationPickerVisible(true) : setLocationViewerVisible(true)}>
                <Text style={{
                  fontSize: 12, fontWeight: '700',
                  color: isEditing ? YELLOW : '#374151',
                }}>
                  {isEditing ? (locationPicked ? 'Cambiar' : 'Seleccionar') : 'Ver mapa'}
                </Text>
              </TouchableOpacity>
            </View>
            <FieldBlock
              label="Dirección"
              value={Direccion}
              isEditing={isEditing}
              vertical>
              <EditInput value={Direccion} onChangeText={setDireccion} multiline height={100} />
            </FieldBlock>
          </View>

          {/* ── Contacto ────────────────────────────────────────────────── */}
          <View style={styles.section}>
            <SectionHeader title="Contacto" />
            <FieldBlock
              label="Teléfono"
              value={mostrarTelefono(phone)}
              isEditing={isEditing}>
              <PhoneInput compact value={phone} onChange={setPhone} />
            </FieldBlock>
            {String(whats || '').replace(/\D/g, '').slice(-10) !== String(phone || '').replace(/\D/g, '').slice(-10) && whats ? (
              <FieldBlock
                label="WhatsApp (registro anterior)"
                value={mostrarTelefono(whats)}
                isEditing={isEditing}>
                <PhoneInput compact value={whats} onChange={setwhats} />
              </FieldBlock>
            ) : null}
          </View>

          {/* ── Presence / Redes ────────────────────────────────────────── */}
          <Seccion
            titulo="Redes sociales"
            plegable={plegable}
            abierta={!!abiertas.redes}
            onToggle={() => alternarSeccion('redes')}
            resumen={resumenRedes}>
            <FieldBlock
              label="Facebook"
              value={LinkFacebook}
              isEditing={isEditing}>
              <EditInput value={LinkFacebook} onChangeText={setLinkFacebook} autoCapitalize="none" />
            </FieldBlock>
            <FieldBlock
              label="Instagram"
              value={LinkInstagram}
              isEditing={isEditing}>
              <EditInput value={LinkInstagram} onChangeText={setLinkInstagram} autoCapitalize="none" />
            </FieldBlock>
            <FieldBlock
              label="TikTok"
              value={LinkTiktok}
              isEditing={isEditing}>
              <EditInput value={LinkTiktok} onChangeText={setLinkTiktok} autoCapitalize="none" />
            </FieldBlock>
          </Seccion>

          {/* ── Detalles ────────────────────────────────────────────────── */}
          <Seccion
            titulo="Detalles del negocio"
            plegable={plegable}
            abierta={!!abiertas.detalles}
            onToggle={() => alternarSeccion('detalles')}
            resumen={resumenDetalles}>
            <FieldBlock
              label="Descripción"
              value={Caracteristicas}
              isEditing={isEditing}
              vertical>
              <EditInput value={Caracteristicas} onChangeText={setCaracteristicas} multiline height={120} />
            </FieldBlock>
            {areasDeEspecialidades(dataTaller?.especialidades).length ? (
              <View style={{marginTop: 4}}>
                <Text style={{fontSize: 11, fontWeight: '700', color: '#9CA3AF', letterSpacing: 0.6, marginBottom: 8}}>
                  ESPECIALIDADES
                </Text>
                <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
                  {areasDeEspecialidades(dataTaller?.especialidades)
                    .map(c => String((c && (c.nombre || c.name)) || (typeof c === 'string' ? c : '')).trim())
                    .filter(Boolean)
                    .map((n, i) => (
                      <View key={`${n}-${i}`} style={{backgroundColor: i === 0 ? '#FFD60A' : '#EEF0F8', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6}}>
                        <Text style={{color: '#1F2344', fontWeight: i === 0 ? '800' : '600', fontSize: 13}}>{n}</Text>
                      </View>
                    ))}
                </View>
              </View>
            ) : null}
          </Seccion>

          {/* ── Métodos de pago ─────────────────────────────────────────── */}
          <Seccion
            titulo="Métodos de pago"
            plegable={plegable}
            abierta={!!abiertas.pagos}
            onToggle={() => alternarSeccion('pagos')}
            resumen={resumenPagos}>
            {!isEditing && (
              <Text style={styles.pagoHint}>
                {metodosPago.filter(m => m.checked).map(m => m.label).join(' · ') || '—'}
              </Text>
            )}
            {isEditing && (
              <View style={styles.pagoChipsWrap}>
                {metodosPago.map((method, index) => (
                  <PagoChip
                    key={method.value}
                    method={method}
                    index={index}
                    toggleMetodoPago={toggleMetodoPago}
                    isEditing={isEditing}
                  />
                ))}
              </View>
            )}
          </Seccion>

          {/* ── Horarios ────────────────────────────────────────────────── */}
          <Seccion
            titulo="Horarios de atención"
            plegable={plegable}
            abierta={!!abiertas.horarios}
            onToggle={() => alternarSeccion('horarios')}
            resumen={resumenHorario}>
            {BUSINESS_DAYS.map(day => {
              const dayData = businessHours[day.key] || {};
              return (
                <View
                  key={day.key}
                  style={[
                    styles.horarioDayCard,
                    isEditing && styles.horarioDayCardEditing,
                  ]}>
                  <View style={styles.horarioDayRow}>
                    <Text
                      style={[
                        styles.horarioDayLabel,
                        dayData.enabled && styles.horarioDayLabelActive,
                      ]}>
                      {day.label}
                    </Text>
                    {isEditing ? (
                      <Switch
                        value={!!dayData.enabled}
                        trackColor={{false: '#E5E7EB', true: YELLOW}}
                        thumbColor={dayData.enabled ? DARK_BLUE : '#9CA3AF'}
                        onValueChange={v =>
                          setBusinessHours(prev => ({
                            ...prev,
                            [day.key]: {...prev[day.key], enabled: v},
                          }))
                        }
                      />
                    ) : (
                      <View
                        style={[
                          styles.horarioStatusPill,
                          dayData.enabled && styles.horarioStatusPillActive,
                        ]}>
                        <Text
                          style={[
                            styles.horarioStatusText,
                            dayData.enabled && styles.horarioStatusTextActive,
                          ]}>
                          {dayData.enabled ? 'Abierto' : 'Cerrado'}
                        </Text>
                      </View>
                    )}
                  </View>
                  {dayData.enabled && (
                    <View style={styles.horarioTimeRow}>
                      <View style={[styles.horarioTimeCol, {marginRight: 6}]}>
                        <Text style={styles.horarioTimeLabel}>Apertura</Text>
                        <Dropdown
                          disable={!isEditing}
                          style={[styles.dropdownField, {minHeight: 40}]}
                          data={TIME_OPTIONS}
                          labelField="label"
                          valueField="value"
                          value={dayData.open}
                          onChange={item =>
                            setBusinessHours(prev => ({
                              ...prev,
                              [day.key]: {...prev[day.key], open: item.value},
                            }))
                          }
                        />
                      </View>
                      <View style={[styles.horarioTimeCol, {marginLeft: 6}]}>
                        <Text style={styles.horarioTimeLabel}>Cierre</Text>
                        <Dropdown
                          disable={!isEditing}
                          style={[styles.dropdownField, {minHeight: 40}]}
                          data={TIME_OPTIONS}
                          labelField="label"
                          valueField="value"
                          value={dayData.close}
                          onChange={item =>
                            setBusinessHours(prev => ({
                              ...prev,
                              [day.key]: {...prev[day.key], close: item.value},
                            }))
                          }
                        />
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </Seccion>

          {/* ── Documentos ──────────────────────────────────────────────── */}
          <View style={styles.section}>
            <SectionHeader title={plegable ? 'Otros archivos' : 'Documentos'} />
            {[rifIdFiscalLocalUri, fotoFrenteTallerLocalUri, fotoInternaTallerLocalUri, logotipoNegocioLocalUri, permisoOperacionLocalUri].some(Boolean) ? (
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#E8F7EE', borderRadius: 12, padding: 12, marginBottom: 12}}>
                <Icono de="fa5" name="check-circle" size={14} color="#15803D" />
                <Text style={{flex: 1, color: '#14532D', fontSize: 13, lineHeight: 18}}>
                  Documento listo. Toca <Text style={{fontWeight: '800'}}>Guardar</Text> arriba para subirlo. Con RIF, frente e interior el negocio pasa solo a "En revisión".
                </Text>
              </View>
            ) : null}
            <View style={styles.docGrid}>
              {/* Los del registro actual: RIF, frente, interior y logo. El
                  permiso de operación ya no se pide: solo se muestra si un
                  registro anterior lo tiene. */}
              {plegable ? null : (
                <>
                  {docThumb({label: 'RIF',                    url: rifIdFiscalUrl,       localUri: rifIdFiscalLocalUri,       onSelect: () => openPhotoOptions(setRifIdFiscalBase64,       setRifIdFiscalLocalUri)})}
                  {docThumb({label: 'Frente del taller',      url: fotoFrenteTallerUrl,  localUri: fotoFrenteTallerLocalUri,  onSelect: () => openPhotoOptions(setFotoFrenteTallerBase64,  setFotoFrenteTallerLocalUri)})}
                  {docThumb({label: 'Interior del taller',    url: fotoInternaTallerUrl, localUri: fotoInternaTallerLocalUri, onSelect: () => openPhotoOptions(setFotoInternaTallerBase64, setFotoInternaTallerLocalUri)})}
                </>
              )}
              {docThumb({label: 'Logo',                   url: logotipoNegocioUrl,   localUri: logotipoNegocioLocalUri,   onSelect: () => openPhotoOptions(setLogotipoNegocioBase64,   setLogotipoNegocioLocalUri)})}
              {permisoOperacionUrl || permisoOperacionLocalUri
                ? docThumb({label: 'Permiso de operación', url: permisoOperacionUrl, localUri: permisoOperacionLocalUri, onSelect: () => openPhotoOptions(setPermisoOperacionBase64, setPermisoOperacionLocalUri)})
                : null}
            </View>
          </View>

          <View style={{height: 40}} />
        </ScrollView>
      ) : null}

      {/* ── Aprobar / rechazar a la vista (antes solo en "Acciones") ─────── */}
      {profileLoaded && uidTaller && !isEditing && porDecidir ? (
        <View style={[fx.barra, {paddingBottom: Math.max(insets.bottom, 12)}]}>
          <UIButton
            title="Rechazar"
            variant="secondary"
            icon={XIcon}
            onPress={onAccionRechazar}
            style={{flex: 1}}
          />
          <UIButton
            title="Aprobar"
            variant="success"
            icon={Check}
            onPress={onAccionAprobar}
            style={{flex: 1.4}}
            accessibilityLabel={
              revisionOk < revision.length
                ? `Aprobar. Faltan ${revision.length - revisionOk} puntos por revisar`
                : 'Aprobar'
            }
          />
        </View>
      ) : null}

      {/* ── Visor de fotos: deslizar, pellizcar y doble toque ───────────── */}
      <VisorFotos
        visible={!!imgFullscreen}
        fotos={fotosDelVisor}
        inicio={inicioVisor}
        onClose={() => setImgFullscreen(null)}
      />

      {/* ── Modal: menú acciones ─────────────────────────────────────────── */}
      <Modal
        transparent
        animationType="slide"
        visible={accionesModalVisible}
        onRequestClose={onCerrarMenuAcciones}>
        <TouchableWithoutFeedback onPress={onCerrarMenuAcciones}>
          <View style={styles.menuBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.menuCard}>
                {/* Handle bar */}
                <View style={styles.menuHandle} />

                {/* Header */}
                <View style={styles.menuHeader}>
                  <View style={styles.menuHeaderIcon}>
                    <Icono de="fa5" name="cogs" size={18} color={YELLOW} />
                  </View>
                  <View>
                    <Text style={styles.menuTitle}>Acciones</Text>
                    <Text style={styles.menuSubtitle}>{NameTaller || 'Negocio'}</Text>
                  </View>
                </View>

                {/* Editar negocio: solo mientras espera la decisión (o para
                    salir de la edición). El servidor no deja al certificador
                    cambiar la ficha de un negocio ya aprobado o rechazado. */}
                {porDecidir || isEditing ? (
                  <>
                <TouchableOpacity
                  style={styles.menuOptionBtn}
                  onPress={onAccionEditarUsuario}
                  activeOpacity={0.8}>
                  <View style={[styles.menuOptionIcon, {backgroundColor: DARK_BLUE}]}>
                    <Icono de="fa5" name={isEditing ? 'eye' : 'pen'} size={14} color={YELLOW} />
                  </View>
                  <View style={styles.menuOptionBody}>
                    <Text style={styles.menuOptionTitle}>
                      {isEditing ? 'Modo visualización' : 'Editar negocio'}
                    </Text>
                    <Text style={styles.menuOptionDesc}>
                      {isEditing ? 'Salir del modo edición' : 'Modificar información del negocio'}
                    </Text>
                  </View>
                  <Icono de="fa" name="angle-right" size={16} color={DARK_BLUE} />
                </TouchableOpacity>
                  </>
                ) : null}

                {/* Cargar servicio */}
                <TouchableOpacity
                  style={styles.menuOptionBtn}
                  onPress={() => {
                    setAccionesModalVisible(false);
                    navigation.navigate('FormService', {uid: '', uid_taller: uidTaller, nombre_taller: NameTaller});
                  }}
                  activeOpacity={0.8}>
                  <View style={[styles.menuOptionIcon, {backgroundColor: YELLOW}]}>
                    <Icono de="fa5" name="plus" size={14} color={DARK_BLUE} />
                  </View>
                  <View style={styles.menuOptionBody}>
                    <Text style={styles.menuOptionTitle}>Cargar servicio</Text>
                    <Text style={styles.menuOptionDesc}>
                      Agregar un nuevo servicio a este negocio
                    </Text>
                  </View>
                  <Icono de="fa" name="angle-right" size={16} color={DARK_BLUE} />
                </TouchableOpacity>

                {/* Ver servicios */}
                <TouchableOpacity
                  style={styles.menuOptionBtn}
                  onPress={() => {
                    setAccionesModalVisible(false);
                    navigation.navigate('ServiciosContainer', {uid_taller: uidTaller, nombre_taller: NameTaller});
                  }}
                  activeOpacity={0.8}>
                  <View style={[styles.menuOptionIcon, {backgroundColor: DARK_BLUE}]}>
                    <Icono de="fa5" name="th-large" size={13} color={YELLOW} />
                  </View>
                  <View style={styles.menuOptionBody}>
                    <Text style={styles.menuOptionTitle}>Ver servicios</Text>
                    <Text style={styles.menuOptionDesc}>
                      Ver todos los servicios publicados de este negocio
                    </Text>
                  </View>
                  <Icono de="fa" name="angle-right" size={16} color={DARK_BLUE} />
                </TouchableOpacity>

                {/* Aprobar y rechazar: solo mientras el negocio espera la
                    decisión. Uno ya aprobado o rechazado no se decide de nuevo. */}
                {porDecidir ? (
                  <>
                {/* Aprobar */}
                <TouchableOpacity
                  style={styles.menuOptionBtn}
                  onPress={onAccionAprobar}
                  activeOpacity={0.8}>
                  <View style={[styles.menuOptionIcon, {backgroundColor: '#22C55E'}]}>
                    <Icono de="fa5" name="check" size={14} color="#FFFFFF" />
                  </View>
                  <View style={styles.menuOptionBody}>
                    <Text style={styles.menuOptionTitle}>Aprobar solicitud</Text>
                    <Text style={styles.menuOptionDesc}>
                      Activar este negocio en la plataforma
                    </Text>
                  </View>
                  <Icono de="fa" name="angle-right" size={16} color={DARK_BLUE} />
                </TouchableOpacity>

                {/* Rechazar */}
                <TouchableOpacity
                  style={styles.menuOptionBtn}
                  onPress={onAccionRechazar}
                  activeOpacity={0.8}>
                  <View style={[styles.menuOptionIcon, {backgroundColor: '#EF4444'}]}>
                    <Icono de="fa5" name="times" size={14} color="#FFFFFF" />
                  </View>
                  <View style={styles.menuOptionBody}>
                    <Text style={styles.menuOptionTitle}>Rechazar solicitud</Text>
                    <Text style={styles.menuOptionDesc}>
                      Denegar el acceso a la plataforma
                    </Text>
                  </View>
                  <Icono de="fa" name="angle-right" size={16} color={DARK_BLUE} />
                </TouchableOpacity>
                  </>
                ) : null}

                {/* Close */}
                <TouchableOpacity
                  style={styles.menuCloseBtn}
                  onPress={onCerrarMenuAcciones}
                  activeOpacity={0.8}>
                  <Text style={styles.menuCloseBtnText}>Cerrar</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ── Modal: confirmación ──────────────────────────────────────────── */}
      <Modal
        transparent
        animationType="fade"
        visible={modalVisible}
        onRequestClose={onCancel}>
        <KeyboardAvoidingView
          style={{flex: 1}}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.confirmBackdrop}>
          <TouchableWithoutFeedback>
          <View style={styles.confirmCard}>
            <View
              style={[
                styles.confirmIconWrap,
                {backgroundColor: tipoAccion === 'Aprobar' ? '#E8F5E9' : '#FFEBEE'},
              ]}>
              <Icono de="fa5"
                name={tipoAccion === 'Aprobar' ? 'check-circle' : 'times-circle'}
                size={32}
                color={tipoAccion === 'Aprobar' ? '#2E7D32' : '#C62828'}
              />
            </View>
            <Text style={styles.confirmTitle}>
              {tipoAccion === 'Aprobar' ? '¿Aprobar negocio?' : '¿Rechazar negocio?'}
            </Text>
            <Text style={styles.confirmBody}>
              {tipoAccion === 'Aprobar'
                ? revisionOk < revision.length
                  ? `Ojo: falta ${revision.filter(r => !r.ok).map(r => r.label.toLowerCase()).join(', ')}. Si apruebas igual, el negocio quedará activo y se notificará al propietario.`
                  : 'El negocio será aprobado y se notificará al propietario.'
                : 'El negocio será rechazado y se notificará al propietario.'}
            </Text>

            {tipoAccion === 'Rechazar' && (
              <View style={styles.confirmInputWrap}>
                <View style={styles.confirmInputLabelRow}>
                  <Text style={styles.confirmInputLabel}>Motivo del rechazo</Text>
                  <Text style={styles.confirmInputRequired}> *</Text>
                </View>
                <TextInput
                  style={styles.confirmInput}
                  placeholder="Describe detalladamente el motivo del rechazo..."
                  placeholderTextColor="#9BA6B8"
                  value={motivoRechazo}
                  onChangeText={setMotivoRechazo}
                  multiline
                  textAlignVertical="top"
                  scrollEnabled
                  blurOnSubmit={false}
                />
                <View style={fx.motivos}>
                  {MOTIVOS_RAPIDOS.filter(m => !motivoRechazo.includes(m)).map(m => (
                    <TouchableOpacity
                      key={m}
                      onPress={() =>
                        setMotivoRechazo(prev => (prev.trim() ? `${prev.trim()} ${m}.` : `${m}.`))
                      }
                      style={fx.motivo}
                      accessibilityRole="button"
                      accessibilityLabel={`Agregar motivo: ${m}`}>
                      <Text style={fx.motivoTexto}>+ {m}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {!motivoRechazo.trim() && (
                  <Text style={styles.confirmInputHint}>Escribe el motivo o toca uno de arriba. El dueño lo verá para corregirlo.</Text>
                )}
              </View>
            )}

            <View style={styles.confirmBtns}>
              <TouchableOpacity
                style={styles.confirmBtnCancel}
                onPress={onCancel}
                activeOpacity={0.8}>
                <Text style={styles.confirmBtnCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.confirmBtnConfirm,
                  {backgroundColor: tipoAccion === 'Aprobar' ? '#2E7D32' : '#C62828'},
                  tipoAccion === 'Rechazar' && !motivoRechazo.trim() && styles.confirmBtnDisabled,
                ]}
                onPress={onConfirm}
                disabled={tipoAccion === 'Rechazar' && !motivoRechazo.trim()}
                activeOpacity={0.8}>
                <Text style={styles.confirmBtnConfirmText}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
          </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Modal: negocio APROBADO ──────────────────────────────────────── */}
      <Modal
        transparent
        animationType="fade"
        visible={successModalType === 'aprobado'}
        onRequestClose={() => { setSuccessModalType(null); navigation.goBack(); }}>
        <View style={styles.successBackdrop}>
          <View style={styles.successCard}>
            {/* Icono */}
            <View style={styles.successIconRing}>
              <View style={[styles.successIconInner, {backgroundColor: '#22C55E'}]}>
                <Icono de="fa5" name="check" size={28} color="#FFFFFF" />
              </View>
            </View>

            <Text style={styles.successTitle}>¡Negocio aprobado!</Text>
            <Text style={styles.successSubtitle}>
              <Text style={{fontWeight: '700', color: '#1A1F36'}}>{NameTaller}</Text>
              {' '}ya forma parte de la red de negocios verificados de Solvers.{'\n'}
              El propietario ha sido notificado.
            </Text>

            <View style={styles.successDivider} />

            {siguiente ? (
              <View style={fx.siguiente}>
                <Text style={fx.siguienteEtiqueta}>SIGUIENTE POR REVISAR</Text>
                <Text style={fx.siguienteNombre} numberOfLines={1}>{siguiente.nombre || 'Negocio sin nombre'}</Text>
                {esperaSiguiente ? <Text style={fx.siguienteEspera}>{esperaSiguiente}</Text> : null}
              </View>
            ) : null}
            {siguiente ? (
              <TouchableOpacity style={styles.successBtnPrimary} activeOpacity={0.88} onPress={irAlSiguiente}>
                <Text style={styles.successBtnPrimaryText}>Revisar el siguiente</Text>
              </TouchableOpacity>
            ) : null}

            <Text style={styles.successPromptTitle}>¿Deseas cargar servicios ahora?</Text>
            <Text style={styles.successPromptBody}>
              Puedes agregar los servicios de este negocio en este momento o hacerlo más tarde desde su perfil.
            </Text>

            {/* Cargar servicios (principal solo si no hay otro por revisar) */}
            <TouchableOpacity
              style={siguiente ? styles.successBtnSecondary : styles.successBtnPrimary}
              activeOpacity={0.88}
              onPress={() => {
                setSuccessModalType(null);
                navigation.navigate('FormService', {
                  uid: '',
                  uid_taller: uidTaller,
                  nombre_taller: NameTaller,
                });
              }}>
              <Icono de="fa5" name="plus-circle" size={16} color="#1D1E56" />
              <Text style={siguiente ? styles.successBtnSecondaryText : styles.successBtnPrimaryText}>  Cargar servicios ahora</Text>
            </TouchableOpacity>

            {/* Botón secundario: Continuar */}
            <TouchableOpacity
              style={styles.successBtnSecondary}
              activeOpacity={0.85}
              onPress={() => { setSuccessModalType(null); navigation.goBack(); }}>
              <Text style={styles.successBtnSecondaryText}>Continuar más tarde</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Modal: negocio RECHAZADO ─────────────────────────────────────── */}
      <Modal
        transparent
        animationType="fade"
        visible={successModalType === 'rechazado'}
        onRequestClose={() => { setSuccessModalType(null); navigation.goBack(); }}>
        <View style={styles.successBackdrop}>
          <View style={styles.successCard}>
            {/* Icono */}
            <View style={styles.successIconRing}>
              <View style={[styles.successIconInner, {backgroundColor: '#EF4444'}]}>
                <Icono de="fa5" name="times" size={28} color="#FFFFFF" />
              </View>
            </View>

            <Text style={styles.successTitle}>Solicitud rechazada</Text>
            <Text style={styles.successSubtitle}>
              La solicitud de{' '}
              <Text style={{fontWeight: '700', color: '#1A1F36'}}>{NameTaller}</Text>
              {' '}ha sido rechazada correctamente.{'\n'}
              El propietario ha sido informado con el motivo indicado.
            </Text>

            {siguiente ? (
              <View style={fx.siguiente}>
                <Text style={fx.siguienteEtiqueta}>SIGUIENTE POR REVISAR</Text>
                <Text style={fx.siguienteNombre} numberOfLines={1}>{siguiente.nombre || 'Negocio sin nombre'}</Text>
                {esperaSiguiente ? <Text style={fx.siguienteEspera}>{esperaSiguiente}</Text> : null}
              </View>
            ) : null}
            {siguiente ? (
              <TouchableOpacity style={[styles.successBtnPrimary, {marginTop: 12}]} activeOpacity={0.88} onPress={irAlSiguiente}>
                <Text style={styles.successBtnPrimaryText}>Revisar el siguiente</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[styles.successBtnPrimary, {backgroundColor: '#FEE2E2', borderColor: '#FECACA'}]}
              activeOpacity={0.88}
              onPress={() => { setSuccessModalType(null); navigation.goBack(); }}>
              <Icono de="fa5" name="arrow-left" size={14} color="#C62828" />
              <Text style={[styles.successBtnPrimaryText, {color: '#C62828'}]}>  Volver al listado</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Modal: Visor de ubicación (solo lectura) ─────────────────────── */}
      <Modal
        visible={locationViewerVisible}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setLocationViewerVisible(false)}>
        <View style={{flex: 1, backgroundColor: '#1D1E56'}}>
          {/* Header */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            paddingTop: 52, paddingHorizontal: 20, paddingBottom: 16,
          }}>
            <TouchableOpacity
              onPress={() => setLocationViewerVisible(false)}
              activeOpacity={0.8}
              style={{
                width: 40, height: 40, borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.12)',
                alignItems: 'center', justifyContent: 'center', marginRight: 14,
              }}>
              <Icono de="fa" name="times" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={{flex: 1, fontSize: 16, fontWeight: '700', color: YELLOW}}>
              Ubicación del negocio
            </Text>
          </View>
          {/* WebView viewer */}
          <WebView
            source={{html: buildLocationViewerHTML(lat, lng)}}
            style={{flex: 1}}
            originWhitelist={['*']}
            javaScriptEnabled
          />
        </View>
      </Modal>

      {/* ── Modal: Selector de ubicación (edición) ──────────────────────── */}
      <Modal
        visible={locationPickerVisible}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setLocationPickerVisible(false)}>
        <View style={{flex: 1, backgroundColor: '#1D1E56'}}>
          {/* Header */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            paddingTop: 52, paddingHorizontal: 20, paddingBottom: 16,
          }}>
            <TouchableOpacity
              onPress={() => setLocationPickerVisible(false)}
              activeOpacity={0.8}
              style={{
                width: 40, height: 40, borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.12)',
                alignItems: 'center', justifyContent: 'center', marginRight: 14,
              }}>
              <Icono de="fa" name="times" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={{flex: 1, fontSize: 16, fontWeight: '700', color: YELLOW}}>
              Seleccionar ubicación
            </Text>
          </View>
          {/* WebView picker */}
          <WebView
            ref={locationPickerRef}
            source={{html: buildLocationPickerHTML(lat, lng)}}
            style={{flex: 1}}
            originWhitelist={['*']}
            javaScriptEnabled
            onMessage={handleLocationPickerMessage}
          />
        </View>
      </Modal>

      {/* ── Modal selector de foto ────────────────────────────────────────── */}
      <Modal
        visible={photoModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPhotoModalVisible(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,68,0.55)' }}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setPhotoModalVisible(false)} />
          <View style={{
            backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28,
            paddingHorizontal: 24, paddingTop: 12,
            paddingBottom: Platform.OS === 'ios' ? 40 : 28,
          }}>
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: '#CBD5E1', alignSelf: 'center', marginBottom: 22 }} />
            <Text style={{ fontSize: 17, fontWeight: '800', color: '#1F2344', textAlign: 'center', marginBottom: 6 }}>
              Adjuntar imagen o archivo
            </Text>
            <Text style={{ fontSize: 12, color: '#6B7280', textAlign: 'center', lineHeight: 18, marginBottom: 28 }}>
              Seleccione una opción para capturar{'\n'}la imagen y comprobar el documento
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
              {[
                { label: 'Documento', icon: 'document-attach-outline', onPress: handlePickDocument },
                { label: 'Galería',   icon: 'images-outline',          onPress: handlePickGallery },
                { label: 'Cámara',    icon: 'camera-outline',          onPress: handlePickCamera },
              ].map(({ label, icon, onPress }) => (
                <TouchableOpacity key={label} onPress={onPress} activeOpacity={0.75}
                  style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 20,
                    borderRadius: 18, backgroundColor: '#F0F1FA', borderWidth: 1.5, borderColor: '#2D3261' }}>
                  <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: '#2D3261',
                    alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
                    <Icono de="ion" name={icon} size={26} color="#FFD60A" />
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#1F2344', textAlign: 'center' }}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity onPress={() => setPhotoModalVisible(false)}
              style={{ paddingVertical: 14, borderRadius: 16, backgroundColor: '#F0F1FA', alignItems: 'center' }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#1F2344' }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default FormTaller;

const STATUS_LABEL = {
  'En espera por aprobación': 'En revisión',
  'En espera de documentos': 'Esperando documentos',
  Aprobado: 'Aprobado',
  Rechazado: 'Rechazado',
  Pendiente: 'Pendiente',
};

// Motivos frecuentes para no escribirlos cada vez; se pueden combinar y editar.
const MOTIVOS_RAPIDOS = [
  'La foto del RIF no se lee',
  'El RIF no coincide con el negocio',
  'Faltan fotos del frente o del interior',
  'La ubicación no corresponde',
  'Faltan datos de contacto',
];

const fx = StyleSheet.create({
  cabecera: {paddingBottom: 14, paddingHorizontal: 0, alignItems: 'stretch', borderBottomLeftRadius: 24, borderBottomRightRadius: 24},
  cabeceraFila: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16},
  cabeceraAvatar: {width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)'},
  cabeceraNombre: {fontSize: 17, fontWeight: '800', color: '#FFFFFF'},
  cabeceraSub: {fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2},
  cabeceraBotones: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, marginTop: 12},
  servicios: {flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 40, paddingHorizontal: 12, borderRadius: 999},
  serviciosTexto: {flexShrink: 1, color: '#FFFFFF', fontWeight: '700', fontSize: 13},
  botonCabecera: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonCabeceraTexto: {fontSize: 14, fontWeight: '800', color: '#FFFFFF'},
  contacto: {flexDirection: 'row', gap: 8, marginBottom: 12},
  contactoBtn: {
    flex: 1,
    minHeight: 56,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E5EE',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  contactoTexto: {fontSize: 13, fontWeight: '700', color: '#1F2344'},
  plegable: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44},
  plegableResumen: {fontSize: 13, color: '#5B6078', marginTop: 4},
  siguiente: {
    alignSelf: 'stretch',
    backgroundColor: '#F5F6FA',
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
    gap: 2,
  },
  siguienteEtiqueta: {fontSize: 11, fontWeight: '700', letterSpacing: 0.6, color: '#5B6078'},
  siguienteNombre: {fontSize: 15, fontWeight: '800', color: '#1F2344'},
  siguienteEspera: {fontSize: 13, fontWeight: '700', color: '#955800'},
  revision: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E3E5EE',
  },
  revisionTitulo: {flex: 1, fontSize: 16, fontWeight: '700', color: '#1F2344'},
  caso: {borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 12, marginBottom: 10, backgroundColor: '#FFFFFF'},
  casoTitulo: {fontSize: 14, fontWeight: '700', color: '#1F2344', marginBottom: 4},
  casoTexto: {fontSize: 14, color: '#374151'},
  casoAyuda: {fontSize: 12.5, color: '#6B7280', marginTop: 6},
  casoBoton: {marginTop: 8, minHeight: 44, borderRadius: 999, backgroundColor: '#1F2344', alignItems: 'center', justifyContent: 'center'},
  casoBotonTexto: {color: '#FFD60A', fontWeight: '800', fontSize: 15},
  revisionConteo: {fontSize: 14, fontWeight: '700', color: '#955800'},
  revisionFila: {flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 30},
  revisionTexto: {fontSize: 14, color: '#1F2344'},
  barra: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E3E5EE',
  },
  motivos: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10},
  motivo: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#F4F5F9',
    borderWidth: 1,
    borderColor: '#E3E5EE',
  },
  motivoTexto: {fontSize: 13, color: '#1F2344', fontWeight: '600'},
});
