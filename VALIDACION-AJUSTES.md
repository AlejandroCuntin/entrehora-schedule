# Ajustes y optimización: estado de validación

Fecha: 6 de diciembre de 2026.

## Trabajo implementado

1. Valores predeterminados y validación compartida de ajustes.
2. Duración predeterminada coherente y cierre del editor con Escape.
3. Cola de guardado asíncrona, reintento y protección al cerrar.
4. Cierre configurable y recuperación de tamaño y posición de ventana.
5. Tema del sistema, restablecimiento de apariencia y accesibilidad.
6. Días visibles y pasos de arrastre configurables.
7. Silencio, sonido, resumen diario y prueba de notificaciones.
8. Copias recientes, vista previa y restauración protegida.
9. Limpieza con copia previa y restablecimiento de preferencias.
10. Ayuda, atajos y diagnóstico sin contenido personal.
11. Índices del calendario y reducción de recálculos de diseño.
12. Correcciones de concurrencia, pruebas de integración y revisión visual.

Se conserva el diseño existente para mantener una interfaz familiar. Los controles se agrupan por función y las opciones de planificación adicionales quedan fuera del alcance.

## Pruebas ejecutadas

- `npm test`: 56 pruebas correctas tras la revisión de concurrencia y compatibilidad.
- Se comprueban cambios recibidos durante un guardado, escrituras que devuelven `false`, cierres caducados y respuestas antiguas del listado de copias.
- La carga y restauración normalizan los ajustes antiguos antes de dibujar el calendario. Los bloques se conservan y los errores reales del puente de Electron se propagan.
- Se ejecutó Electron con datos temporales independientes de la agenda del usuario.
- `npm run test:ui -- --quick`: recorrido integrado aprobado, incluidas las cuatro combinaciones de tema y zoom, cierre con guardado pendiente y recuperación desde copia.
- `npm run test:ui`: aprobado por segunda ejecución en Windows, incluida la espera de liberación de la ventana en bandeja durante 60 segundos y su recreación.
- Se verificaron creación con duración configurada, Escape real y devolución del foco.
- Se verificaron temas, paleta, tamaño, duración, días visibles y preferencias de ventana.
- Se verificaron silencio, resumen, sonido y envío de una notificación a Windows.
- Se verificaron creación, vista previa, restauración, exportación e importación de copias.
- Se verificaron limpieza protegida, deshacer y restablecimiento conservando los bloques.
- Se verificó el guardado aplazado antes del cierre a bandeja.
- Se verificó la liberación de la ventana a los 60 segundos y su recreación conservando los datos. Tras la liberación y un segundo de estabilización no aparecía un proceso Tab en las métricas.
- Se obtuvieron capturas de ambos temas y de la interfaz ampliada.
- En las etiquetas, descripciones y títulos de Ajustes medidos, el contraste mínimo fue 5,37:1 en claro y 5,39:1 en oscuro.
- Se comprobó una altura mínima aproximada de 44 px en los controles de Ajustes.

Los selectores de archivo y las confirmaciones nativas se sustituyen por respuestas controladas en la prueba automatizada. El inicio real con Windows, un cambio físico de monitor y una actualización mediante instalador requieren comprobación manual.

## Rendimiento medido

Mediana de siete navegaciones por vista, con datos sintéticos, mismo equipo y runtime Electron aislado con aceleración por hardware desactivada para la automatización.

| Elementos | Vista | Antes del índice | Después del índice |
| --- | --- | --- | --- |
| 1.000 | Mes | 49,0 ms | 25,7 ms |
| 1.000 | Semana | 69,3 ms | 45,8 ms |
| 1.000 | Día | 15,9 ms | 9,5 ms |
| 10.000 | Mes | 283,7 ms | 86,1 ms |
| 10.000 | Semana | 881,2 ms | 162,5 ms |
| 10.000 | Día | 134,6 ms | 63,9 ms |

Son muestras locales, no una garantía de tiempos en otros equipos. No se afirma una reducción general del consumo de memoria. El benchmark registra también memoria y CPU por proceso.

### Tareas y búsqueda

Se añadió `npm run benchmark:views -- 20000` para comparar el agrupamiento actual con los filtros repetidos que usaba antes la vista de tareas. En una ejecución, agrupar 4.000 tareas enlazadas tomó 5,49 ms; los filtros repetidos por 500 bloques tomaron 157,15 ms y devolvieron el mismo recuento. La búsqueda de cinco consultas mostró medianas entre 161 y 336 ms por consulta en dos ejecuciones, con variación alta según carga y calentamiento. Es una medición sintética y local; no equivale a una garantía de respuesta en equipos distintos.

La búsqueda se dejó sin un índice persistente para evitar resultados obsoletos cuando se edita una agenda mutable. Se redujo la normalización repetida por cada palabra, manteniendo el orden y las coincidencias sin tildes.

## Correcciones finales

- La revisión paralela detectó cambios durante el vaciado al cerrar y edición concurrente durante una restauración. Se implementaron drenaje hasta la última revisión y bloqueo temporal de interacción durante operaciones de datos.
- Un cierre caducado ya no desbloquea el siguiente intento. Los gestos iniciados antes de una restauración no pueden aplicar cambios tardíos a la agenda nueva.
- Cerrar y reabrir el gestor de copias invalida consultas anteriores, para que una respuesta tardía no habilite una restauración incorrecta.
- Se corrigió un caso que podía dejar vacío el calendario: los ajustes antiguos sin `visibleDays` se normalizan también en la interfaz.
- La última ejecución de `npm run test:ui` pasó los controles funcionales, pero falló en la espera estricta de tamaño/zoom de la ventana: «La ventana no terminó de aplicar tamaño o zoom».
- Las ejecuciones anteriores comprobaron ausencia de desbordamiento en vistas estrechas, pero algunas lecturas se tomaron antes de que Windows terminase de aplicar el tamaño. Se endureció la sincronización del test y falta resolver esa espera.
- La captura visual opcional depende del compositor de Windows; la prueba funcional no depende de ella. Si se usa `--screenshots`, se revisan de manera independiente.

La aplicación principal que ya estaba abierta puede conservar código antiguo en la bandeja. Después de actualizar, usa «Salir de Entrehora» desde la bandeja y vuelve a abrirla; la agenda permanece en disco.

## Comandos

```powershell
npm test
npm run test:ui
npm run test:ui -- --quick
npm run test:ui -- --quick --screenshots
npm run benchmark -- --items=10000
```

La prueba completa espera la liberación real de la ventana oculta; `--quick` omite esa espera. Los informes y capturas se guardan en subcarpetas temporales `entrehora-verify-*` dentro de `%LOCALAPPDATA%\Temp\opencode`.
