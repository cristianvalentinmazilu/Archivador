// Guardado en el navegador. Si no hay almacenamiento (modo privado), la app sigue funcionando sin él.

const PREFIJO = 'arch-';

export function leerLocal(clave, porDefecto) {
  try {
    const valor = localStorage.getItem(PREFIJO + clave);
    return valor ? JSON.parse(valor) : porDefecto;
  } catch (error) {
    return porDefecto;
  }
}

export function guardarLocal(clave, valor) {
  try {
    localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
    return true;
  } catch (error) {
    return false;
  }
}

export function olvidarLocal(clave) {
  try { localStorage.removeItem(PREFIJO + clave); } catch (error) { /* sin almacenamiento */ }
}

// De «Archivador» a «Arch»: se conserva la cuenta y se borra la caché vieja,
// que tenía otro formato y se rehace sola en la primera carga.
export function migrarDeArchivador() {
  try {
    const cuenta = localStorage.getItem('archivador-cuenta');
    if (cuenta && !localStorage.getItem(PREFIJO + 'cuenta')) localStorage.setItem(PREFIJO + 'cuenta', cuenta);
    ['archivador-documentos', 'archivador-hora', 'archivador-cuenta', 'archivador-filtros'].forEach(c => localStorage.removeItem(c));
    sessionStorage.removeItem('archivador-sesion');
  } catch (error) { /* sin almacenamiento */ }
}
