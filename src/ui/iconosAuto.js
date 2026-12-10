// Iconos de autos y de marcas que Lucide no trae, tomados de Tabler Icons
// (https://tabler.io/icons, licencia MIT, (c) 2020-2024 Paweł Kuna), versión 3.31.0.
// Mismo dibujo que Lucide (24 x 24, trazo de 2 y puntas redondeadas), para que
// se vean de la misma familia. Archivo generado: no editar a mano.
import React from 'react';
import Svg, { Path } from 'react-native-svg';

const FORMAS = {
  'air-conditioning': [
    <Path d="M8 16a3 3 0 0 1 -3 3" />,
    <Path d="M16 16a3 3 0 0 0 3 3" />,
    <Path d="M12 16v4" />,
    <Path d="M3 5m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z" />,
    <Path d="M7 13v-3a1 1 0 0 1 1 -1h8a1 1 0 0 1 1 1v3" />,
  ],
  'armchair': [
    <Path d="M5 11a2 2 0 0 1 2 2v2h10v-2a2 2 0 1 1 4 0v4a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-4a2 2 0 0 1 2 -2z" />,
    <Path d="M5 11v-5a3 3 0 0 1 3 -3h8a3 3 0 0 1 3 3v5" />,
    <Path d="M6 19v2" />,
    <Path d="M18 19v2" />,
  ],
  'battery-automotive': [
    <Path d="M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z" />,
    <Path d="M6 5v-2" />,
    <Path d="M18 3v2" />,
    <Path d="M6.5 12h3" />,
    <Path d="M14.5 12h3" />,
    <Path d="M16 10.5v3" />,
  ],
  'brand-facebook': [
    <Path d="M7 10v4h3v7h4v-7h3l1 -4h-4v-2a1 1 0 0 1 1 -1h3v-4h-3a5 5 0 0 0 -5 5v2h-3" />,
  ],
  'brand-instagram': [
    <Path d="M4 8a4 4 0 0 1 4 -4h8a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-8a4 4 0 0 1 -4 -4z" />,
    <Path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />,
    <Path d="M16.5 7.5v.01" />,
  ],
  'brand-tiktok': [
    <Path d="M21 7.917v4.034a9.948 9.948 0 0 1 -5 -1.951v4.5a6.5 6.5 0 1 1 -8 -6.326v4.326a2.5 2.5 0 1 0 4 2v-11.5h4.083a6.005 6.005 0 0 0 4.917 4.917z" />,
  ],
  'brand-whatsapp': [
    <Path d="M3 21l1.65 -3.8a9 9 0 1 1 3.4 2.9l-5.05 .9" />,
    <Path d="M9 10a.5 .5 0 0 0 1 0v-1a.5 .5 0 0 0 -1 0v1a5 5 0 0 0 5 5h1a.5 .5 0 0 0 0 -1h-1a.5 .5 0 0 0 0 1" />,
  ],
  'car-crane': [
    <Path d="M5 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />,
    <Path d="M17 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />,
    <Path d="M7 18h8m4 0h2v-6a5 5 0 0 0 -5 -5h-1l1.5 5h4.5" />,
    <Path d="M12 18v-11h3" />,
    <Path d="M3 17v-5h9" />,
    <Path d="M4 12v-6l18 -3v2" />,
    <Path d="M8 12v-4l-4 -2" />,
  ],
  'car-crash': [
    <Path d="M10 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />,
    <Path d="M7 6l4 5h1a2 2 0 0 1 2 2v4h-2m-4 0h-5m0 -6h8m-6 0v-5m2 0h-4" />,
    <Path d="M14 8v-2" />,
    <Path d="M19 12h2" />,
    <Path d="M17.5 15.5l1.5 1.5" />,
    <Path d="M17.5 8.5l1.5 -1.5" />,
  ],
  'car-suv': [
    <Path d="M5 17a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" />,
    <Path d="M16 17a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" />,
    <Path d="M5 9l2 -4h7.438a2 2 0 0 1 1.94 1.515l.622 2.485h3a2 2 0 0 1 2 2v3" />,
    <Path d="M10 9v-4" />,
    <Path d="M2 7v4" />,
    <Path d="M22.001 14.001a4.992 4.992 0 0 0 -4.001 -2.001a4.992 4.992 0 0 0 -4 2h-3a4.998 4.998 0 0 0 -8.003 .003" />,
    <Path d="M5 12v-3h13" />,
  ],
  'cylinder': [
    <Path d="M12 6m-7 0a7 3 0 1 0 14 0a7 3 0 1 0 -14 0" />,
    <Path d="M5 6v12c0 1.657 3.134 3 7 3s7 -1.343 7 -3v-12" />,
  ],
  'engine': [
    <Path d="M3 10v6" />,
    <Path d="M12 5v3" />,
    <Path d="M10 5h4" />,
    <Path d="M5 13h-2" />,
    <Path d="M6 10h2l2 -2h3.382a1 1 0 0 1 .894 .553l1.448 2.894a1 1 0 0 0 .894 .553h1.382v-2h2a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-2v-2h-3v2a1 1 0 0 1 -1 1h-3.465a1 1 0 0 1 -.832 -.445l-1.703 -2.555h-2v-6z" />,
  ],
  'gas-station': [
    <Path d="M14 11h1a2 2 0 0 1 2 2v3a1.5 1.5 0 0 0 3 0v-7l-3 -3" />,
    <Path d="M4 20v-14a2 2 0 0 1 2 -2h6a2 2 0 0 1 2 2v14" />,
    <Path d="M3 20l12 0" />,
    <Path d="M18 7v1a1 1 0 0 0 1 1h1" />,
    <Path d="M4 11l10 0" />,
  ],
  'manual-gearbox': [
    <Path d="M5 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />,
    <Path d="M12 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />,
    <Path d="M19 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />,
    <Path d="M5 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />,
    <Path d="M12 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />,
    <Path d="M5 8l0 8" />,
    <Path d="M12 8l0 8" />,
    <Path d="M19 8v2a2 2 0 0 1 -2 2h-12" />,
  ],
  'motorbike': [
    <Path d="M5 16m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />,
    <Path d="M19 16m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />,
    <Path d="M7.5 14h5l4 -4h-10.5m1.5 4l4 -4" />,
    <Path d="M13 6h2l1.5 3l2 4" />,
  ],
  'road': [
    <Path d="M4 19l4 -14" />,
    <Path d="M16 5l4 14" />,
    <Path d="M12 8v-2" />,
    <Path d="M12 13v-2" />,
    <Path d="M12 18v-2" />,
  ],
  'spray': [
    <Path d="M4 10m0 2a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v7a2 2 0 0 1 -2 2h-4a2 2 0 0 1 -2 -2z" />,
    <Path d="M6 10v-4a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v4" />,
    <Path d="M15 7h.01" />,
    <Path d="M18 9h.01" />,
    <Path d="M18 5h.01" />,
    <Path d="M21 3h.01" />,
    <Path d="M21 7h.01" />,
    <Path d="M21 11h.01" />,
    <Path d="M10 7h1" />,
  ],
  'steering-wheel': [
    <Path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />,
    <Path d="M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />,
    <Path d="M12 14l0 7" />,
    <Path d="M10 12l-6.75 -2" />,
    <Path d="M14 12l6.75 -2" />,
  ],
  'wiper': [
    <Path d="M12 18m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />,
    <Path d="M3 9l5.5 5.5a5 5 0 0 1 7 0l5.5 -5.5a12 12 0 0 0 -18 0" />,
    <Path d="M12 18l-2.2 -12.8" />,
  ],
};

/** Componente con la misma interfaz que los de lucide-react-native. */
const crear = nombre =>
  function IconoTabler({size = 24, color = 'currentColor', strokeWidth = 2, ...rest}) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
        strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...rest}>
        {FORMAS[nombre].map((el, i) => React.cloneElement(el, {key: i}))}
      </Svg>
    );
  };

export const ICONOS_TABLER = Object.keys(FORMAS).reduce((acc, n) => ({...acc, [n]: crear(n)}), {});
