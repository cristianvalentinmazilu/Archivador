# Arch

App web instalable (PWA): tu Google Drive, pero más personalizable. Sirve para cualquier cosa que guardes en Drive, no solo para clase. Permite navegar por las carpetas, abrir, renombrar, mover y fijar archivos y carpetas, y darle color a cada carpeta. No borra nada y no edita lo que está dentro de un repo de Git.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Estructura: menú lateral con Inicio, Carpetas y Ajustes (abajo en móvil), buscador, diálogos |
| `styles.css` | Diseño con la paleta del logo, en modo claro y oscuro |
| `config.js` | Identificador de la app en Google Cloud |
| `js/app.js` | Arranque: estado, rutas (`#/inicio`, `#/carpetas`, `#/carpeta/<id>`, `#/ajustes`), sesión |
| `js/datos/drive.js` | Entrar con Google y hablar con la API de Drive |
| `js/datos/sincronizar.js` | Copia local de Drive; tras la primera carga solo pide los cambios |
| `js/datos/almacen.js` | Guardado en el navegador (`arch-*`) |
| `js/logica/clasificar.js` | Tipo y ruta de cada archivo, carpetas ocultas y qué se puede editar |
| `js/logica/config.js` | Personalización: color de cada carpeta (`arch-config.json`) |
| `js/logica/vistas.js` | Qué sale en cada vista (contenido de una carpeta, raíz, recientes, búsqueda) |
| `js/ui/*` | Componentes (ilustraciones de archivo y carpeta), vistas, diálogo de edición y paleta `⌘K` |
| `manifest.webmanifest` + `sw.js` | Hacen que se pueda instalar y que abra sin conexión |
| `pruebas.js` | Pruebas de la lógica: `node pruebas.js` |

## Cómo se ven las carpetas

- **Carpetas** se abre como Drive: «Mi unidad», «Ordenadores» (lo sincronizado desde el Mac) y «Compartido conmigo». Para ver lo de dentro de una carpeta hay que entrar en ella; arriba sale la ruta para volver.
- Cada carpeta puede tener su color (botón de paleta dentro de la carpeta). Se guarda en `arch-config.json`, en tu Drive.
- «Fijar» (chincheta) lleva una carpeta o un archivo a Inicio. Se guarda en el propio elemento (`properties.arch_fijado`), así que se ve igual en todos los dispositivos.
- Google Docs y Word van en el mismo filtro, «Documentos», pero cada uno con su dibujo.
- No salen los `.md` ni lo que hay en carpetas ocultas (`.git`, `.claude`…) o en `node_modules`.

## Conectar con Google

Hace falta un proyecto de Google Cloud con estas tres cosas:

1. La **API de Google Drive** activada.
2. La **pantalla de consentimiento** en modo de pruebas, con tu cuenta como usuario de prueba.
3. Un **ID de cliente OAuth** de tipo «Aplicación web», con la dirección de GitHub Pages en «Orígenes autorizados de JavaScript».

El ID se copia en `config.js`. No es secreto. La app pide acceso completo a Drive porque tiene que poder renombrar y mover archivos que no ha creado ella, y por eso Google enseña un aviso de app no verificada.

La sesión de Google dura una hora. Arch avisa unos minutos antes y se renueva con un clic, sin volver a elegir cuenta.

## Cómo probarla en local

```
python3 -m http.server 8000
```

Abre `http://localhost:8000` y añade esa dirección también a los orígenes autorizados.
