// Texto para compartir un taller (U33 de la auditoría del 7 dic 2026).
// Antes solo abría WhatsApp con el nombre y la dirección: quien lo recibía no
// tenía cómo encontrar el taller ni la app. Función pura.

// Enlaces directos a las tiendas (los mismos de solversapp.com).
export const ENLACE_ANDROID = 'https://play.google.com/store/apps/details?id=com.solvers.app';
export const ENLACE_IPHONE = 'https://apps.apple.com/app/solvers/id6745827057';

const limpio = v => String(v ?? '').replace(/\s+/g, ' ').trim();

/**
 * @param t.nombre      nombre del taller
 * @param t.area        especialidad principal («Frenos»), opcional
 * @param t.direccion   dirección (no se usa si atiende solo a domicilio)
 * @param t.zona        municipio y estado, opcional
 * @param t.soloDomicilio atiende solo a domicilio
 */
export const textoCompartirTaller = ({nombre, area, direccion, zona, soloDomicilio}) => {
  const lineas = [];
  const n = limpio(nombre) || 'Un taller';
  const a = limpio(area);
  lineas.push(a ? `${n} (${a}) en Solvers` : `${n} en Solvers`);
  const dir = limpio(direccion);
  const z = limpio(zona);
  if (soloDomicilio) {
    lineas.push(z ? `Atiende a domicilio en ${z}.` : 'Atiende a domicilio.');
  } else if (dir && !/no registrada|sin dirección/i.test(dir)) {
    lineas.push(dir);
  } else if (z) {
    lineas.push(z);
  }
  lineas.push('Búscalo en la app Solvers:');
  lineas.push(`Android: ${ENLACE_ANDROID}`);
  lineas.push(`iPhone: ${ENLACE_IPHONE}`);
  return lineas.join('\n');
};
