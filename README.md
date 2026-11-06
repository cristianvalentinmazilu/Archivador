# Archivador

App web instalable (PWA) que enseña los documentos de Google Drive ordenados por módulo y proyecto. Permite abrirlos, renombrarlos y moverlos. No borra nada y no edita lo que está dentro de un repo de Git.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Estructura de la página |
| `styles.css` | Diseño, en modo claro y oscuro |
| `config.js` | Identificador de la app en Google Cloud |
| `clasificar.js` | Decide en qué módulo va cada documento y qué se puede editar |
| `drive.js` | Entrar con Google y hablar con la API de Drive |
| `app.js` | Pinta la página y responde a los botones |
| `manifest.webmanifest` + `sw.js` | Hacen que se pueda instalar y que abra sin conexión |
| `pruebas.js` | Pruebas de `clasificar.js`: `node pruebas.js` |

## Cómo se ordenan los documentos

- Cada documento va al módulo o proyecto de la carpeta de primer nivel dentro de `DAW` o `Proyectos`.
- Una carpeta nueva dentro de esas dos sale sola, con las cuatro primeras letras como sigla. Para darle sigla y color propios se añade a `MODULOS` o `PROYECTOS` en `clasificar.js`.
- Los enunciados (`_Alumne`) y lo que esté en carpetas `client` o `enunciats` se ocultan hasta activar su filtro.
- No salen los `.md`, el contenido de carpetas ocultas ni los PDF de fuera de `DAW` y `Proyectos`.

## Conectar con Google

Hace falta un proyecto de Google Cloud con estas tres cosas:

1. La **API de Google Drive** activada.
2. La **pantalla de consentimiento** en modo de pruebas, con tu cuenta como usuario de prueba.
3. Un **ID de cliente OAuth** de tipo «Aplicación web», con la dirección de GitHub Pages en «Orígenes autorizados de JavaScript».

El ID se copia en `config.js`. No es secreto. La app pide acceso completo a Drive porque tiene que poder renombrar y mover archivos que no ha creado ella, y por eso Google enseña un aviso de app no verificada.

## Cómo probarla en local

```
python3 -m http.server 8000
```

Abre `http://localhost:8000` y añade esa dirección también a los orígenes autorizados.
