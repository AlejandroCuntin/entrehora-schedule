# Entrehora: ajustes y optimización

## Objetivo

Mantener Entrehora como una agenda local de Windows sencilla y entendible. Mejorar los ajustes, la fiabilidad y el rendimiento sin ampliar las funciones de planificación.

Los ajustes esenciales, las copias y la optimización del calendario están implementados. El estado de las comprobaciones y sus mediciones figura en `VALIDACION-AJUSTES.md`. Las opciones de la sección 3 siguen fuera de esta entrega.

## Criterios de producto

- Mostrar pocas opciones, con nombres claros y valores predeterminados útiles.
- Cada ajuste debe resolver una necesidad concreta y tener un efecto comprobable.
- Priorizar los ajustes esenciales. Los opcionales se evaluarán después, según su utilidad real.
- Mantener la identidad visual actual.
- Guardar automáticamente y comunicar los errores sin interrumpir innecesariamente.
- Aplicar las mejoras técnicas de rendimiento de forma automática, sin exigir al usuario configurar parámetros internos.
- No incorporar nuevas funciones de planificación dentro de este trabajo.

## 1. Corregir la base actual

| Hallazgo en el código | Trabajo previsto |
| --- | --- |
| El formulario puede volver a 60 minutos aunque se haya elegido otra duración predeterminada. | Aplicar la duración configurada en todas las formas de crear bloques, sin modificar la duración de bloques existentes. |
| Escribir el nombre guarda toda la agenda por cada pulsación. | Agrupar cambios consecutivos y asegurar el guardado pendiente al cerrar. |
| Las escrituras de disco son síncronas en el proceso principal. | Medir su impacto y preparar una cola de escritura asíncrona que conserve el orden y el guardado mediante archivo temporal. |
| La copia diaria conserva el primer guardado del día. | Definir una política que proteja también cambios recientes, manteniendo versiones recuperables. |
| El resumen descrito como posterior al encendido se calcula desde el arranque del programador de avisos. | Alinear el comportamiento y el texto de la opción. |
| Hay operaciones para abrir la carpeta de datos y probar avisos sin controles conectados en Ajustes. | Añadir accesos visibles. |
| El diálogo de creación impide el cierre habitual con Escape. | Revisar el cierre por teclado y la devolución del foco. |

### Base técnica de los ajustes

- Centralizar valores predeterminados, validación y normalización.
- Validar los cambios también en el proceso principal.
- Mantener compatibilidad con agendas y copias existentes.
- Definir migraciones si cambia el formato de los datos.
- Evitar que la interfaz indique éxito cuando el guardado o un cambio del sistema ha fallado.

## 2. Ajustes esenciales

Organizar Ajustes en secciones reconocibles. Mantener las opciones actuales que sean útiles y evitar duplicarlas.

### General

- **Al cerrar:** mantener Entrehora en la bandeja o salir completamente.
  - Explicar que los avisos necesitan que la aplicación siga funcionando.
- **Iniciar con Windows:** mantener el control actual y comprobar el resultado real.
- **Abrir en pantalla completa:** mantener el control actual.
- **Recordar tamaño y posición:** restaurar una ventana que siga siendo accesible si cambia el monitor.

### Apariencia

- **Tema:** claro, oscuro o sistema.
  - El modo sistema debe reaccionar a cambios de Windows.
- **Color de la aplicación:** conservar las paletas actuales.
- **Tamaño de la interfaz:** aclarar que el ajuste actual amplía toda la interfaz.
- Respetar automáticamente la preferencia del sistema para reducir animaciones.
- **Restablecer apariencia:** recuperar los valores predeterminados de esta sección.

### Calendario

- **Vista inicial:** conservar día, semana y mes.
- **Horario visible:** mantener el rango actual con validación clara.
- **Duración predeterminada:** hacer que se respete en todas las entradas de creación.
- **Días visibles:** semana completa o días seleccionados.
  - Ocultar un día solo afecta a la vista; sus datos y avisos siguen activos.
- **Intervalo al arrastrar:** 5, 10, 15 o 30 minutos.

### Avisos

- **Antelación:** conservar la opción actual.
- **Probar notificación:** enviar una notificación de prueba.
- **Sonido de notificaciones:** independiente del sonido del resumen al abrir.
- **Horario de silencio:** permitir franjas que crucen medianoche.
  - Definir qué ocurre con los avisos silenciados y explicarlo junto al control.
