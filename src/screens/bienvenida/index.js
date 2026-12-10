// Bienvenida de la primera vez (idea revisada en 21st.dev, «Onboarding /
// Welcome Screen», hecha con la línea gráfica de la campaña): tres pantallas
// cortas que explican Solvers antes de entrar. Se ve una sola vez por teléfono
// (ver utils/bienvenida.js); «Saltar» lleva directo al ingreso.
import React, {useCallback, useRef, useState} from 'react';
import {
  FlatList,
  Image,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {brand, MAX_FONT_SCALE} from '../../ui/tokens';
import {Icono} from '../../ui/Icono';
import {usePresion} from '../../ui/movimiento';
import {marcarBienvenidaVista} from '../../utils/bienvenida';

export const PASOS_BIENVENIDA = [
  {
    icono: 'buscar',
    pastilla: 'BUSCA',
    titulo: 'El taller que necesitas, ',
    resaltado: 'cerca de ti.',
    texto: 'Elige lo que le pasa a tu carro (frenos, aire, mecánica…) y te mostramos primero los talleres más cercanos.',
  },
  {
    icono: 'verificado',
    pastilla: 'COMPARA',
    titulo: 'Elige con ',
    resaltado: 'confianza.',
    texto: 'Cada taller pasa por la revisión del equipo de Solvers. Mira su ubicación, sus servicios y lo que opinan otros conductores.',
  },
  {
    icono: 'telefono',
    pastilla: 'PIDE',
    titulo: 'Pide el servicio ',
    resaltado: 'sin vueltas.',
    texto: 'Llama o escribe por WhatsApp al taller, o envía una solicitud y puedes recibir propuestas de los talleres cercanos. Enviar la solicitud es gratis.',
  },
];

const T = props => <Text maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;

const Bienvenida = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const barra = Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;
  const arriba = Math.max(insets.top || 0, barra);
  const lista = useRef(null);
  const [actual, setActual] = useState(0);
  const presion = usePresion();
  const ultimo = actual === PASOS_BIENVENIDA.length - 1;

  const terminar = useCallback(async () => {
    await marcarBienvenidaVista();
    navigation.replace('Login');
  }, [navigation]);

  const siguiente = () => {
    if (ultimo) {
      terminar();
      return;
    }
    lista.current?.scrollToIndex({index: actual + 1, animated: true});
  };

  const alDeslizar = e => {
    const i = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
    if (i !== actual && i >= 0 && i < PASOS_BIENVENIDA.length) setActual(i);
  };

  return (
    <View style={s.pantalla}>
      <StatusBar barStyle="light-content" backgroundColor={brand.navy} />
      <View style={[s.arriba, {paddingTop: arriba + 12}]}>
        <Image source={require('../../assets/brand/huella-amarilla.png')} style={s.huella} resizeMode="contain" accessible={false} />
        {!ultimo ? (
          <Pressable onPress={terminar} accessibilityRole="button" accessibilityLabel="Saltar la bienvenida" hitSlop={12}
            style={({pressed}) => [s.saltar, pressed && {opacity: 0.7}]}>
            <T style={s.saltarTexto}>Saltar</T>
          </Pressable>
        ) : (
          <View style={s.saltar} />
        )}
      </View>

      <FlatList
        ref={lista}
        data={PASOS_BIENVENIDA}
        keyExtractor={p => p.pastilla}
        style={{flex: 1}}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={alDeslizar}
        getItemLayout={(_, index) => ({length: width, offset: width * index, index})}
        renderItem={({item, index}) => (
          <View style={[s.paso, {width}]} accessible accessibilityLabel={`Paso ${index + 1} de ${PASOS_BIENVENIDA.length}. ${item.titulo}${item.resaltado} ${item.texto}`}>
            <View style={s.iconoFondo}>
              <Icono nombre={item.icono} size={56} color={brand.navy} strokeWidth={2.2} />
            </View>
            <View style={s.pastilla}>
              <T style={s.pastillaTexto}>{item.pastilla}</T>
            </View>
            <T style={s.titular}>
              {item.titulo}
              <T style={s.titularAmarillo}>{item.resaltado}</T>
            </T>
            <T style={s.texto}>{item.texto}</T>
          </View>
        )}
      />

      <View style={[s.abajo, {paddingBottom: Math.max(insets.bottom, 16) + 8}]}>
        <View style={s.puntos} accessible accessibilityLabel={`Paso ${actual + 1} de ${PASOS_BIENVENIDA.length}`}>
          {PASOS_BIENVENIDA.map((p, i) => (
            <View key={p.pastilla} style={[s.punto, i === actual && s.puntoActual]} />
          ))}
        </View>
        <Pressable onPress={siguiente} accessibilityRole="button" accessibilityLabel={ultimo ? 'Empezar' : 'Siguiente'}
          style={({pressed}) => [s.boton, pressed && {backgroundColor: brand.yellowSoft}, presion(pressed)]}>
          <T style={s.botonTexto}>{ultimo ? 'Empezar' : 'Siguiente'}</T>
          {!ultimo ? <Icono nombre="adelante" size={20} color={brand.navy} strokeWidth={2.6} /> : null}
        </Pressable>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  pantalla: {flex: 1, backgroundColor: brand.navy},
  arriba: {flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 20, minHeight: 56},
  huella: {position: 'absolute', right: -130, top: 40, width: 400, height: 122, opacity: 0.12},
  saltar: {minHeight: 44, minWidth: 64, alignItems: 'flex-end', justifyContent: 'center'},
  saltarTexto: {color: '#D5D9EC', fontFamily: 'Poppins-SemiBold', fontSize: 15},
  paso: {flex: 1, paddingHorizontal: 28, justifyContent: 'center'},
  iconoFondo: {width: 112, height: 112, borderRadius: 56, backgroundColor: brand.yellow, alignItems: 'center', justifyContent: 'center', marginBottom: 28},
  pastilla: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(252,200,0,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(252,200,0,0.55)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 12,
  },
  pastillaTexto: {color: brand.yellow, fontFamily: 'Poppins-SemiBold', fontSize: 11, letterSpacing: 1.4},
  titular: {color: '#FFFFFF', fontFamily: brand.headlineFont, fontSize: 30, lineHeight: 36, letterSpacing: 0.2},
  titularAmarillo: {color: brand.yellow},
  texto: {color: '#D5D9EC', fontFamily: 'Poppins-Regular', fontSize: 16, lineHeight: 24, marginTop: 14},
  abajo: {paddingHorizontal: 24, paddingTop: 12, gap: 20},
  puntos: {flexDirection: 'row', justifyContent: 'center', gap: 8},
  punto: {width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.3)'},
  puntoActual: {width: 24, backgroundColor: brand.yellow},
  boton: {minHeight: 56, borderRadius: 999, backgroundColor: brand.yellow, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  botonTexto: {color: brand.navy, fontFamily: 'Poppins-Bold', fontSize: 17},
});

export default Bienvenida;
