// Mantiene una copia de las carpetas y documentos de Drive.
// La primera vez lo lee todo; después solo pide lo que ha cambiado (API «changes»).

import { MIME_CARPETA, tipoDe } from '../logica/clasificar.js';

export class Sincronizador {
  constructor(drive, copia) {
    this.drive = drive;
    this.carpetas = new Map();
    this.archivos = new Map();
    this.token = '';
    this.hora = 0;
    this.raiz = '';
    if (copia && Array.isArray(copia.carpetas) && Array.isArray(copia.archivos)) {
      copia.carpetas.forEach(c => this.carpetas.set(c.id, c));
      copia.archivos.forEach(a => this.archivos.set(a.id, a));
      this.token = copia.token || '';
      this.hora = copia.hora || 0;
      this.raiz = copia.raiz || '';
    }
  }

  get vacio() {
    return this.archivos.size === 0;
  }

  copia() {
    return { carpetas: [...this.carpetas.values()], archivos: [...this.archivos.values()], token: this.token, hora: this.hora, raiz: this.raiz };
  }

  // Devuelve «completa» o «cambios» según lo que haya hecho
  async actualizar() {
    if (this.token && this.raiz && !this.vacio) {
      try {
        await this.aplicarCambios();
        return 'cambios';
      } catch (error) {
        // Si Google ya no reconoce el punto de partida, se vuelve a leer todo
        if (error.tipo !== 'rechazo' && error.tipo !== 'cambios') throw error;
      }
    }
    await this.leerTodo();
    return 'completa';
  }

  async leerTodo() {
    // El punto de partida se pide antes de leer, para no perder cambios hechos mientras tanto
    const token = await this.drive.leerTokenCambios();
    const [carpetas, archivos, raiz] = await Promise.all([this.drive.leerCarpetas(), this.drive.leerArchivos(), this.drive.leerRaiz()]);
    this.raiz = raiz;
    this.carpetas = new Map(carpetas.map(c => [c.id, c]));
    this.archivos = new Map(archivos.map(a => [a.id, a]));
    this.token = token;
    this.hora = Date.now();
  }

  async aplicarCambios() {
    const { cambios, token } = await this.drive.leerCambios(this.token);
    cambios.forEach(cambio => this.aplicar(cambio));
    this.token = token;
    this.hora = Date.now();
    return cambios.length;
  }

  aplicar({ fileId, removed, file }) {
    if (removed || !file || file.trashed) {
      if (this.carpetas.has(fileId)) this.quitarCarpeta(fileId);
      this.archivos.delete(fileId);
      return;
    }
    if (file.mimeType === MIME_CARPETA) {
      this.carpetas.set(file.id, file);
    } else if (tipoDe(file)) {
      this.archivos.set(file.id, file);
    } else {
      this.archivos.delete(file.id);
    }
  }

  // Al ir a la papelera una carpeta, Drive no siempre avisa de cada cosa de dentro
  quitarCarpeta(id) {
    const fuera = new Set([id]);
    let creciendo = true;
    while (creciendo) {
      creciendo = false;
      this.carpetas.forEach(c => {
        if (!fuera.has(c.id) && c.parents && fuera.has(c.parents[0])) {
          fuera.add(c.id);
          creciendo = true;
        }
      });
    }
    fuera.forEach(c => this.carpetas.delete(c));
    this.archivos.forEach((a, clave) => {
      if (a.parents && fuera.has(a.parents[0])) this.archivos.delete(clave);
    });
  }

  // Tras renombrar, mover o fijar desde la app (sirve para archivos y carpetas)
  ponerArchivo(file) {
    this.aplicar({ fileId: file.id, removed: false, file });
  }
}
