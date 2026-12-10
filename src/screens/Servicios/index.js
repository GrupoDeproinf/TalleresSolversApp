import { ActivityIndicator, ScrollView, Text, TextInput, View, useFocusEffect, Image, Modal, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard } from 'react-native';
import React, { useEffect, useRef, useState, useMemo } from 'react';
import FullHeader from '../../commonComponents/fullHeader';
import { external } from '../../style/external.css';
import { commonStyles } from '../../style/commonStyle.css';
import ServicesContainer from '../../components/homeScreen/ServicesContainer';
import { newArrivalData } from '../../data/homeScreen/newArrivalData';
import styles from './style.css';
import { useValues } from '../../../App';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import api from '../../../axiosInstance';
import DatePicker from 'react-native-date-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { windowHeight, windowWidth } from '../../themes/appConstant';
import EstadoComercioCard, { estadoComercio } from '../../components/registro/EstadoComercioCard';
import ServiciosPorCompletar from '../../components/registro/ServiciosPorCompletar';
import { serviciosPorCompletar } from '../../utils/serviciosPorCompletar';
import {Icono} from '../../ui/Icono';

const ServiciosContainer = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { bgFullStyle, textColorStyle, t } = useValues();
  const route = useRoute();

  const [dataServicios, setdataServicios] = useState([]);

  // variables para los mensajes de la vista
  const [showPlanes, setshowPlanes] = useState(false);
  const [showPorAprobar, setshowPorAprobar] = useState(false);
  const [showServices, setshowServices] = useState(false);
  const [showModalAprobacion, setShowModalAprobacion] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [dateConfirmed, setDateConfirmed] = useState(false);
  const [userData, setuserData] = useState(null);
  const [showModalCitaAgendada, setShowModalCitaAgendada] = useState(false);
  const [scheduledVisitDate, setScheduledVisitDate] = useState('');

  const [cantServices, setcantServices] = useState(0);
  const [planVencido, setPlanVencido] = useState({gratis: true, nombre: '', pagoEnRevision: false});
  // Si no se pudo cargar el perfil, se muestra un aviso con "Reintentar".
  const [cargaFallo, setCargaFallo] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [filterCategoria, setFilterCategoria] = useState('Todos');
  const [showRegistroModal, setShowRegistroModal] = useState(false);
  const registroRedirectedRef = useRef(false);
  const [bannerVisible, setBannerVisible] = useState(false);

  const categorias = useMemo(() => {
    const cats = ['Todos'];
    dataServicios.forEach(s => {
      const c = String(s.categoria || '').trim();
      if (c && !cats.includes(c)) cats.push(c);
    });
    return cats;
  }, [dataServicios]);

  // Buscador: aparece cuando hay más de 8 servicios.
  const [busqueda, setBusqueda] = useState('');
  const normal = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const filteredServicios = useMemo(() => {
    const q = normal(busqueda);
    return dataServicios.filter(s =>
      (filterCategoria === 'Todos' || String(s.categoria || '').trim() === filterCategoria) &&
      (!q || normal(s.nombre_servicio).includes(q) || normal(s.categoria).includes(q)));
  }, [dataServicios, filterCategoria, busqueda]);

  // Lo que eligió en el registro y aún no ha creado (ver serviciosPorCompletar).
  const pendientes = useMemo(
    () => serviciosPorCompletar(userData?.especialidades, dataServicios),
    [userData, dataServicios],
  );
  const completarServicio = ({nombre, categoriaUid}) => createorEditService(categoriaUid, nombre);

  const totalServicios = dataServicios.length;
  const publicados = dataServicios.filter(s => s.estatus).length;
  const noPublicados = dataServicios.filter(s => !s.estatus).length;


  const navigationScreen = useNavigation();
  const vieneDeDocumentosRef = useRef(false);

  // uid_taller / nombre_taller recibidos desde FormTaller (agente viendo servicios de otro taller)
  const uidTallerParam    = route.params?.uid_taller;
  const nombreTallerParam = route.params?.nombre_taller;

  // Cargar datos en el montaje inicial
  useEffect(() => {
    if (uidTallerParam) {
      // Modo agente: mostrar directamente los servicios del taller indicado
      setshowServices(true);
      getServices(uidTallerParam);
    } else {
      getData();
    }
  }, []);

  // Recargar datos cuando la pantalla recibe focus (al navegar de regreso)
  useEffect(() => {
    const unsubscribe = navigationScreen.addListener('focus', () => {
      if (uidTallerParam) {
        getServices(uidTallerParam);
      } else {
        getData();
      }
    });

    return unsubscribe;
  }, [navigationScreen]);

  // Flujo de registro: cierra modales y va directo a crear servicio
  useEffect(() => {
    if (route.params?.fromRegistro === true && !registroRedirectedRef.current) {
      registroRedirectedRef.current = true;
      setShowModalAprobacion(false);
      setShowModalCitaAgendada(false);
      setShowRegistroModal(false);
      setModalVisible(false);
      navigationScreen.navigate('FormService', { uid: '', fromRegistro: true });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = () => {
    // Aquí va tu lógica para cargar datos
    console.log('Cargando datos...');
  };

  const onCancel = () => {
    setModalVisible(false);
  };



  const getData = async () => {
    setCargaFallo(false);
    try {
      const jsonValue = await AsyncStorage.getItem('@userInfo');
      const user = jsonValue != null ? JSON.parse(jsonValue) : null;

      try {
        // Hacer la solicitud POST utilizando Axios
        const response = await api.post('/usuarios/getUserByUid', {
          uid: user.uid,
        });

        // Verificar la respuesta del servidor

        const result = response.data;
        setuserData(result.userData);


        if (result.message === 'Usuario encontrado') {
          // La pantalla siempre muestra algo. Antes solo cubría algunas
          // combinaciones de estado y con otras (p. ej. "En espera de
          // documentos", plan "Pendiente" o "Rechazado") quedaba en blanco.
          //   · Plan vencido o sin plan → elegir un plan.
          //   · Cualquier otro caso → sus servicios (puede ir adelantando).
          const u = result?.userData || {};
          const sub = u.subscripcion_actual || null;
          const subStatus = String(sub?.status || '');
          const negocioAprobado = u.status === 'Aprobado';
          const enRevision = u.status === 'En espera por aprobación';

          setcantServices(sub?.cantidad_servicios ?? 0);
          // U10: el aviso de plan vencido nombra el plan (no siempre fue la prueba gratis).
          setPlanVencido({
            gratis: !sub || Math.abs(Number(sub?.monto) || 0) < 0.01 || /gratis/i.test(String(sub?.nombre ?? '')),
            nombre: String(sub?.nombre ?? '').trim(),
            pagoEnRevision: !!(u.pago_pendiente && u.pago_pendiente.uid) || subStatus === 'Por Aprobar',
          });

          // Viene de subir sus documentos: ya le dijimos que entró a revisión,
          // así que no se tapa la lista de servicios por completar con el aviso.
          // (La pantalla carga dos veces al abrir: el ref recuerda la marca.)
          if ((await AsyncStorage.getItem('@irAServiciosPorCompletar').catch(() => null)) === '1') {
            vieneDeDocumentosRef.current = true;
            await AsyncStorage.removeItem('@irAServiciosPorCompletar').catch(() => {});
          }
          const vieneDeDocumentos = vieneDeDocumentosRef.current;

          if (negocioAprobado && (!sub || subStatus === 'Vencido')) {
            setshowPlanes(true);
            setshowPorAprobar(false);
            setshowServices(false);
          } else {
            if (enRevision && !registroRedirectedRef.current && !vieneDeDocumentos) {
              if (u.scheduled_visit == undefined) {
                setShowModalAprobacion(true);
                setTimeout(() => setBannerVisible(true), 600);
              } else {
                setShowModalCitaAgendada(true);
              }
            }
            if (enRevision && u.scheduled_visit != undefined) {
              setScheduledVisitDate(u.scheduled_visit);
            }
            setshowPlanes(false);
            setshowPorAprobar(false);
            setshowServices(true);
            getServices(user.uid);
          }
        } else {
          console.log('Usuario no encontrado');
          setdataServicios([])
          setCargaFallo(true)
        }
      } catch (error) {
        setCargaFallo(true)
        if (error.response) {
          console.error('Error en la solicitud:', error.response.statusText);
          setdataServicios([])
        } else {
          console.error('Error en la solicitud:', error.message);
          setdataServicios([])
        }
      }
    } catch (e) {
      setdataServicios([])
      setCargaFallo(true)
      console.log(e)
    }
  };

  /** Misma navegación que el CTA de Mis planes → catálogo con flujo de regreso coherente. */
  const gotoPlans = () => {
    navigationScreen.navigate('PlanesRegistro', {fromPlanesTaller: true});
  };

  const handleAgendarCita = () => {
    setShowDatePicker(true);
  };

  const confirmDate = async () => {
    // Aquí puedes enviar la fecha seleccionada a la API
    const day = String(selectedDate.getDate()).padStart(2, '0');
    const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const year = selectedDate.getFullYear();
    const fechaCita = `${day}-${month}-${year}`;

    console.log('Fecha seleccionada:', fechaCita);
    console.log("user", userData.uid)
    console.log("===========================================")

    try {
      // Hacer la solicitud POST utilizando Axios
      const response = await api.post('/usuarios/updateScheduleDate', {
        uid: userData.uid,
        scheduled_visit: fechaCita,
      });

      // Verificar la respuesta del servidor
      const result = response.data;

      // console.log("result", result)

      if (result.message === "Fecha de programación actualizada con éxito") {
        setShowModalAprobacion(false);
        setshowPlanes(false);
        setshowPorAprobar(false);
        setshowServices(false);
        setDateConfirmed(true);
        setShowDatePicker(false);
        setShowModalAprobacion(false);
        getData();
      }


    } catch (error) {
      if (error.response) {
        console.error('Error en la solicitud:', error.response.statusText);
        setdataServicios([])
      } else {
        console.error('Error en la solicitud:', error.message);
        setdataServicios([])
      }
    }





    // TODO: Llamar a la API para guardar la cita
  };

  const formatSelectedDate = () => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return selectedDate.toLocaleDateString('es-ES', options);
  };

  /** Misma lógica que productDetailOne / getCommentsByService */
  const calculateAverageScore = comments => {
    if (!Array.isArray(comments) || comments.length === 0) {
      return 0;
    }
    const totalScore = comments.reduce(
      (sum, comment) => sum + (comment?.puntuacion || 0),
      0,
    );
    const averageScore = totalScore / comments.length;
    return Math.min(Math.max(Math.ceil(averageScore), 0), 5);
  };

  /** Por cada servicio consulta comentarios y sustituye `puntuacion` por el promedio calculado */
  const enrichServicesWithCommentRatings = async services => {

    console.log("services", services)
    if (!Array.isArray(services) || services.length === 0) {
      return services;
    }
    return Promise.all(
      services.map(async svc => {
        const uidService = svc?.uid_servicio || svc?.id;

        console.log("uidService", uidService)
        if (!uidService) {
          return svc;
        }
        try {
          const res = await api.post('/home/getCommentsByService', {
            uid_service: uidService,
          });
          console.log("res12312", res)
          if (res.status === 200) {
            const comments = Array.isArray(res.data) ? res.data : [];
            console.log("comments", comments)
            const avg = calculateAverageScore(comments);
            console.log("avg", avg)
            return {...svc, puntuacion: avg};
          } else {
            return {...svc, puntuacion: 0};
          }
        } catch (err) {
          console.log("err12312", err)
          console.error('Error en comentarios del servicio:', err);
        }
        return svc;
      }),
    );
  };

  const getServices = async (uid) => {
    try {
      // Hacer la solicitud GET utilizando Axios
      const response = await api.post('/usuarios/getServicesByTalleruid', {
        uid_taller: uid,
      });

      console.log("Esto es el response", response.status)

      // Verificar la respuesta del servidor
      if (response.status === 200) {
        const result = response.data;
        console.log("usuarios de resultados", result.services); // Aquí puedes manejar la respuesta

        const services = Array.isArray(result.services) ? result.services : [];
        const withRatings = await enrichServicesWithCommentRatings(services);
        
        setdataServicios(withRatings);
      } else {
        setdataServicios([]);
      }
    } catch (error) {
      setdataServicios([]);
      if (error.response) {
        console.error('Error en la solicitud:', error.response.data.message || error.response.statusText);
      } else {
        console.error('Error en la solicitud:', error.message);
      }
    }
  }



  // Modal post-registro: primer servicio guardado
  const renderModalRegistro = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={showRegistroModal}
      onRequestClose={() => setShowRegistroModal(false)}>
      <View style={modalStyles.centeredView}>
        <View style={[modalStyles.modalView, { paddingHorizontal: 24, paddingVertical: 28 }]}>
          <Text style={{ fontSize: 40, textAlign: 'center', marginBottom: 8 }}>🏁</Text>

          <Text style={[modalStyles.titleText, { textAlign: 'center', marginBottom: 10 }]}>
            ¡Servicio guardado!
          </Text>

          <Text style={[modalStyles.descriptionText, { textAlign: 'center', marginBottom: 8 }]}>
            Tu negocio ya está en lista de espera para aprobación.
          </Text>

          <View style={[modalStyles.warningBox, { marginBottom: 14 }]}>
            <Text style={{ fontSize: 20, marginRight: 8 }}>📞</Text>
            <Text style={[modalStyles.warningText, { flex: 1 }]}>
              Pronto te contactaremos para activar tu cuenta.
            </Text>
          </View>

          <View style={[modalStyles.warningBox, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE', marginBottom: 20 }]}>
            <Text style={{ fontSize: 20, marginRight: 8 }}>➕</Text>
            <Text style={[modalStyles.warningText, { flex: 1, color: '#3730A3' }]}>
              ¡Adelanta trabajo! Usa el botón <Text style={{ fontWeight: 'bold' }}>+</Text> para seguir agregando servicios a tu catálogo.
            </Text>
          </View>

          <TouchableOpacity
            style={[modalStyles.button, { backgroundColor: '#1D1E56' }]}
            activeOpacity={0.9}
            onPress={() => {
              setShowRegistroModal(false);
              navigationScreen.navigate('FormService', { uid: '' });
            }}>
            <Text style={[modalStyles.buttonText, { color: '#FFD60A' }]}>¡Entendido!</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // Modal para cita agendada
  const renderModalCitaAgendada = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={showModalCitaAgendada}
      onRequestClose={() => setShowModalCitaAgendada(false)}
    >
      <View style={modalStyles.centeredView}>
        <View style={modalStyles.modalView}>
          <View style={modalStyles.iconContainerSuccess}>
            <Icono de="fa" name="calendar-check-o" size={80} color="#28a745" />
          </View>

          <Text style={modalStyles.titleTextSuccess}>
            ¡Tu cita está agendada!
          </Text>

          <View style={modalStyles.dateInfoBox}>
            <Icono de="fa" name="calendar" size={24} color="#2D3261" style={{ marginRight: 10 }} />
            <View>
              <Text style={modalStyles.dateInfoLabel}>Fecha de visita programada:</Text>
              <Text style={modalStyles.dateInfoValue}>{scheduledVisitDate}</Text>
            </View>
          </View>

          <Text style={modalStyles.descriptionText}>
            Nuestro agente certificador puede visitar tu taller en la fecha indicada o ponerse en contacto contigo para verificar la información y aprobar tus servicios.
          </Text>

          <View style={modalStyles.infoBoxPending}>
            <Icono de="fa" name="clock-o" size={24} color="#FF6B00" style={{ marginRight: 12 }} />
            <Text style={modalStyles.infoBoxText}>
              <Text style={{ fontWeight: 'bold' }}>Importante: </Text>
              Puedes crear servicios, pero no serán visibles para los clientes hasta que completes el proceso de certificación.
            </Text>
          </View>

          <View style={modalStyles.stepsContainer}>
            <Text style={modalStyles.stepsTitle}>Próximos pasos:</Text>
            <View style={modalStyles.stepItem}>
              <View style={modalStyles.stepNumber}>
                <Text style={modalStyles.stepNumberText}>1</Text>
              </View>
              <Text style={modalStyles.stepText}>Crea Servicios</Text>
            </View>
            <View style={modalStyles.stepItem}>
              <View style={modalStyles.stepNumber}>
                <Text style={modalStyles.stepNumberText}>2</Text>
              </View>
              <Text style={modalStyles.stepText}>Espera a que el certificador te contacte o visite tu taller</Text>
            </View>
            <View style={modalStyles.stepItem}>
              <View style={modalStyles.stepNumber}>
                <Text style={modalStyles.stepNumberText}>3</Text>
              </View>
              <Text style={modalStyles.stepText}>Recibe la aprobación y activa tus servicios</Text>
            </View>
          </View>

          <TouchableOpacity
            style={modalStyles.buttonSuccess}
            onPress={() => setShowModalCitaAgendada(false)}
          >
            <Icono de="fa" name="check" size={20} color="#fff" style={modalStyles.buttonIcon} />
            <Text style={modalStyles.buttonText}>Entendido</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // Registro nuevo: si falta un documento o fue rechazado, antes esta vista
  // quedaba en blanco. Ahora explica qué pasa y qué hacer.
  const estadoRegistro = !uidTallerParam ? estadoComercio(userData) : null;
  // "Subir documentos" abre la pantalla de documentos; "Corregir mis datos"
  // (negocio rechazado) sigue abriendo el editor completo.
  const irASubirDocumentos = () => navigationScreen.navigate('DocumentosTaller');
  const irACorregirDatos = () => navigationScreen.navigate('TallerEditProfileScreen');
  if (
    estadoRegistro &&
    (estadoRegistro.tipo === 'rechazado' ||
      (estadoRegistro.tipo === 'faltan' && !showServices && !showPlanes && !showPorAprobar))
  ) {
    return (
      <View style={[commonStyles.commonContainer, { backgroundColor: bgFullStyle, flex: 1 }]}>
        <View style={[modalStyles.servicesHeaderWrapper, { paddingTop: insets.top + windowHeight(3.8) }]}>
          <View style={modalStyles.servicesHeaderCircle1} />
          <View style={modalStyles.servicesHeaderCircle2} />
          <View style={modalStyles.servicesHeaderRow}>
            <View style={modalStyles.servicesHeaderCenter}>
              <Text style={modalStyles.servicesHeaderTitle}>Tu negocio</Text>
              <Text style={modalStyles.servicesHeaderSubtitle}>Estado de tu registro en Solvers.</Text>
            </View>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          <EstadoComercioCard
            user={userData}
            onSubirDocumentos={irASubirDocumentos}
            onCorregir={irACorregirDatos}
          />
        </ScrollView>
      </View>
    );
  }

  if (showPlanes) {
    return (
      <View
        style={[
          commonStyles.commonContainer,
          {backgroundColor: bgFullStyle, flex: 1},
        ]}>
        {renderModalRegistro()}

        {renderModalCitaAgendada()}
        <View
          style={[
            modalStyles.servicesHeaderWrapper,
            {paddingTop: insets.top + windowHeight(3.8)},
          ]}>
          <View style={modalStyles.servicesHeaderCircle1} />
          <View style={modalStyles.servicesHeaderCircle2} />
          <View style={modalStyles.servicesHeaderRow}>
            <View style={modalStyles.servicesHeaderCenter}>
              <Text style={modalStyles.servicesHeaderTitle}>Tu plan</Text>
              <Text style={modalStyles.servicesHeaderSubtitle}>
                Sin plan activo tus servicios quedan desactivados. Elige un plan
                para volver a ofrecerlos a tus clientes.
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={{flex: 1}}
          contentContainerStyle={modalStyles.planInactiveScrollContent}
          showsVerticalScrollIndicator={false}>
          <View style={modalStyles.planInactiveCardOuter}>
            <View style={modalStyles.planInactiveCard}>
              <View style={modalStyles.planInactiveLogoWrap}>
                <Image
                  source={require('../../assets/solverslogo2.png')}
                  style={modalStyles.planInactiveLogoImg}
                  resizeMode="contain"
                />
              </View>
              <View style={modalStyles.planInactiveFriendlyTag}>
                <Text style={modalStyles.planInactiveFriendlyTagText}>
                  Tus servicios siguen guardados
                </Text>
              </View>
              <Text
                style={[modalStyles.planInactiveTitle, {color: textColorStyle}]}>
                Reactivar es rápido y sencillo
              </Text>
              <Text style={modalStyles.planInactiveSubtitle}>
                {planVencido.pagoEnRevision
                  ? 'Recibimos tu pago y lo estamos verificando. Cuando lo aprobemos, tus servicios vuelven a estar visibles.'
                  : planVencido.gratis
                    ? 'La prueba gratuita terminó, pero tu trabajo en la app no se pierde: solo está en pausa.'
                    : `Tu ${planVencido.nombre || 'plan'} venció, pero tu trabajo en la app no se pierde: solo está en pausa.`}
              </Text>
              <Text style={modalStyles.planInactiveBody}>
                Cuando elijas un plan, tus servicios vuelven a activarse y podrás
                seguir recibiendo solicitudes de clientes como siempre.
              </Text>
            </View>
          </View>
        </ScrollView>

        <View
          style={[
            modalStyles.planInactiveFooter,
            {paddingBottom: Math.max(insets.bottom, 10), backgroundColor: bgFullStyle},
          ]}>
          {/* Con un pago en revisión no se ofrece pagar otra vez (U10). */}
          {planVencido.pagoEnRevision ? null : (
            <TouchableOpacity
              style={modalStyles.planInactiveFooterBtn}
              onPress={gotoPlans}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel="Renovar plan"
              accessibilityHint="Abre el catálogo de planes para reactivar tus servicios.">
              <Text style={modalStyles.planInactiveFooterBtnTitle}>Renovar plan</Text>
              <Text style={modalStyles.planInactiveFooterBtnHint}>
                Ver catálogo de planes y reactivar tus servicios.
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }


  if (showPorAprobar) {
    return (
      <View
        style={[commonStyles.commonContainer, { backgroundColor: bgFullStyle }]}>

        {renderModalCitaAgendada()}
        <View style={[styles.container2]}>
          <View
            style={[
              external.ai_center,
              external.js_center,
              external.as_center,
            ]}>
            <Text
              style={[
                commonStyles.titleText19,
                external.ti_center,
                { color: textColorStyle },
              ]}>
              Proceso de validación
            </Text>
          </View>
        </View>

        <View style={styles.flexView}>
          <View
            style={{ justifyContent: 'center', alignItems: 'center', flex: 1 }}>
            <Image
              source={require('../../assets/solverslogo.png')} // Asegúrate de que la ruta sea correcta
              style={{ width: 100, height: 100, marginBottom: 20 }} // Aumentar el tamaño de la imagen y agregar marginBottom
              resizeMode="contain" // Esto asegura que la imagen mantenga sus proporciones
            />

            <Text
              style={[
                styles.bagIsEmptyText,
                { color: textColorStyle, textAlign: 'center' },
              ]}>
              ¡Gracias por tu paciencia! Estamos procesando la validación de tu reporte de pago.
            </Text>

            <Text style={[styles.bagisEmptySomething, { textAlign: 'center' }]}>
              En breve podrás comenzar a publicar y ofrecer tus servicios. Te notificaremos cuando todo esté listo.
            </Text>
          </View>
        </View>
      </View>
    );
  }


  // categoriaUid (opcional): abre el formulario con esa categoría ya elegida.
  const createorEditService = (categoriaUid, nombreSugerido) => {
    if (Number(cantServices) == 0 || Number(cantServices) < 0){
      setModalVisible(true)
    } else {
      navigationScreen.navigate('FormService', {
        uid: '',
        ...(typeof categoriaUid === 'string' && categoriaUid ? {categoriaUid} : {}),
        ...(typeof nombreSugerido === 'string' && nombreSugerido ? {nombreSugerido} : {}),
        ...(uidTallerParam ? {uid_taller: uidTallerParam, nombre_taller: nombreTallerParam} : {}),
      });
      setModalVisible(false)
    }
  }


  if (showServices) {
    return (
      <View
        style={[commonStyles.commonContainer, { backgroundColor: bgFullStyle, flex: 1 }]}>
        {renderModalRegistro()}

        {renderModalCitaAgendada()}
        {/* ── Header: oculto si es vista propia sin servicios ── */}
        {<View style={[modalStyles.servicesHeaderWrapper, { paddingTop: insets.top + windowHeight(3.8) }]}>
          <View style={modalStyles.servicesHeaderCircle1} />
          <View style={modalStyles.servicesHeaderCircle2} />
          {uidTallerParam ? (
            <TouchableOpacity
              onPress={() => navigationScreen.goBack()}
              style={modalStyles.servicesHeaderBackBtn}
              activeOpacity={0.85}>
              <Icono de="fa" name="angle-left" size={22} color="#FFD60A" />
            </TouchableOpacity>
          ) : null}
          <View style={modalStyles.servicesHeaderRow}>
            <View style={modalStyles.servicesHeaderCenter}>
              <Text style={modalStyles.servicesHeaderTitle}>Servicios</Text>
              <Text style={modalStyles.servicesHeaderSubtitle}>
                Gestiona y publica tus servicios para conectar con más clientes.
              </Text>
            </View>
          </View>
        </View>}

        {/* ── Estado del registro: en revisión / falta un documento / aprobado ── */}
        {!uidTallerParam && (
          <EstadoComercioCard
            user={userData}
            onSubirDocumentos={irASubirDocumentos}
            onCorregir={irACorregirDatos}
          />
        )}

        {dataServicios.length > 0 || !uidTallerParam ? (
          <>
            {/* ── Stats card ───────────────────────────────────────────────── */}
            <View style={modalStyles.statsCard}>
              <View style={modalStyles.statsMetricRow}>
                <View style={modalStyles.statsMetricCard}>
                  <Text style={modalStyles.statsMetricValue}>{totalServicios}</Text>
                  <Text style={modalStyles.statsMetricLabel}>Total</Text>
                </View>
                <View style={[modalStyles.statsMetricCard, modalStyles.statsMetricCardYellow]}>
                  <Text style={[modalStyles.statsMetricValue, modalStyles.statsMetricValueGreen]}>
                    {publicados}
                  </Text>
                  <Text style={[modalStyles.statsMetricLabel, modalStyles.statsMetricLabelDark]}>
                    Publicados
                  </Text>
                </View>
                <View style={[modalStyles.statsMetricCard, modalStyles.statsMetricCardRed]}>
                  <Text style={[modalStyles.statsMetricValue, modalStyles.statsMetricValueRed]}>
                    {noPublicados}
                  </Text>
                  <Text style={modalStyles.statsMetricLabel}>No publicados</Text>
                </View>
              </View>
            </View>

            {dataServicios.length > 8 ? (
              <View style={modalStyles.buscador}>
                <Icono de="fa" name="search" size={16} color="#64748B" />
                <TextInput
                  style={modalStyles.buscadorInput}
                  value={busqueda}
                  onChangeText={setBusqueda}
                  placeholder="Buscar en tus servicios"
                  placeholderTextColor="#94A3B8"
                  autoCorrect={false}
                  accessibilityLabel="Buscar en tus servicios"
                />
                {busqueda ? (
                  <TouchableOpacity onPress={() => setBusqueda('')} hitSlop={10} accessibilityLabel="Borrar búsqueda">
                    <Icono de="fa" name="times-circle" size={18} color="#94A3B8" />
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}

            {/* ── Filtros por categoría (solo si hay más de una) ─────────────── */}
            {categorias.length > 2 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={modalStyles.filterRow}
              contentContainerStyle={modalStyles.filterRowContent}>
              {categorias.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[modalStyles.filterChip, filterCategoria === cat && modalStyles.filterChipActive]}
                  onPress={() => setFilterCategoria(cat)}
                  activeOpacity={0.8}>
                  <Text style={[modalStyles.filterChipText, filterCategoria === cat && modalStyles.filterChipTextActive]}>
                    {cat === 'Todos' ? 'Todos' : cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            ) : null}
          </>
        ) : null}

        {dataServicios.length === 0 ? (
          uidTallerParam ? (
            /* ── Empty state: taller sin servicios (vista desde Acciones) ── */
            <View style={modalStyles.emptyTallerContainer}>
              <View style={modalStyles.emptyTallerIconWrap}>
                <Icono de="fa5" name="tools" size={30} color="#1D1E56" />
              </View>
              <Text style={modalStyles.emptyTallerTitle}>Sin servicios</Text>
              <Text style={modalStyles.emptyTallerSubtitle}>
                Este taller aún no tiene{'\n'}servicios registrados.
              </Text>
              <TouchableOpacity
                style={modalStyles.emptyTallerBackBtn}
                onPress={() => navigationScreen.goBack()}
                activeOpacity={0.85}>
                <Icono de="fa" name="angle-left" size={15} color="#FFFFFF" />
                <Text style={modalStyles.emptyTallerBackText}>Volver al taller</Text>
              </TouchableOpacity>
            </View>
          ) : (
            /* ── Estado vacío guiado (Req. 005): sugiere un servicio por cada
                categoría que el taller eligió al registrarse ── */
            <ScrollView contentContainerStyle={modalStyles.guiadoContainer} showsVerticalScrollIndicator={false}>
              <View style={modalStyles.emptyTallerIconWrap}>
                <Icono de="fa5" name="tools" size={30} color="#1D1E56" />
              </View>
              <Text style={modalStyles.emptyTallerTitle}>¡Haz que tu taller destaque!</Text>
              <Text style={modalStyles.emptyTallerSubtitle}>
                Agrega servicios específicos para{'\n'}empezar a recibir clientes.
              </Text>
              {pendientes.length ? (
                <View style={{alignSelf: 'stretch', marginHorizontal: -20}}>
                  <ServiciosPorCompletar pendientes={pendientes} onCompletar={completarServicio} titulo="Empieza por estos" />
                </View>
              ) : null}
              {(pendientes.length ? [] : Array.isArray(userData?.categorias) ? userData.categorias : [])
                .filter(c => c?.uid && c?.nombre)
                .slice(0, 6)
                .map(c => (
                  <TouchableOpacity
                    key={c.uid}
                    style={modalStyles.guiadoSugerencia}
                    onPress={() => createorEditService(c.uid)}
                    activeOpacity={0.85}
                    accessibilityRole="button">
                    <Icono de="fa" name="plus" size={14} color="#1D1E56" />
                    <Text style={modalStyles.guiadoSugerenciaText} numberOfLines={1}>
                      Crear servicio de {String(c.nombre).charAt(0).toUpperCase() + String(c.nombre).slice(1).toLowerCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              <TouchableOpacity
                style={[modalStyles.emptyTallerBackBtn, {marginTop: 14}]}
                onPress={() => createorEditService()}
                activeOpacity={0.85}
                accessibilityRole="button">
                <Icono de="fa" name="plus" size={15} color="#FFFFFF" />
                <Text style={modalStyles.emptyTallerBackText}>Agregar otro servicio</Text>
              </TouchableOpacity>
            </ScrollView>
          )
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              external.Pb_80,
              { paddingBottom: insets.bottom + 120 },
            ]}>
            {!uidTallerParam ? (
              <ServiciosPorCompletar pendientes={pendientes} onCompletar={completarServicio} />
            ) : null}
            {busqueda && !filteredServicios.length ? (
              <Text style={{textAlign: 'center', color: '#64748B', marginTop: 16, marginHorizontal: 20}}>
                No encontramos servicios con "{busqueda}".
              </Text>
            ) : null}
            <ServicesContainer
              data={filteredServicios}
              show={false}
              showPlus={true}
              uidTaller={uidTallerParam}
              nombreTaller={nombreTallerParam}
            />
          </ScrollView>
        )}
        {dataServicios.length > 0 && !uidTallerParam && (
          <TouchableOpacity
            style={[
              modalStyles.fabAdd,
              { bottom: insets.bottom + 16, right: 16 },
            ]}
            onPress={createorEditService}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel="Agregar servicio">
            <Icono de="fa" name="plus" size={32} color="#FFD60A" />
          </TouchableOpacity>
        )}




        <Modal
        transparent={true}
        animationType="slide"
        visible={modalVisible}
        onRequestClose={onCancel}>
        <View style={stylesModal.container}>
          <View style={stylesModal.modalView}>
            <Text style={stylesModal.modalText}>
              Usted ha alcanzado la cantidad máxima de servicios permitidos en su plan. Para crear nuevos servicios, debe actualizar su plan.
            </Text>
            <View style={stylesModal.buttonContainer}>
              <TouchableOpacity
                style={stylesModal.buttonYes}
                onPress={gotoPlans}>
                <Text style={stylesModal.buttonText}>Ir a planes</Text>
              </TouchableOpacity>
              <TouchableOpacity style={stylesModal.buttonNo} onPress={onCancel}>
                <Text style={stylesModal.buttonText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>








      </View>

      



    );
  }

  // Ningún flag activo aún: pantalla en blanco mientras terminan las validaciones
  // Mientras carga (o si falló) nunca se deja la pantalla en blanco.
  return (
    <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#F4F5F9'}}>
      {cargaFallo ? (
        <>
          <Text style={{fontSize: 16, fontWeight: '700', color: '#1D1E56', textAlign: 'center'}}>
            No pudimos cargar tus servicios
          </Text>
          <Text style={{fontSize: 14, color: '#64748B', textAlign: 'center', marginTop: 6}}>
            Revisa tu conexión e intenta de nuevo.
          </Text>
          <TouchableOpacity
            onPress={getData}
            style={{marginTop: 16, minHeight: 44, paddingHorizontal: 22, borderRadius: 999, backgroundColor: '#1D1E56', alignItems: 'center', justifyContent: 'center'}}
            accessibilityRole="button">
            <Text style={{color: '#FFD60A', fontWeight: '800'}}>Reintentar</Text>
          </TouchableOpacity>
        </>
      ) : (
        <ActivityIndicator size="large" color="#1D1E56" accessibilityLabel="Cargando tus servicios" />
      )}
    </View>
  );

};

const modalStyles = StyleSheet.create({
  // Banner cuenta en revisión
  revisionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 14,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    paddingVertical: 14,
    paddingRight: 16,
    paddingLeft: 0,
    overflow: 'hidden',
  },
  revisionBannerAccent: {
    width: 5,
    alignSelf: 'stretch',
    backgroundColor: '#F59E0B',
    borderRadius: 4,
    marginRight: 12,
  },
  revisionBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#78350F',
    marginBottom: 2,
  },
  revisionBannerBody: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 17,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  scrollViewContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  modalView: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 35,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: '85%',
  },
  iconContainer: {
    marginBottom: 20,
  },
  titleText: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
    color: '#000',
  },
  descriptionText: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
    lineHeight: 22,
  },
  warningBox: {
    backgroundColor: '#FFF4E6',
    borderRadius: 10,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B00',
  },
  warningIcon: {
    marginRight: 10,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: '#8B4000',
    lineHeight: 18,
  },
  selectedDateBox: {
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#28a745',
  },
  selectedDateText: {
    flex: 1,
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#2D3261',
    borderRadius: 10,
    padding: 15,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  confirmButton: {
    backgroundColor: '#28a745',
    borderRadius: 10,
    padding: 15,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonIcon: {
    marginRight: 10,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  skipButton: {
    padding: 10,
  },
  skipButtonText: {
    color: '#666',
    fontSize: 14,
  },
  datePickerContainer: {
    width: '100%',
    alignItems: 'center',
  },
  datePickerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D3261',
    marginBottom: 20,
    textAlign: 'center',
  },
  datePickerWrapper: {
    backgroundColor: '#F8F9FA',
    borderRadius: 15,
    padding: 10,
    marginBottom: 20,
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  datePickerButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 10,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    padding: 12,
    marginRight: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: '600',
    fontSize: 15,
  },
  doneButton: {
    flex: 1,
    backgroundColor: '#2D3261',
    borderRadius: 10,
    padding: 12,
    marginLeft: 8,
    alignItems: 'center',
  },
  doneButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  // ── Empty state: taller sin servicios (vista admin desde Acciones) ──────
  buscador: {flexDirection: 'row', alignItems: 'center', minHeight: 44, marginHorizontal: 20, marginTop: 12, borderRadius: 12, borderWidth: 1, borderColor: '#E3E6F0', backgroundColor: '#FFFFFF', paddingHorizontal: 12},
  buscadorInput: {flex: 1, marginLeft: 8, fontSize: 15, color: '#1F2344', paddingVertical: 8},
  guiadoContainer: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 140,
  },
  guiadoSugerencia: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#1D1E56',
    backgroundColor: '#FFF7D1',
    paddingHorizontal: 16,
    marginTop: 10,
  },
  guiadoSugerenciaText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    fontWeight: '700',
    color: '#1D1E56',
  },
  emptyTallerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTallerIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#EEF0FF',
    borderWidth: 2,
    borderColor: '#D6D9F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyTallerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1A1F36',
    textAlign: 'center',
  },
  emptyTallerSubtitle: {
    fontSize: 13,
    color: '#9BA6B8',
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 6,
  },
  emptyTallerBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingVertical: 13,
    paddingHorizontal: 28,
    borderRadius: 14,
    backgroundColor: '#1D1E56',
    shadowColor: '#1D1E56',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyTallerBackText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  // Estilos para Empty State (pantalla Servicios sin servicios)
  emptyStateContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  servicesHeaderWrapper: {
    width: '100%',
    backgroundColor: '#1D1E56',
    paddingBottom: windowHeight(4.6),
    paddingHorizontal: windowWidth(5),
    justifyContent: 'center',
    overflow: 'hidden',
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    borderBottomWidth: 7,
    borderBottomColor: '#FFD60A',
    position: 'relative',
  },
  servicesHeaderCircle1: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255,214,10,0.12)',
    top: -34,
    right: -22,
  },
  servicesHeaderCircle2: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255,255,255,0.10)',
    top: 30,
    left: -14,
  },
  servicesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  servicesHeaderCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 0,
    width: '100%',
  },
  servicesHeaderBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,214,10,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: windowHeight(1.4),
    left: windowWidth(4),
    zIndex: 3,
  },
  servicesHeaderTitle: {
    textAlign: 'center',
    fontSize: 32,
    fontWeight: '900',
    color: '#FFD60A',
    marginBottom: 10,
  },
  servicesHeaderSubtitle: {
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    opacity: 0.95,
    lineHeight: 22,
    paddingHorizontal: 0,
    width: '96%',
  },
  planInactiveScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
    width: '100%',
  },
  planInactiveCardOuter: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    alignItems: 'center',
  },
  planInactiveCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(31, 35, 68, 0.06)',
    ...Platform.select({
      ios: {
        shadowColor: '#1F2344',
        shadowOffset: {width: 0, height: 10},
        shadowOpacity: 0.14,
        shadowRadius: 24,
      },
      android: {
        elevation: 12,
      },
      default: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 6},
        shadowOpacity: 0.12,
        shadowRadius: 16,
        elevation: 8,
      },
    }),
  },
  planInactiveLogoWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 214, 10, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  planInactiveLogoImg: {
    width: 68,
    height: 68,
  },
  planInactiveFriendlyTag: {
    backgroundColor: 'rgba(31, 35, 68, 0.06)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    marginBottom: 14,
  },
  planInactiveFriendlyTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.2,
  },
  planInactiveTitle: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.35,
    lineHeight: 28,
    paddingHorizontal: 4,
  },
  planInactiveSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  planInactiveBody: {
    fontSize: 15,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 24,
  },
  planInactiveFooter: {
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(31, 35, 68, 0.12)',
  },
  planInactiveFooterBtn: {
    width: '100%',
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 18,
    backgroundColor: '#FFD60A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planInactiveFooterBtnTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F2344',
    textAlign: 'center',
  },
  planInactiveFooterBtnHint: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(31, 35, 68, 0.78)',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 17,
    paddingHorizontal: 4,
  },
  emptyHero: {
    width: '100%',
    backgroundColor: '#1F2344',
    borderBottomLeftRadius: 120,
    borderBottomRightRadius: 120,
    paddingTop: 32,
    paddingBottom: 90,
    alignItems: 'center',
    overflow: 'hidden',
    borderBottomWidth: 3,
    borderBottomColor: '#FFD60A',
    borderRightColor: '#FFD60A',
    borderLeftColor: '#FFD60A',
    borderTopColor: '#FFD60A',
    // borderTopWidth: 6,
    // borderTopLeftRadius: 120,
    // borderTopRightRadius: 120,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderBottomWidth: 12,

  },
  emptyHeroInner: {
    width: '88%',
    alignItems: 'center',
  },
  emptyHeroTag: {
    fontSize: 12,
    letterSpacing: 1,
    color: '#E5E7EB',
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  emptyHeroTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 35,
    marginBottom: 12,
  },
  emptyHeroSubtitle: {
    fontSize: 20,
    color: '#E5E7EB',
    textAlign: 'center',
    lineHeight: 25,
  },
  emptyCard: {
    width: '80%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 18,
    marginTop: 45,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    textAlign: 'center',
  },
  emptyCardItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  emptyCardItemTextWrap: {
    marginLeft: 10,
    flex: 1,
  },
  emptyCardItemTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2344',
    marginBottom: 2,
  },
  emptyCardItemSubtitle: {
    fontSize: 17,
    color: '#1F2344',
  },
  emptyPrimaryButton: {
    marginTop: -10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 999,
    backgroundColor: '#1F2344',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
    width: '80%',
    height: 70,
  },
  emptyPrimaryIconWrap: {
    width: 45,
    height: 45,
    borderRadius: 45,
    backgroundColor: '#9CA3AF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  emptyPrimaryText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // Estilos para Modal Cita Agendada
  iconContainerSuccess: {
    marginBottom: 20,
    backgroundColor: '#E8F5E9',
    padding: 20,
    borderRadius: 50,
  },
  titleTextSuccess: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#28a745',
    marginBottom: 20,
    textAlign: 'center',
  },
  dateInfoBox: {
    backgroundColor: '#E8F0FF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#2D3261',
  },
  dateInfoLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  dateInfoValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2D3261',
  },
  infoBoxPending: {
    backgroundColor: '#FFF8E1',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B00',
  },
  infoBoxText: {
    flex: 1,
    fontSize: 13,
    color: '#8B4000',
    lineHeight: 18,
  },
  stepsContainer: {
    width: '100%',
    marginBottom: 20,
  },
  stepsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2D3261',
    marginBottom: 15,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#2D3261',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  buttonSuccess: {
    backgroundColor: '#28a745',
    borderRadius: 10,
    padding: 15,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabAdd: {
    position: 'absolute',
    zIndex: 30,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#1F2344',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 12,
    borderWidth: 1,
    borderColor: '#FFD60A',
  },

  // ── Stats card (standalone, below header) ───────────────────────────────────
  statsCard: {
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: '#1F2344',
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 18,
    shadowColor: '#1F2344',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,214,10,0.25)',
    marginBottom: 2,
  },
  statsMetricRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statsMetricCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  statsMetricCardYellow: {
    backgroundColor: '#FFD60A',
    borderColor: '#E7BF00',
  },
  statsMetricCardRed: {
    backgroundColor: 'rgba(239,68,68,0.18)',
    borderColor: 'rgba(239,68,68,0.35)',
  },
  statsMetricValue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  statsMetricValueGreen: {
    color: '#1F2344',
  },
  statsMetricValueRed: {
    color: '#FCA5A5',
  },
  statsMetricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.6)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statsMetricLabelDark: {
    color: 'rgba(31,35,68,0.65)',
  },

  // ── Filter chips ────────────────────────────────────────────────────────────
  filterRow: {
    flexGrow: 0,
    flexShrink: 0,
  },
  filterRowContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    flexDirection: 'row',
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#1F2344',
    borderColor: '#1F2344',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  filterChipTextActive: {
    color: '#FFD60A',
  },
});

const stylesModal = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalText: {
    marginBottom: 15,
    textAlign: 'center',
    color: '#333',
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonYes: {
    backgroundColor: '#2D3261', // Color del botón "Sí"
    borderRadius: 5,
    padding: 10,
    width: '48%', // Ajustar ancho para espacio entre botones
    alignItems: 'center',
  },
  buttonNo: {
    backgroundColor: '#bdbdbd',
    color: '#2D3261', // Color del botón "No"
    borderRadius: 5,
    padding: 10,
    width: '48%', // Ajustar ancho para espacio entre botones
    alignItems: 'center',
  },
  buttonText: {
    color: 'white', // Color del texto del botón
    fontWeight: 'bold',
  },
});

export default ServiciosContainer;