- **Resumen diario:** permitir elegir una hora y describir correctamente su funcionamiento.
- Mantener los controles actuales de resumen y sonido al abrir la aplicación.
- Mantener una política predeterminada clara de avisos pendientes al reanudar el equipo, agrupándolos para evitar una sucesión de notificaciones.

### Datos y copias

- Mostrar la fecha de la **última copia correcta** y cualquier error relevante.
- **Crear copia ahora**.
- **Abrir carpeta de datos**.
- Conservar **Exportar copia** e **Importar copia**.
- **Restaurar copia:** mostrar las copias disponibles, su fecha y un resumen antes de reemplazar la agenda.
- Crear una copia de protección antes de restaurar o realizar una limpieza masiva.
- Comunicar el estado del guardado y ofrecer reintento si falla.
- Mantener la limpieza de completadas con recuento previo y confirmación.
- **Restablecer ajustes:** recuperar preferencias sin borrar la agenda.

Las copias en el mismo disco ayudan a recuperar archivos dañados, pero no protegen ante la pérdida de ese disco. La exportación permite conservar una copia en otra ubicación.

### Ayuda

- Versión de Entrehora.
- Lista breve de atajos existentes.
- Ubicación de los datos.
- Exportación de diagnóstico técnico sin nombres, notas ni contenido de la agenda.

## 3. Ajustes opcionales, sujetos a revisión

Estas opciones no forman parte de la primera entrega. Solo se añadirán si su utilidad compensa la complejidad que introducen.

| Opción | Utilidad |
| --- | --- |
| Recuperar la última pantalla al abrir | Continuar donde se dejó la aplicación. |
| Densidad del calendario o altura de las horas | Ver más horario sin reducir la legibilidad del texto. |
| Primer día de la semana | Adaptar la presentación a la costumbre del usuario. |
| Mostrar u ocultar bloques completados | Reducir contenido visible cuando sea necesario. |
| Antelación de avisos por tipo de bloque | Diferenciar bloques normales, entregas y exámenes. |
| Retención de copias configurable | Elegir cuánto historial conservar. |
| Segunda ubicación de copias | Mantener una copia adicional en otro disco o carpeta. |
| Limpieza de completadas por antigüedad | Conservar el historial reciente. |

## 4. Plan de ejecución

### Fase 1. Fiabilidad y coherencia

- [x] Corregir la duración predeterminada.
- [x] Centralizar y validar ajustes.
- [x] Corregir textos que no describen el comportamiento real.
- [x] Revisar Escape, navegación por teclado y devolución del foco.
- [x] Definir el tratamiento de cambios pendientes y errores de guardado.
- [x] Recoger una medición inicial de rendimiento.

**Criterio de aceptación:** preferencias coherentes tras reiniciar, errores visibles y recuperación del guardado comprobada.

### Fase 2. Ajustes esenciales

- [x] Organizar las secciones sin duplicar opciones.
- [x] Implementar General, Apariencia y Calendario.
- [x] Completar los controles de Avisos.
- [x] Incorporar Ayuda.
- [x] Revisar cada texto para que explique el efecto del ajuste.

**Criterio de aceptación:** cada control produce su efecto, persiste tras reiniciar y funciona en el contexto correspondiente, incluida la bandeja.

### Fase 3. Copias y recuperación

- [x] Mostrar estado y fecha de las copias.
- [x] Añadir copia manual y acceso a la carpeta.
- [x] Implementar listado y restauración con vista previa.
- [x] Revisar la política de copias automáticas.
- [x] Proteger restauraciones y limpiezas.
- [x] Permitir restablecer ajustes sin borrar datos.

**Criterio de aceptación:** recuperar una agenda desde una copia válida y gestionar archivos dañados o fallos de escritura sin presentar un éxito falso.

### Fase 4. Optimización

- [x] Comparar el rendimiento con la medición inicial.
- [x] Optimizar guardado, calendario y segundo plano según los resultados.
- [x] Repetir las mediciones después de cada cambio relevante.
- [x] Comprobar que no aparecen regresiones de datos, avisos o interacción.

**Criterio de aceptación:** mejoras respaldadas por mediciones en condiciones equivalentes.

### Fase 5. Validación de entrega

- [x] Ejecutar las pruebas existentes y las nuevas pruebas necesarias.
- [x] Comprobar los recorridos completos de usuario.
- [x] Revisar temas, zoom y tamaños de ventana.
- [x] Comprobar que una actualización conserva agenda y preferencias.
- [x] Documentar resultados y limitaciones pendientes.

