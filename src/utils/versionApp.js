// Aviso de actualización (requerimiento «General 1»).
//
// El servidor dice, por plataforma, la versión mínima (por debajo no se puede
// seguir) y la recomendada (por debajo se sugiere una vez por versión). Lo
// configura Solvers en Firestore (Configuracion/versionApp); si no hay nada
// configurado, o no hay conexión, la app no avisa nada.

/** Compara "1.4.9" con "1.4.15": -1, 0 o 1. Lo que no es versión cuenta como 0. Función pura. */
export const compararVersiones = (a, b) => {
  const partes = v =>
    String(v || '')
      .trim()
      .split('.')
      .map(x => (/^\d+$/.test(x) ? parseInt(x, 10) : 0));
  const pa = partes(a);
  const pb = partes(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
};

const esVersion = v => typeof v === 'string' && /^\d+(\.\d+)*$/.test(v.trim());

/**
 * 'obligatoria' | 'recomendada' | null. Función pura.
 * @param actual versión instalada
 * @param config {minima, recomendada} de la plataforma
 * @param descartada versión recomendada que el usuario ya dejó para después
 */
export const decidirAviso = (actual, config, descartada) => {
  if (!esVersion(actual) || !config) return null;
  if (esVersion(config.minima) && compararVersiones(actual, config.minima) < 0) return 'obligatoria';
  if (
    esVersion(config.recomendada) &&
    compararVersiones(actual, config.recomendada) < 0 &&
    String(descartada || '') !== config.recomendada.trim()
  ) {
    return 'recomendada';
  }
  return null;
};
