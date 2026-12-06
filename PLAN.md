# Entrehora

Agenda semanal de escritorio para Windows. La interfaz usa HTML, CSS y JavaScript en Electron. La agenda se guarda localmente, sin cuenta ni sincronización.

## Qué se puede hacer

| Pantalla | Funciones |
| --- | --- |
| **Horario** | Vistas Día, Semana y Mes. En Día y Semana cada hora ocupa 48 px antes de aplicar el tamaño de interfaz y la rueda avanza en pasos más cortos. Usa «Añadir al horario» (`Ctrl+N`) o arrastra sobre una franja. Puedes mover y redimensionar bloques, repetirlos cada semana y destacar entregas y exámenes. |
| **Detalle de un bloque** | La categoría se cambia en el desplegable. Solo los bloques sin categoría permiten editar el nombre directamente. Al eliminar una repetición puedes quitar solo la fecha seleccionada y recuperarla desde «Fechas omitidas». |
| **Organizar → Tareas** | «Hoy» reúne lo pendiente del día, la agenda y los próximos avisos. «Pendientes» separa la bandeja general de las tareas agrupadas por bloque. «Completadas» permite consultar o recuperar lo que ya marcaste como hecho. |
| **Organizar → Categorías** | Crea y edita el nombre, el color y las siglas de tus categorías. Puedes archivarlas, reactivarlas o eliminarlas con confirmación. |
| **Ajustes** | Apariencia, calendario, avisos, ventana, datos y ayuda. Incluye tema del sistema, tamaño de interfaz, días visibles, intervalo de arrastre, silencio, resumen diario, restauración de copias y diagnóstico técnico. |

«Buscar» dentro de Organizar (`Ctrl+F`) encuentra nombres, notas y categorías. Se puede filtrar por tipo y estado. `Ctrl+Z` deshace el último cambio que admite esa acción.

## Avisos y bandeja

Por defecto, cerrar la ventana deja Entrehora en la bandeja para que sigan llegando avisos. En Ajustes puedes elegir salir completamente al cerrar. También puedes usar «Salir de Entrehora» en la bandeja. El cierre espera a que se guarden los cambios; si falla, la ventana permanece abierta para reintentar. `F11` activa o desactiva la pantalla completa.

En Ajustes puedes configurar antelación, sonido, horario de silencio y hora del resumen diario, además del inicio con Windows. Los avisos de bloques correspondientes al horario de silencio se descartan; el resumen espera al final del silencio. El resumen al abrir la ventana es independiente: muestra entregas, exámenes y devoluciones pendientes dentro de la aplicación.

## Desarrollo y datos

```powershell
npm ci
npm start
npm test
npm run test:ui
npm run benchmark -- --items=10000
```

- `main/main.js` gestiona la ventana, los accesos directos y las operaciones IPC. `preload.cjs` expone el puente `window.renglon`.
- `main/store.js` y `main/agenda-data.js` guardan y validan la agenda, incluidas las copias antiguas. `main/scheduler.js`, `main/notifications.js` y `main/tray.js` se ocupan de los avisos y la bandeja.
- `ui/index.html` y `ui/app.js` reúnen la navegación y el calendario. Los módulos de `ui/` desarrollan las vistas y diálogos.
- `ui/settings.js` centraliza preferencias y validación. `ui/persistence.js` coordina los guardados pendientes; `ui/calendar-index.js` indexa el calendario. `ui/backup-settings.js` y `ui/help-settings.js` gestionan copias y ayuda.
- `assets/identidad/entrehora/` contiene la marca y los iconos. `npm run capturas` genera capturas de demostración en `capturas/`.

La carpeta de datos predeterminada es `%APPDATA%\Renglón\`. El nombre histórico y `renglon.json` se conservan para que una actualización encuentre la agenda anterior. La subcarpeta `copias` conserva 30 copias diarias actualizadas, hasta 48 versiones automáticas horarias, 20 copias manuales y 20 de protección. Las restauraciones, importaciones y limpiezas crean una copia previa. Desde Ajustes puedes consultar, crear, restaurar, exportar o importar copias. Para protegerte ante la pérdida del disco, exporta a otra ubicación.

`npm run test:ui` usa una agenda temporal y comprueba también la liberación de la ventana tras 60 segundos en segundo plano. `-- --quick` omite esa espera. El informe de pruebas y mediciones está en `VALIDACION-AJUSTES.md`.

El archivo de agenda contiene `things` (bloques y tareas), `subjects` (categorías), `settings` y el estado de los avisos. Las horas de inicio se guardan como minutos desde medianoche. Las tareas se vinculan mediante `blockId`; las fechas modificadas de una serie usan `seriesId`.
