# All-Emu

Frontend web para organizar y ejecutar juegos compatibles desde el navegador.

## Sistemas de la interfaz

- NES / Famicom
- Super Nintendo (SNES)
- Game Boy y Game Boy Color
- Game Boy Advance
- Nintendo 64
- Nintendo Wii (visible como pendiente; sin motor web compatible integrado)
- Nintendo GameCube (visible como pendiente; sin motor web compatible integrado)
- Nintendo DS
- Nintendo 3DS (Azahar mediante EmulatorJS; requiere hilos WebAssembly y aislamiento COOP/COEP)

## Funciones

- Carga de juegos individuales desde el dispositivo o arrastrándolos al reproductor.
- Reinicio y cierre de la sesión actual sin recargar la web.
- Identificador estable por juego para separar sus datos guardados.
- Importación de archivos ZIP locales, listado de juegos y búsqueda por nombre o consola.
- Carga opcional de un ZIP publicado junto a la web en la ruta games.zip.
- Extracción de cada juego del ZIP solo cuando se selecciona.
- Controles táctiles nativos de EmulatorJS adaptados a cada consola, incluido el stick analógico y la cruceta C de N64.
- Controles de teclado, mando físico, pantalla completa, volumen y estados mediante EmulatorJS. DS y 3DS usan el esquema de botones compatible con sus controles principales.
- Los archivos seleccionados se procesan localmente en el navegador.

## Ejecutar

Es una web estática. Abre index.html desde un servidor HTTP/HTTPS o activa GitHub Pages desde Settings → Pages → Deploy from a branch → main → /(root).

EmulatorJS se carga bajo demanda desde su CDN oficial. NES, SNES, GB, GBA, N64 y DS usan el canal stable. 3DS usa el canal nightly porque el núcleo Azahar todavía no aparece en el índice del canal stable; esa versión puede cambiar y ser menos estable. La primera carga requiere conexión a Internet. JSZip se descarga únicamente cuando se importa un ZIP. Para publicar una biblioteca fija, coloca el archivo con el nombre games.zip en la raíz del sitio y pulsa Cargar ZIP publicado.

## Requisito especial de Nintendo 3DS

El núcleo Azahar de EmulatorJS se carga desde nightly y requiere EJS_threads = true. EmulatorJS indica que los hilos necesitan SharedArrayBuffer, disponible cuando el servidor proporciona:

- Cross-Origin-Opener-Policy: same-origin
- Cross-Origin-Embedder-Policy: require-corp

Si el navegador no expone crossOriginIsolated y SharedArrayBuffer, All-Emu detiene el inicio de 3DS y muestra el motivo. Los demás sistemas no necesitan esa configuración especial.

## Límites de importación ZIP

- Tamaño máximo del ZIP: 512 MB.
- Tamaño máximo de un juego extraído: 512 MB.
- Máximo de 250 juegos listados por archivo.
- Solo se muestran extensiones reconocidas por los sistemas incluidos.
- No se extrae todo el archivo de golpe: cada juego se descomprime al seleccionarlo.

## Tecnologías

- HTML, CSS y JavaScript sin proceso de compilación.
- EmulatorJS para la emulación.
- JSZip para leer archivos ZIP en el navegador.

## Estado

La interfaz, carga local, importación ZIP, búsqueda en biblioteca, controles nativos, cierre y reinicio de sesiones, arrastrar y soltar, y comprobación previa del requisito de 3DS están implementados. Nintendo 64 ya está soportada mediante Mupen64Plus Next / Parallel-N64. Wii y GameCube se muestran como sistemas pendientes, pero no se pueden ejecutar todavía: EmulatorJS no proporciona un núcleo web Dolphin compatible. Aún hay que probar los juegos y los controles en navegadores y dispositivos reales. La compatibilidad depende del core, el archivo, el navegador y la potencia del dispositivo.