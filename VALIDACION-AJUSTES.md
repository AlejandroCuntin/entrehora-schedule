# Ajustes y optimización: estado de validación

Fecha: 7 de diciembre de 2026.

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
13. Reapertura solicitada durante un cierre a bandeja sin ocultar ni perder la navegación pedida.
14. Copias manuales serializadas con las escrituras, nombres sin colisión y menos enumeraciones de archivos.
15. Avisos que liberan sus listeners y eliminan caracteres incompatibles con el XML de Windows.
16. Búsqueda y vista de tareas con filtros previos, prefijos calculados una vez y completadas bajo demanda.
17. Calendario con lecturas de diseño agrupadas, subtareas por aparición y arrastre actualizado por fotograma.
18. Editores que conservan borradores, reflejan deshacer externo y no validan campos ocultos.

Se conserva el diseño existente para mantener una interfaz familiar. Los controles se agrupan por función y las opciones de planificación adicionales quedan fuera del alcance.

## Pruebas ejecutadas

- `npm test`: 84 pruebas correctas, incluidas las regresiones de editores ejecutadas en Electron.
- Se comprueban cambios recibidos durante un guardado, escrituras que devuelven `false`, cierres caducados y respuestas antiguas del listado de copias.
- La carga y restauración normalizan los ajustes antiguos antes de dibujar el calendario. Los bloques se conservan y los errores reales del puente de Electron se propagan.
- Se ejecutó Electron con datos temporales independientes de la agenda del usuario.
- `npm run test:ui -- --quick`: recorrido integrado aprobado, incluidas las cuatro combinaciones de tema y zoom, cierre con guardado pendiente, recuperación desde copia, arrastre, redimensionado, búsqueda y subtareas por aparición.
- La espera estricta de tamaño y zoom de Windows quedó resuelta leyendo juntos el viewport real y los límites nativos, sin reenviar el tamaño durante la comprobación.
- `npm run test:ui`: aprobado en Windows, incluida la espera de liberación de la ventana en bandeja durante 60 segundos y su recreación.
- Se verificaron creación con duración configurada, Escape real y devolución del foco.
- Se verificaron temas, paleta, tamaño, duración, días visibles y preferencias de ventana.
- Se verificaron silencio, resumen, sonido y envío de una notificación a Windows.
- Se verificaron creación, vista previa, restauración, exportación e importación de copias.
- Se verificaron limpieza protegida, deshacer y restablecimiento conservando los bloques.
- Se verificó el guardado aplazado antes del cierre a bandeja.
- Se verificó la liberación de la ventana a los 60 segundos y su recreación conservando los datos. Tras la liberación y un segundo de estabilización no aparecía un proceso Tab en las métricas.
- Se verificó el arrastre con una coordenada final distinta de los movimientos intermedios y que conserva la duración.
- Se verificó el redimensionado desde el borde inferior y que conserva la hora de inicio.
- Se verificó que una subtarea creada desde una aparición no aparece en otras fechas ni en la siguiente repetición semanal.
- Se verificó que deshacer retira una subtarea recién añadida.
- Se verificó que editar el nombre de una serie no altera su intervalo original y que cambiar sus días sí adopta la regla semanal.
- Se obtuvieron capturas de ambos temas y de la interfaz ampliada.
- En las etiquetas, descripciones y títulos de Ajustes medidos, el contraste mínimo fue 5,37:1 en claro y 5,39:1 en oscuro.
- Se comprobó una altura mínima aproximada de 44 px en los controles de Ajustes.

Los selectores de archivo y las confirmaciones nativas se sustituyen por respuestas controladas en la prueba automatizada. El inicio real con Windows, un cambio físico de monitor y una actualización mediante instalador requieren comprobación manual.

## Rendimiento medido

