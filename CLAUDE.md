# Arch (antes «Archivador»)

PWA en JS sin frameworks ni backend (módulos ES): un Google Drive más personalizable, genérico (no solo para clase; el usuario no quiere «módulos» ni «proyectos», sino carpetas como en Drive). Se publica en GitHub Pages. Textos de la app en español. Ver `README.md` para la estructura de archivos.

## Idea
Separar «dónde vive» (carpeta de Drive) de «cómo lo veo» (metadatos de Arch). Los metadatos van en Drive, no en un servidor: `properties` en cada archivo o carpeta (`arch_fijado`, y más adelante `arch_tags`, `arch_estado`, `arch_entrega`) y la config en `arch-config.json` (`{ version: 2, colores: { idCarpeta: color } }`, se crea al elegir el primer color).

## Navegación (6 dic 2026)
- Menú: Inicio, Carpetas y, abajo, Ajustes. Se quitaron Módulos, Proyectos, Bandeja, siglas y el filtro «Enunciados y material».
- Carpetas = raíz como Drive (Mi unidad / Ordenadores / Compartido conmigo). Se entra carpeta a carpeta (`#/carpeta/<id>`), con migas de pan, color, fijar y lista/cuadrícula.
- Iconos: ilustraciones SVG propias por formato (Docs, Word, PDF, Hojas, Excel, Presentaciones, PowerPoint, imagen) y carpeta con color.
- Ya no se esconden los PDF ni imágenes fuera de DAW/Proyectos: se enseña todo como Drive, menos carpetas ocultas y `node_modules`.

## Hecho (5 dic 2026)
- Marca Arch: logo `icons/arch-logo.jpg` (original con fondo blanco). Dentro de la web se usa `icons/logo.png` y `favicon-64.png`, sin fondo; los iconos de instalar la PWA (`icon-*`, `apple-touch-icon`, `maskable`) mantienen el fondo blanco, paleta del logo, pie «Web hecha por Cristian Mazilu» (solo Cristian).
- Código partido en `js/datos`, `js/logica`, `js/ui`; `package.json` con `"type": "module"`; `node pruebas.js` en verde.
- Paleta `⌘K` (carpetas y archivos) y `/` para buscar.
- Sincronización incremental con la API `changes` (caché `arch-cache` en localStorage); sesión guardada en localStorage con aviso y renovación en un clic.
- Tipos nuevos: Hojas, Presentaciones, imágenes, accesos directos. Búsqueda dentro del contenido (`fullText contains`).
- Probado en navegador con datos falsos (escritorio, móvil, claro/oscuro). **Falta probar con la cuenta real**: entrar, carga completa (necesita el id de «Mi unidad», así que la primera vez relee todo), cambios incrementales, fijar, guardar colores.

## Decisiones
- Lo de repos de Git no se renombra ni se mueve (sí se puede fijar: no toca el contenido).
- No hay renovación de sesión 100 % silenciosa: Google exige un clic para abrir su ventana.
- Copia de seguridad del Archivador original: los archivos viejos están en la Papelera del Mac (`archivador-*.js`, `favicon-archivador.svg`).

## Pendiente (siguiente tanda)
- Bloque 3: etiquetas, estado (pendiente/en curso/entregado), fecha de entrega, colecciones virtuales, emparejar enunciado↔entrega.
- Bloque 4: selección múltiple, mover en lote, duplicados.

## Git
- Repo: https://github.com/cristianvalentinmazilu/Archivador (cuenta personal; en `gh` la activa por defecto es la del insti, `cristianvalentinmazilumoya`: hacer `gh auth switch` para subir y volver después).
- El ignore global `Icon?` también pilla la carpeta `icons/`: los iconos nuevos se añaden con `git add -f`.
