// Configuración de Arch: personalización que Drive no tiene (de momento, el color de cada carpeta).
// Se guarda en «arch-config.json» dentro de Drive; si no existe, todo va con los colores por defecto.

export const PALETA = {
  azul: 'Azul', verde: 'Verde', naranja: 'Naranja', violeta: 'Violeta', cian: 'Cian', frambuesa: 'Frambuesa',
  oliva: 'Oliva', rosa: 'Rosa', ocre: 'Ocre', coral: 'Coral', marron: 'Marrón', gris: 'Gris'
};

// Compara nombres sin fijarse en mayúsculas, apóstrofos curvos ni puntos finales («Cinc.»)
export function normalizar(texto) {
  return String(texto || '')
    .normalize('NFC')
    .replace(/[’`]/g, "'")
    .replace(/[.\s]+$/, '')
    .trim()
    .toLowerCase();
}

// Para buscar: además, sin acentos
export function plano(texto) {
  return normalizar(texto).normalize('NFD').replace(/\p{M}/gu, '');
}

// Acepta lo que venga de Drive y devuelve siempre una configuración válida
export function crearConfig(datos) {
  const colores = {};
  if (datos && datos.colores && typeof datos.colores === 'object') {
    Object.entries(datos.colores).forEach(([id, color]) => {
      if (typeof id === 'string' && id && PALETA[color]) colores[id] = color;
    });
  }
  return { version: 2, colores };
}

export function colorCarpeta(config, id) {
  return config.colores[id] || null;
}

export function conColor(config, id, color) {
  const colores = { ...config.colores };
  if (color && PALETA[color]) colores[id] = color;
  else delete colores[id];
  return { version: 2, colores };
}
