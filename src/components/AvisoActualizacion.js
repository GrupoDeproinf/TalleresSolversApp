// Aviso de actualización: se comprueba al abrir la app y al volver a ella
// (como mucho cada 30 minutos). Ver utils/versionApp.js.
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AppState, Linking, Modal, Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';
import api from '../../axiosInstance';
import {decidirAviso} from '../utils/versionApp';

const CLAVE_DESCARTADA = '@versionRecomendadaDescartada';
const CADA_MS = 30 * 60 * 1000;
const MARINO = '#1F2344';
const AMARILLO = '#FFD60A';

const AvisoActualizacion = () => {
  const [aviso, setAviso] = useState(null); // {tipo, url, version}
  const ultima = useRef(0);
  const bloqueada = useRef(false);

  const comprobar = useCallback(async () => {
    // Bloqueada se comprueba siempre al volver (p. ej. de la tienda): si ya
    // actualizó o se retiró la mínima, el aviso se quita enseguida.
    if (!bloqueada.current && Date.now() - ultima.current < CADA_MS) return;
    ultima.current = Date.now();
    try {
      const {data} = await api.get('usuarios/versionApp', {timeout: 8000});
      const config = Platform.OS === 'ios' ? data?.ios : data?.android;
      const descartada = await AsyncStorage.getItem(CLAVE_DESCARTADA).catch(() => null);
      const tipo = decidirAviso(DeviceInfo.getVersion(), config, descartada);
      const url = typeof config?.url === 'string' && /^https:\/\//.test(config.url) ? config.url : null;
      const nuevo = tipo && url ? {tipo, url, version: tipo === 'obligatoria' ? config.minima : config.recomendada} : null;
      bloqueada.current = nuevo?.tipo === 'obligatoria';
      setAviso(nuevo);
    } catch (e) {
      // Sin conexión o error: no cambia nada y se reintenta más tarde.
      ultima.current = 0;
    }
  }, []);

  useEffect(() => {
    comprobar();
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') comprobar();
    });
    return () => sub.remove();
  }, [comprobar]);

  if (!aviso) return null;
  const obligatoria = aviso.tipo === 'obligatoria';

  const actualizar = () => {
    Linking.openURL(aviso.url).catch(() => {});
  };
  const despues = async () => {
    await AsyncStorage.setItem(CLAVE_DESCARTADA, String(aviso.version || '')).catch(() => {});
    setAviso(null);
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      // La obligatoria no se cierra con el botón atrás de Android.
      onRequestClose={obligatoria ? () => {} : despues}>
      <View style={s.fondo}>
        <View style={s.caja} accessibilityViewIsModal>
          <Text style={s.titulo} accessibilityRole="header">
            {obligatoria ? 'Actualiza Solvers' : 'Hay una versión nueva'}
          </Text>
          <Text style={s.texto}>
            {obligatoria
              ? 'Esta versión de la app ya no funciona bien. Actualízala desde la tienda para seguir usándola; tarda un minuto.'
              : 'Trae mejoras y arreglos. Te recomendamos actualizar.'}
          </Text>
          <Text style={s.version}>Tienes la versión {DeviceInfo.getVersion()}</Text>
          <Pressable
            onPress={actualizar}
            accessibilityRole="button"
            style={({pressed}) => [s.boton, pressed && {opacity: 0.85}]}>
            <Text style={s.botonTexto}>Actualizar</Text>
          </Pressable>
          {obligatoria ? null : (
            <Pressable
              onPress={despues}
              accessibilityRole="button"
              style={({pressed}) => [s.secundario, pressed && {opacity: 0.7}]}>
              <Text style={s.secundarioTexto}>Ahora no</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  fondo: {flex: 1, backgroundColor: 'rgba(15,18,40,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24},
  caja: {width: '100%', maxWidth: 380, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 22},
  titulo: {fontSize: 20, fontWeight: '800', color: MARINO},
  texto: {fontSize: 15, lineHeight: 21, color: '#374151', marginTop: 8},
  version: {fontSize: 12.5, color: '#6B7280', marginTop: 10},
  boton: {minHeight: 48, borderRadius: 999, backgroundColor: MARINO, alignItems: 'center', justifyContent: 'center', marginTop: 18},
  botonTexto: {color: AMARILLO, fontWeight: '800', fontSize: 16},
  secundario: {minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 6},
  secundarioTexto: {color: MARINO, fontWeight: '700', fontSize: 15},
});

export default AvisoActualizacion;
