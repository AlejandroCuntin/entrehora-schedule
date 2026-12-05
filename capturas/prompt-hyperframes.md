# Brief para HyperFrames · vídeo de Entrehora

Pega este mensaje completo en Claude Code, dentro de este repositorio. Trabaja solo con lo que hay en `capturas/`; no modifiques `ui/`, `main/` ni los datos de la app.

---

## Encargo

Monta un vídeo de presentación de **Entrehora**, una agenda de escritorio para organizar el horario universitario, las tareas y las entregas.

- **Formato:** 1920 × 1080, 16:9, 30 fps, H.264 (`yuv420p`, CRF 18, `+faststart`).
- **Duración:** 43,5 s (puede variar ±2 s si una escena lo pide).
- **Idioma:** todo el texto en pantalla en español de España, con tildes correctas.
- **Voz en off:** no. Solo texto en pantalla y, opcionalmente, música ambiental muy discreta.
- **Herramienta:** usa la skill `hyperframes` (HTML → vídeo). Nada de plantillas de terceros.

Las doce capturas de `capturas/` son las **únicas imágenes** del vídeo. No recreated la interfaz, no inventes pantallas, no añadas cursores ni ventanas de sistema: las capturas ya vienen sin marco de Windows.

## Dirección de arte

La app es oscura, sobria y cálida. El vídeo debe sentirse como una herramienta de escritorio bien hecha, no como un anuncio de móvil.

| Uso | Color |
| --- | --- |
| Fondo | `#0e0e10` |
| Superficie / tarjeta | `#151517` |
| Elevada | `#1c1c1f` |
| Texto principal | `#ededee` |
| Texto secundario | `#a1a1a8` |
| Acento ámbar | `#d6b66f` |
| Acento cálido secundario | `#d4965a` |
| Línea / borde | `#26262a` |

- **Tipografía:** Segoe UI Variable (fallback: Segoe UI, system-ui). Títulos en 600, cuerpo en 400. Sin serifas, sin tipografías decorativas.
- **Tono:** limpio, con aire, mucho negro. Nada de degradados morados, partículas, luces neón ni emojis.
- **Textura:** un viñeteado suave (`radial-gradient`) y, si acaso, un grano del 2 %; nunca ruido visible sobre el texto.

## Cómo se presentan las capturas

Cada captura ocupa el plano completo, sin recortar la interfaz:

1. Fondo `#0e0e10`.
2. La captura, a 100 % de escala, con un borde de 1 px `#26262a`, radio 14 px y sombra `0 40px 120px rgba(0,0,0,.55)`. Un margen de 48 px alrededor como máximo.
3. Movimiento lento y constante: `scale` de 1.00 → 1.06 durante la escena, centrado en la zona que importa (nunca en el borde). Sin rebotes.
4. Entrada y salida con fundido de 0.4 s; el movimiento no se detiene en el corte.
5. Sobre la captura, un degradado inferior para que el texto respire:
   `linear-gradient(to top, #0e0e10 0%, rgba(14,14,16,.92) 26%, rgba(14,14,16,0) 62%)`.

**Texto en pantalla** (abajo a la izquierda, 96 px de margen):

- Antetítulo: 18 px, mayúsculas, `letter-spacing: .18em`, `#d6b66f`.
- Titular: 52 px / 1.05, peso 600, `#ededee`, máximo 900 px de ancho.
- Apoyo: 24 px / 1.35, `#a1a1a8`, máximo 760 px.
- Aparece 0.25 s después del corte, con un desplazamiento de 12 px hacia arriba y opacidad 0 → 1 en 0.5 s.

En las escenas con diálogo (08, 09, 10, 11) el texto va **arriba a la izquierda**, para no tapar el diálogo.

## Guion