## 5. Optimización técnica

### Qué medir

- Tiempo de arranque hasta poder interactuar.
- Tiempo de reapertura desde la bandeja.
- Memoria total de los procesos de Electron.
- CPU con la ventana visible y en segundo plano.
- Tiempo de cambio entre semanas y meses.
- Respuesta de búsqueda y arrastre.
- Tiempo de guardado y número de escrituras.

Usar agendas de prueba pequeñas, medianas y grandes, con repeticiones y tareas vinculadas. Registrar equipo, tamaño de datos y condiciones de cada medición. Separar arranque en frío de reapertura.

No fijar promesas de mejora ni cifras de consumo antes de medir.

### Guardado

- Agrupar cambios consecutivos de texto.
- Evaluar el envío de cambios concretos en lugar de toda la agenda.
- Serializar las escrituras asíncronas para evitar sobrescrituras fuera de orden.
- Conservar el guardado mediante archivo temporal y reemplazo.
- Esperar a los cambios pendientes antes de cerrar o liberar la ventana.
- Coordinar cambios de agenda, preferencias y estado de avisos para no perder actualizaciones.
- Mantener visible y recuperable un fallo de escritura.

### Calendario e interfaz

- Indexar elementos por identificador, categoría y bloque cuando las mediciones lo justifiquen.
- Evitar recorrer toda la agenda repetidamente por cada día y bloque.
- Reutilizar cálculos del intervalo visible e invalidarlos al cambiar sus datos.
- Actualizar los elementos afectados sin reconstruir innecesariamente toda la vista.
- Separar lecturas y escrituras de medidas del DOM.
- Conservar foco y desplazamiento al actualizar.

### Segundo plano

- Conservar la liberación de la ventana oculta, ya implementada.
- Revisar la retención de objetos de notificaciones, actualmente de hasta siete días.
- Evaluar la programación del próximo aviso frente a la comprobación por minuto.
- Comprobar suspensión, reanudación, cambios de hora y cierre.
- Verificar que cualquier ahorro de recursos mantiene la entrega de avisos.

### Mantenimiento

- Extraer responsabilidades de `ui/app.js`: ajustes, persistencia, calendario e interacciones.
- Compartir valores predeterminados y validadores.
- Mantener una separación clara entre interfaz y operaciones del sistema.
- Refactorizar de forma gradual, conservando el comportamiento y verificándolo.

## 6. Comprobaciones necesarias

### Datos

- Guardar, reiniciar y recuperar los mismos datos.
- Cambiar varios ajustes rápidamente sin perder cambios.
- Cerrar con un guardado pendiente.
- Simular un fallo de escritura y reintentar.
- Importar una copia válida y rechazar una dañada.
- Recuperar desde una copia anterior si la más reciente está dañada.
- Restablecer ajustes conservando bloques, categorías y tareas.

### Avisos y ventana

- Probar una notificación y abrir su destino.
- Comprobar silencio, sonido y resumen diario.
- Reanudar el equipo sin duplicar avisos.
- Cerrar a bandeja y salir completamente según la opción elegida.
- Reabrir tras la liberación de la ventana.
- Restaurar la ventana tras un cambio de monitor.

### Interfaz

- Recorrer Ajustes con teclado.
- Abrir y cerrar diálogos, comprobando el foco.
- Verificar temas claro, oscuro y sistema.
- Revisar contraste, etiquetas y estados desactivados.
- Comprobar tamaños de interfaz y ventana sin controles inaccesibles.
- Mostrar estados de carga, vacío y error donde correspondan.

## Resultado medido

En la comparación alternada de dos ejecuciones por versión con 10.000 bloques, la navegación por el calendario pasó de 71,3 a 57,1 ms en mes, de 380,9 a 231,1 ms en semana y de 77,5 a 34,6 ms en día. La búsqueda de cinco consultas sobre 20.000 elementos bajó de 56,43 a 46,88 ms de mediana. La suite Node pasa 84 de 84 pruebas y la verificación de Electron completa, incluida la liberación y recreación de la ventana a los 60 segundos. Los detalles y las limitaciones están en `VALIDACION-AJUSTES.md`.

## Resultado esperado

Una agenda igual de sencilla de entender, con ajustes claros, datos recuperables y rendimiento comprobado. La primera entrega se centra en fiabilidad, ajustes esenciales y copias; las opciones adicionales quedan sujetas a una revisión de utilidad.
