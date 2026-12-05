# All-Emu

Frontend web para cargar juegos locales y emular sistemas Nintendo clásicos desde el navegador.

## Sistemas incluidos en la interfaz

- NES / Famicom
- Super Nintendo (SNES)
- Game Boy y Game Boy Color
- Game Boy Advance
- Nintendo 64
- Nintendo DS
- Nintendo 3DS (soporte experimental, depende del core disponible y del dispositivo)

## Ejecutar

Es una web estática: abre `index.html` desde un servidor HTTP/HTTPS o activa GitHub Pages desde **Settings → Pages → Deploy from a branch → main → /(root)**.

El motor se carga bajo demanda desde el CDN oficial de EmulatorJS. La primera carga requiere conexión a Internet. Los archivos seleccionados se mantienen en el navegador y no se envían a este repositorio.

## Estado actual

La interfaz, selección de consola, detección por extensión y carga local están implementadas. La emulación se delega a EmulatorJS y sus cores WebAssembly. La compatibilidad real depende del core, del formato del archivo, del navegador y de la potencia del equipo. En particular, 3DS es mucho más exigente que NES o GBA y puede no funcionar en móviles modestos.

No se incluyen juegos, firmware ni archivos BIOS. Utiliza únicamente archivos que tengas derecho a usar.

## Tecnologías

- HTML, CSS y JavaScript sin proceso de compilación.
- EmulatorJS (cargado desde `https://cdn.emulatorjs.org/stable/data/`).

## Próximos pasos

- Probar cada core en escritorio y Android.
- Añadir controles táctiles configurables y perfiles de mando.
- Guardado/carga de partidas y estados, cuando el core lo permita.
- Revisar la configuración específica de 3DS y los requisitos de aislamiento del navegador.
