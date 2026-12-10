// Movimientos suaves de la app (ideas revisadas en 21st.dev, 2026-12-10; hechas
// con Reanimated, que ya estaba instalado). Todos respetan «Reducir movimiento»
// del teléfono: con esa opción activada no hay animación.
//   - PRESIONADO: los botones y tarjetas se encogen un poco al tocarlos.
//   - Aparecer: las tarjetas de una lista entran con un fundido corto.
//   - CifraAnimada: un número que pasa del valor anterior al nuevo.
import React, {useEffect, useRef, useState} from 'react';
import {Text} from 'react-native';
import Animated, {FadeInDown, ReduceMotion, useReducedMotion} from 'react-native-reanimated';

/** Escala al tocar: inmediata (no espera a soltar), como pide el sistema visual. */
export const ESCALA_PRESIONADO = 0.97;
export const presionado = (pressed, reducir) =>
  pressed && !reducir ? {transform: [{scale: ESCALA_PRESIONADO}]} : null;

/** Hook para Pressable: style={({pressed}) => [..., presion(pressed)]}. */
export const usePresion = () => {
  const reducir = useReducedMotion();
  return pressed => presionado(pressed, reducir);
};

const MAX_ESCALONADO = 6; // a partir del 7.º elemento todos entran a la vez
const PASO_MS = 40;

/** Retraso de entrada de la tarjeta n.º `indice` de una lista. Función pura. */
export const retrasoEntrada = indice =>
  Math.max(0, Math.min(Number.isFinite(indice) ? indice : 0, MAX_ESCALONADO)) * PASO_MS;

/**
 * Envuelve una tarjeta de lista para que entre con un fundido corto (220 ms),
 * escalonado en las primeras. Solo al aparecer: al volver a pintar no se repite.
 */
export const Aparecer = ({indice = 0, children, style}) => (
  <Animated.View
    style={style}
    entering={FadeInDown.duration(220).delay(retrasoEntrada(indice)).reduceMotion(ReduceMotion.System)}>
    {children}
  </Animated.View>
);

const DURACION_MS = 600;
const easeOut = t => 1 - Math.pow(1 - t, 3);

/** Valor intermedio (entero) entre `desde` y `hasta` para el avance t. Función pura. */
export const enteroEntre = (desde, hasta, t) => {
  if (t <= 0) return desde;
  if (t >= 1) return hasta;
  return Math.round(desde + (hasta - desde) * easeOut(t));
};

/**
 * Número entero que pasa con suavidad al nuevo valor cuando cambia (por
 * ejemplo, visitas o contactos del taller al recargar). La primera vez se
 * muestra directo. Si el valor no es un número entero, se muestra tal cual.
 */
export const CifraAnimada = ({valor, style, Componente = Text, ...rest}) => {
  const reducir = useReducedMotion();
  const entero = Number.isInteger(valor);
  const [visto, setVisto] = useState(valor);
  const mostrado = useRef(valor);
  const cuadro = useRef(null);

  useEffect(() => {
    const desde = mostrado.current;
    if (!entero || !Number.isInteger(desde) || desde === valor || reducir) {
      mostrado.current = valor;
      setVisto(valor);
      return undefined;
    }
    const inicio = Date.now();
    const paso = () => {
      const t = Math.min(1, (Date.now() - inicio) / DURACION_MS);
      const v = enteroEntre(desde, valor, t);
      mostrado.current = v;
      setVisto(v);
      cuadro.current = t < 1 ? requestAnimationFrame(paso) : null;
    };
    cuadro.current = requestAnimationFrame(paso);
    return () => {
      if (cuadro.current != null) cancelAnimationFrame(cuadro.current);
    };
  }, [valor, entero, reducir]);

  return (
    <Componente style={style} accessibilityLabel={String(valor ?? '')} {...rest}>
      {visto}
    </Componente>
  );
};
