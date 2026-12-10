// La bienvenida se muestra una sola vez por teléfono. Si no se puede leer o
// guardar la marca, no se insiste (nunca bloquea la entrada a la app).
import AsyncStorage from '@react-native-async-storage/async-storage';

export const CLAVE_BIENVENIDA = '@bienvenidaVista';

export const bienvenidaVista = async () => {
  try {
    return (await AsyncStorage.getItem(CLAVE_BIENVENIDA)) === '1';
  } catch (e) {
    return true;
  }
};

export const marcarBienvenidaVista = async () => {
  try {
    await AsyncStorage.setItem(CLAVE_BIENVENIDA, '1');
  } catch (e) {
    // Sin espacio o sin permiso: la próxima vez se vuelve a mostrar, no pasa nada.
  }
};