| # | Tiempo | Captura | Antetítulo | Titular | Apoyo |
| --- | --- | --- | --- | --- | --- |
| 1 | 0.0–3.0 | — | Agenda universitaria | Tu semana, en orden | Horario, tareas y entregas en un solo sitio. |
| 2 | 3.0–7.5 | `01-horario-semana.png` | Horario | Todo el cuatrimestre, de un vistazo | Cada asignatura con su color, su hora y sus tareas. |
| 3 | 7.5–10.5 | `02-horario-dia.png` | Horario · Día | El día, hora a hora | Lo que toca ahora, sin ruido alrededor. |
| 4 | 10.5–13.5 | `03-horario-mes.png` | Horario · Mes | Y el mes entero | Entregas y exámenes donde corresponde. |
| 5 | 13.5–17.0 | `04-organizar-hoy.png` | Tareas · Hoy | Lo de hoy, primero | En curso, avisos próximos y tareas pendientes. |
| 6 | 17.0–20.0 | `05-organizar-tareas.png` | Organizar · Tareas | Nada se pierde | Tareas por bloque o en la bandeja general. |
| 7 | 20.0–23.0 | `06-organizar-categorias.png` | Organizar · Categorías | Cada asignatura, su color | Ocho categorías para leer la semana de un vistazo. |
| 8 | 23.0–27.0 | `08-nuevo-bloque.png` | Añadir al horario | Un bloque nuevo en segundos | Título, horas, días y categoría. |
| 9 | 27.0–31.0 | `09-detalle-bloque.png` | Detalle del bloque | Dentro de cada bloque | Subtareas, tipo y categoría, sin salir del horario. |
| 10 | 31.0–34.5 | `10-resumen-del-dia.png` | Al abrir el PC | Un resumen al empezar | Lo que vence pronto, apenas enciendes el ordenador. |
| 11 | 34.5–37.5 | `11-buscar.png` | Buscar | Encuentra cualquier cosa | Por nombre, nota o actividad. |
| 12 | 37.5–40.5 | `07-ajustes.png` | Ajustes | A tu manera | Tema, tamaño de texto y avisos. |
| 13 | 40.5–43.5 | — | Entrehora | Tu semana, en orden | Hecho para estudiar mejor. |

### Escena 1 · entrada

Fondo `#0e0e10` con el logotipo de la app centrado (puedes extraerlo de la esquina superior izquierda de cualquier captura, o escribirlo con la misma tipografía y el mismo icono de tres barras ámbar). El titular entra con un fundido de 0.6 s y una escala de 0.98 → 1. Sin música ni efectos.

### Escena 13 · cierre

Mismo fondo. El logotipo y «Tu semana, en orden» se quedan fijos 2 s; el vídeo termina con un fundido a negro de 0.6 s. No añadas botones, tiendas ni redes sociales.

## Transiciones

- Por defecto: **fundido cruzado de 0.4 s** entre capturas, con el movimiento de escala ya en marcha.
- Entre la escena 1 y la 2: barrido de opacidad más lento (0.6 s) para entrar en la app.
- Entre grupos (Horario → Organizar → Diálogos → Ajustes): fundido a negro de 0.35 s y vuelta.
- Prohibido: wipes diagonales, glitches, zoom brusco, transiciones con rebote.

## Sonido

- Sin voz en off.
- Si añades música, que sea un ambiente instrumental muy tenue (–24 LUFS), sin percusión marcada ni subidas. Debe poder quitarse sin que el vídeo pierda sentido.
- Ningún efecto de sonido de clic, «whoosh» ni notificación.

## Entrega

1. Proyecto HyperFrames editable dentro de la carpeta del repo (por ejemplo `video/`), con las capturas referenciadas desde `capturas/`.
2. Render final: `video/entrehora-demo.mp4` — 1920 × 1080, 30 fps, H.264, `yuv420p`, `+faststart`, ~43,5 s.
3. Fotograma de portada: `video/entrehora-poster.png` (1920 × 1080), tomado del inicio de la escena 2.

## Comprobación antes de dar por terminado

- [ ] Cada captura se lee con nitidez: ningún texto de la interfaz cortado por el encuadre ni tapado por el rótulo.
- [ ] No hay fotogramas negros entre escenas, ni saltos de escala, ni el cursor del ratón.
- [ ] Los diálogos (08–11) llevan el rótulo arriba y no pierden el botón principal.
- [ ] Todos los textos llevan tildes y signos correctos; ni una sola errata.
- [ ] El vídeo dura 43,5 s ± 2 s y el audio, si existe, no satura.
- [ ] La paleta se mantiene: negro `#0e0e10`, texto `#ededee`, ámbar `#d6b66f`. Nada de azules eléctricos.
