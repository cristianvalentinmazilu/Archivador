# Arch

App web instalable (PWA) que es el centro de tus documentos de Google Drive: los ordena por módulo y proyecto, con una capa propia por encima de las carpetas. Permite abrirlos, renombrarlos, moverlos y fijarlos. No borra nada y no edita lo que está dentro de un repo de Git.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Estructura: menú lateral (abajo en móvil), buscador, vistas, diálogos |
| `styles.css` | Diseño con la paleta del logo, en modo claro y oscuro |
| `config.js` | Identificador de la app en Google Cloud |
| `js/app.js` | Arranque: estado, rutas (`#/inicio`, `#/modulos`…), sesión |
| `js/datos/drive.js` | Entrar con Google y hablar con la API de Drive |
| `js/datos/sincronizar.js` | Copia local de Drive; tras la primera carga solo pide los cambios |
| `js/datos/almacen.js` | Guardado en el navegador (`arch-*`) |
| `js/logica/clasificar.js` | Decide en qué módulo va cada documento y qué se puede editar |
| `js/logica/config.js` | Módulos, siglas y colores (`arch-config.json`) |
| `js/logica/vistas.js` | Qué sale en cada vista (recientes, Bandeja, búsqueda…) |
| `js/ui/*` | Componentes, vistas, diálogo de edición y paleta `⌘K` |
| `manifest.webmanifest` + `sw.js` | Hacen que se pueda instalar y que abra sin conexión |
| `pruebas.js` | Pruebas de la lógica: `node pruebas.js` |

## Cómo se ordenan los documentos

- Cada documento va al módulo o proyecto de la carpeta de primer nivel dentro de `DAW` o `Proyectos`. En la vista del módulo se reparten por subcarpeta.
- Las carpetas nuevas salen solas con una sigla automática. La sigla y el color se cambian en **Ajustes**, que lo guarda en `arch-config.json` en tu Drive.
- Lo que está suelto justo dentro de `DAW`/`Proyectos` o fuera de ellas va a la **Bandeja**.
- «Fijar» se guarda en el propio archivo (`properties.arch_fijado`), así que se ve igual en todos los dispositivos.
- Los enunciados (`_Alumne`, carpetas `client` o `enunciats`) se ocultan hasta activar su filtro. Las imágenes, también.
- No salen los `.md`, el contenido de carpetas ocultas ni los PDF o imágenes de fuera de `DAW` y `Proyectos`.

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