Mediana de siete navegaciones por vista, con 10.000 bloques sintéticos, mismo equipo y runtime Electron aislado con aceleración por hardware desactivada para la automatización. Se alternaron dos ejecuciones de la base (`caba79c`, antes de los últimos cambios de rendimiento) y dos de la versión final (`6d5e760`); la tabla usa la mediana de ambas ejecuciones.

| Vista | Base `caba79c` | Final `6d5e760` | Reducción |
| --- | --- | --- | --- |
| Mes | 71,3 ms | 57,1 ms | 20 % |
| Semana | 380,9 ms | 231,1 ms | 39 % |
| Día | 77,5 ms | 34,6 ms | 55 % |

El tiempo hasta tener los editores enlazados tras cargar la página bajó de 1.838 ms a 1.262 ms (31 % menos) en la misma comparación.

Son muestras locales tomadas con el mismo runtime y proceso de arranque, no una garantía de tiempos en otros equipos. La variación entre ejecuciones es apreciable, sobre todo en la vista de día, así que las cifras sirven para comprobar la dirección del cambio, no como medida exacta. No se afirma una reducción general del consumo de memoria. El benchmark registra también memoria y CPU por proceso.

### Tareas y búsqueda

Se añadió `npm run benchmark:views -- 20000` para comparar el agrupamiento actual con los filtros repetidos que usaba antes la vista de tareas. En una ejecución, agrupar 4.000 tareas enlazadas tomó 5,49 ms; los filtros repetidos por 500 bloques tomaron 157,15 ms y devolvieron el mismo recuento. La búsqueda de cinco consultas mostró medianas entre 161 y 336 ms por consulta en dos ejecuciones, con variación alta según carga y calentamiento. Es una medición sintética y local; no equivale a una garantía de respuesta en equipos distintos.

La búsqueda se dejó sin un índice persistente para evitar resultados obsoletos cuando se edita una agenda mutable. Se redujo la normalización repetida por cada palabra, manteniendo el orden y las coincidencias sin tildes.

En una comparación alternada de cinco consultas sobre 20.000 elementos, la búsqueda pasó de 56,43 ms a 46,88 ms de mediana, alrededor de un 17 % menos. Se calentó el proceso y ambas versiones devolvieron los mismos resultados. Las ejecuciones independientes del benchmark de vistas variaron de forma considerable y no se usan como comparación fiable.

## Correcciones finales

- La revisión paralela detectó cambios durante el vaciado al cerrar y edición concurrente durante una restauración. Se implementaron drenaje hasta la última revisión y bloqueo temporal de interacción durante operaciones de datos.
- Un cierre caducado ya no desbloquea el siguiente intento. Los gestos iniciados antes de una restauración no pueden aplicar cambios tardíos a la agenda nueva.
- Cerrar y reabrir el gestor de copias invalida consultas anteriores, para que una respuesta tardía no habilite una restauración incorrecta.
- Se corrigió un caso que podía dejar vacío el calendario: los ajustes antiguos sin `visibleDays` se normalizan también en la interfaz.
- La espera de tamaño y zoom de Windows ya no depende de una estimación intermedia: compara límites nativos, factor de zoom y viewport estabilizado. Las cuatro combinaciones medidas terminaron sin desbordamiento en Ajustes.
- Una notificación o una segunda instancia que solicita abrir durante un guardado lento invalida el cierre a bandeja pendiente. Al terminar el guardado se desbloquea la interfaz y la ventana permanece visible.
- Un fallo de permisos o de E/S al leer la agenda ya no se interpreta como corrupción ni provoca el renombrado del archivo.
- Las copias manuales comparten la cola de escritura, eligen un nombre libre y se pueden pedir durante otro guardado sin sobrescribirse.
- Un campo de nombre oculto deja de validarse, de modo que elegir una categoría con espacios en el campo libre no bloquea el formulario.
- El editor de un bloque distingue un borrador realmente editado del valor del modelo, así que deshacer fuera de la ficha no vuelve a guardar el nombre anterior.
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
