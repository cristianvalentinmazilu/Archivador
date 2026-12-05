# Arch (antes «Archivador»)

PWA en JS sin frameworks ni backend (módulos ES) que ordena los documentos de Google Drive por módulo (DAW) y proyecto. Se publica en GitHub Pages. Textos de la app en español. Ver `README.md` para la estructura de archivos.

## Idea
Separar «dónde vive» (carpeta de Drive) de «cómo lo veo» (metadatos de Arch). Los metadatos van en Drive, no en un servidor: `properties` en cada archivo (`arch_fijado`, y más adelante `arch_tags`, `arch_estado`, `arch_entrega`) y la config en `arch-config.json` (se crea al guardar en Ajustes).

## Hecho (5 dic 2026)
- Marca Arch: logo `icons/arch-logo.jpg` (original con fondo blanco). Dentro de la web se usa `icons/logo.png` y `favicon-64.png`, sin fondo; los iconos de instalar la PWA (`icon-*`, `apple-touch-icon`, `maskable`) mantienen el fondo blanco, paleta del logo, pie «Web hecha por Cristian Mazilu» (solo Cristian).
- Código partido en `js/datos`, `js/logica`, `js/ui`; `package.json` con `"type": "module"`; `node pruebas.js` en verde.
- Navegación: Inicio (fijados, esta semana, accesos a módulos), Módulos, Proyectos, vista de módulo por subcarpeta (lista/cuadrícula), Bandeja, Ajustes (siglas y colores), paleta `⌘K`, `/` para buscar.
- Sincronización incremental con la API `changes` (caché `arch-cache` en localStorage); sesión guardada en localStorage con aviso y renovación en un clic.
- Tipos nuevos: Hojas, Presentaciones, imágenes (filtro apagado por defecto), accesos directos. Búsqueda dentro del contenido (`fullText contains`).
- Probado en navegador con datos falsos (escritorio, móvil, claro/oscuro). **Falta probar con la cuenta real**: entrar, carga completa, cambios incrementales, fijar, guardar Ajustes.

## Decisiones
- Lo de repos de Git no se renombra ni se mueve (sí se puede fijar: no toca el contenido).
- PDF e imágenes de fuera de DAW/Proyectos nunca salen (pueden ser personales).
- No hay renovación de sesión 100 % silenciosa: Google exige un clic para abrir su ventana.
- Copia de seguridad del Archivador original: los archivos viejos están en la Papelera del Mac (`archivador-*.js`, `favicon-archivador.svg`).

## Pendiente (siguiente tanda)
- Bloque 3: etiquetas, estado (pendiente/en curso/entregado), fecha de entrega, colecciones virtuales, emparejar enunciado↔entrega.
- Bloque 4: asistente de nombres «SIGLA - nombre» en lote, selección múltiple, duplicados.

## Git
- Repo: https://github.com/cristianvalentinmazilu/Archivador (cuenta personal; en `gh` la activa por defecto es la del insti, `cristianvalentinmazilumoya`: hacer `gh auth switch` para subir y volver después).
- El ignore global `Icon?` también pilla la carpeta `icons/`: los iconos nuevos se añaden con `git add -f`.
