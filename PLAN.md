# Entrehora

Agenda semanal de escritorio para Windows. La interfaz usa HTML, CSS y JavaScript en Electron. La agenda se guarda localmente, sin cuenta ni sincronización.

## Qué se puede hacer

| Pantalla | Funciones |
| --- | --- |
| **Horario** | Vistas Día, Semana y Mes. En Día y Semana cada hora ocupa 48 px antes de aplicar el tamaño de texto y la rueda avanza en pasos más cortos. Usa «Añadir al horario» (`Ctrl+N`) o arrastra sobre una franja. Puedes mover y redimensionar bloques, repetirlos cada semana y destacar entregas y exámenes. |
| **Detalle de un bloque** | La categoría se cambia en el desplegable. Solo los bloques sin categoría permiten editar el nombre directamente. Al eliminar una repetición puedes quitar solo la fecha seleccionada y recuperarla desde «Fechas omitidas». |
| **Organizar → Tareas** | «Hoy» reúne lo pendiente del día, la agenda y los próximos avisos. «Pendientes» separa la bandeja general de las tareas agrupadas por bloque. «Completadas» permite consultar o recuperar lo que ya marcaste como hecho. |
| **Organizar → Categorías** | Crea y edita el nombre, el color y las siglas de tus categorías. Puedes archivarlas, reactivarlas o eliminarlas con confirmación. |
| **Ajustes** | Cambia el nombre, el tema, la paleta, el tamaño del texto, la vista inicial y el rango visible. Configura los avisos o gestiona las copias de seguridad. |

«Buscar» dentro de Organizar (`Ctrl+F`) encuentra nombres, notas y categorías. Se puede filtrar por tipo y estado. `Ctrl+Z` deshace el último cambio que admite esa acción.

## Avisos y bandeja

Cerrar la ventana deja Entrehora en la bandeja para que sigan llegando avisos. Para apagar el proceso, usa «Salir de Entrehora» en el menú de la bandeja. `F11` activa o desactiva la pantalla completa.

En Ajustes puedes configurar la antelación de los avisos de bloques con hora, activar el resumen de Windows y elegir si Entrehora inicia al iniciar sesión. El resumen al abrir la ventana es independiente: muestra entregas, exámenes y devoluciones pendientes dentro de la aplicación.

## Desarrollo y datos

```powershell
npm ci
npm start
npm test
```

- `main/main.js` gestiona la ventana, los accesos directos y las operaciones IPC. `preload.cjs` expone el puente `window.renglon`.
- `main/store.js` y `main/agenda-data.js` guardan y validan la agenda, incluidas las copias antiguas. `main/scheduler.js`, `main/notifications.js` y `main/tray.js` se ocupan de los avisos y la bandeja.
- `ui/index.html` y `ui/app.js` reúnen la navegación y el calendario. Los módulos de `ui/` desarrollan las vistas y diálogos.
- `assets/identidad/entrehora/` contiene la marca y los iconos. `npm run capturas` genera capturas de demostración en `capturas/`.

La carpeta de datos predeterminada es `%APPDATA%\Renglón\`. El nombre histórico y `renglon.json` se conservan para que una actualización encuentre la agenda anterior. Las copias automáticas y las copias previas a una importación se guardan en la subcarpeta `copias`. Desde Ajustes se puede abrir esa carpeta, exportar la agenda o importar una copia JSON.

El archivo de agenda contiene `things` (bloques y tareas), `subjects` (categorías), `settings` y el estado de los avisos. Las horas de inicio se guardan como minutos desde medianoche. Las tareas se vinculan mediante `blockId`; las fechas modificadas de una serie usan `seriesId`.
