# Capturas de Entrehora

Once capturas de la app para montar un vídeo.
Todas son **PNG de 1920 × 1080** (16:9, sRGB), generadas con datos de demostración.

- Fecha de captura: **viernes, 4 de diciembre de 2026**
- Perfil de demo: nombre «Alejandro», tema oscuro, paleta ámbar, horario 08:00–19:30
- Los datos reales de `%APPDATA%\Renglón` **no se tocan**: la captura usa un perfil temporal aislado y un guion de datos propio.

## Archivos

| Archivo | Ventana / vista | Qué se ve |
| --- | --- | --- |
| `01-horario-semana.png` | Horario · Semana | Semana completa con bloques por asignatura, tareas dentro de los bloques y la línea de la hora actual. |
| `02-horario-dia.png` | Horario · Día | El día de hoy en una sola columna, con las tareas de cada bloque desplegadas. |
| `03-horario-mes.png` | Horario · Mes | Vista mensual con entregas, exámenes y bloques recurrentes. |
| `04-organizar-hoy.png` | Tareas · Hoy | Agenda del día, entregas y exámenes próximos y tareas pendientes. |
| `05-organizar-tareas.png` | Organizar · Tareas | Tareas organizadas por bloque y bandeja general. |
| `06-organizar-categorias.png` | Organizar · Categorías | Categorías activas con color, siglas y recuento de uso. |
| `07-ajustes.png` | Ajustes | Aspecto, tamaño de texto, vista de arranque, horario visible, notificaciones y copias de seguridad. |
| `08-nuevo-bloque.png` | Diálogo «Añadir al horario» | Formulario de bloque nuevo relleno: título, categoría, hora, duración y repetición. |
| `09-detalle-bloque.png` | Diálogo de bloque | Detalle de un bloque con subtareas, tipo y categoría. |
| `10-resumen-del-dia.png` | Aviso de apertura | Resumen «Buenas tardes, Alejandro» con lo que vence pronto. |
| `11-buscar.png` | Diálogo «Buscar en tu agenda» | Búsqueda por texto con resultados de bloques y tareas. |

`_capturas.json` guarda el manifiesto técnico (fecha, viewport y tamaño de cada archivo).

## Cómo regenerarlas

```powershell
npm run capturas
```

El script `tools/capturar-ventanas.ps1` lanza Electron con `tools/capturar-ventanas.mjs`,
que carga la interfaz real (`ui/index.html` + `preload.cjs`) con IPC simulado y datos de demo.
La ventana de captura usa un tamaño fijo de 1920 × 1080; el diseño se
mantiene a 1536 × 864 CSS para que el texto salga grande y nítido.

> Nota: este paquete de Electron trae una app empaquetada en
> `node_modules/electron/dist/resources/app` que tiene prioridad sobre el script.
> El lanzador la aparta mientras dura la captura y la restaura siempre al terminar.

## Para el vídeo

El guion listo para pegar en Claude Code está en [`prompt-hyperframes.md`](prompt-hyperframes.md).
