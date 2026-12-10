// Monto de un reporte de pago (U9 de la auditoría del 7 dic 2026): acepta
// céntimos con coma o punto («40,60», «40.60») y separadores de miles
// («1.234,56» en bolívares). Funciones puras.

/** Lo que se deja escribir: solo dígitos, coma y punto (máximo 15 caracteres). */
export const limpiarMonto = texto => String(texto ?? '').replace(/[^0-9.,]/g, '').slice(0, 15);

/**
 * Valor numérico del monto escrito, redondeado a 2 decimales, o NaN.
 * El último separador es decimal si le siguen 0 a 2 dígitos; si le siguen
 * exactamente 3, es de miles («1.234» = 1234). Más de 3 no es válido.
 */
export const montoNumero = texto => {
  const s = limpiarMonto(texto);
  if (!/[0-9]/.test(s)) return NaN;
  const i = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  if (i < 0) return Math.round(Number(s) * 100) / 100;
  const entero = s.slice(0, i).replace(/[.,]/g, '');
  const resto = s.slice(i + 1);
  if (resto.length === 3) return Number(entero + resto);
  if (resto.length > 3) return NaN;
  const n = Number(`${entero || '0'}.${resto || '0'}`);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};

/** ¿Se puede enviar? Un número mayor que cero. */
export const montoValido = texto => montoNumero(texto) > 0;

/** Como se envía al servidor: «40.60». */
export const montoParaEnviar = texto => montoNumero(texto).toFixed(2);

/** Para prellenar el campo: «40,60» (sin separador de miles, fácil de editar). */
export const montoParaMostrar = n =>
  Number.isFinite(Number(n)) && Number(n) > 0 ? Number(n).toFixed(2).replace('.', ',') : '';
