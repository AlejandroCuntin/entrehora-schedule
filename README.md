<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/identidad/entrehora/marca-oscura.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/identidad/entrehora/marca-clara.svg" />
    <img src="assets/identidad/entrehora/marca-oscura.svg" alt="Entrehora" width="280" />
  </picture>
</p>

<p align="center">
  <strong>Tu semana en claro.</strong><br />
  Agenda semanal open source y <em>local-first</em> para Windows y móvil (PWA), con horario, tareas, categorías, notas y sincronización opcional PC ↔ móvil.
</p>

<p align="center">
  <a href="https://alejandrocuntin.github.io/entrehora-schedule/"><strong>Probar ahora en web / móvil →</strong></a>
  &nbsp;·&nbsp;
  <a href="#instalar-en-escritorio-windows">Instalar en Windows</a>
  &nbsp;·&nbsp;
  <a href="#sincronización-opcional-pc--móvil-supabase-gratis">Sincronizar PC ↔ Móvil</a>
  &nbsp;·&nbsp;
  <a href="LICENSE">Licencia MIT</a>
</p>

<p align="center">
  <img src="capturas/01-horario-semana.png" alt="Vista semanal de Entrehora" width="900" />
</p>

---

## Por qué Entrehora

Entrehora nace para organizar tu semana sin suscripciones, sin ruido visual y sin depender de la nube: tus datos viven en tu dispositivo, la app arranca al instante (también sin conexión) y solo sincroniza si tú decides conectar tu propio proyecto gratuito de Supabase.

### Qué incluye

- **Horario en Día, Semana y Mes**: crea, mueve y redimensiona bloques con precisión, repeticiones semanales o diarias, bloques de examen y autocompletado automático al pasar la hora.
- **Tareas con fecha límite**: organiza pendientes vinculados a bloques del horario o en tu bandeja general, con confirmación al completar y deshacer (`Ctrl + Z`).
- **Categorías personalizables**: paleta propia y colores personalizados, siglas rápidas y archivado por fecha.
- **Notas en Markdown ligero**: listas, casillas interactivas, secciones, separadores y tablas rápidas con guardado automático.
- **Avisos y notificación inicial configurables**: elige el rango de días de antelación, horario de silencio y si el aviso al abrir sale siempre, una vez al día, solo en una franja horaria o nunca.
- **App de escritorio (Windows) + PWA móvil instalable**: arranque instantáneo desde caché offline, interfaz adaptada al pulgar, tema oscuro/claro y paletas ámbar o azul.
- **Copias de seguridad locales**: copias diarias automáticas, copias manuales y exportación/importación en JSON.

---

## Probar en el móvil o navegador (en 10 segundos)

1. Abre **[alejandrocuntin.github.io/entrehora-schedule](https://alejandrocuntin.github.io/entrehora-schedule/)** desde Chrome (Android) o Safari (iOS).
2. Pulsa **Añadir a pantalla de inicio / Instalar aplicación**.
3. Funciona a pantalla completa y sin conexión desde el primer segundo.

---

## Instalar en escritorio (Windows)

Requisitos: [Node.js 20+](https://nodejs.org/).

```powershell
git clone https://github.com/AlejandroCuntin/entrehora-schedule.git
cd entrehora-schedule
npm ci
npm start
```

### Comandos útiles

| Comando | Descripción |
| :--- | :--- |
| `npm start` | Abre Entrehora en escritorio (Electron) |
| `npm test` | Ejecuta toda la suite de tests (lógica, persistencia, sincronización y Electron) |
| `npm run test:ui` | Comprueba la interfaz con una agenda temporal |

> **Nota en Windows**: al pulsar `X` la app puede quedar en la bandeja del sistema para seguir enviando avisos. Para reiniciar tras actualizar el código, haz clic derecho en el icono de la bandeja y elige **Salir de Entrehora**.

---

## Sincronización opcional PC ↔ Móvil (Supabase gratis)

Si quieres que los cambios del móvil aparezcan automáticamente en el ordenador (y viceversa), puedes conectar tu propia cuenta gratuita de [Supabase](https://supabase.com):

1. Crea un proyecto gratuito en **Supabase** y ejecuta este SQL en **SQL Editor**:

```sql
create table if not exists public.entrehora_sync (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.entrehora_sync enable row level security;

grant select, insert, update, delete on public.entrehora_sync to authenticated;

create policy "own_data" on public.entrehora_sync
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

2. En **Ajustes → Sincronización en la nube (PC ↔ Móvil)** introduce tu **Project URL**, tu **Anon Key**, correo y contraseña en ambos dispositivos.
3. Las credenciales se guardan únicamente en cada dispositivo y nunca salen en tus copias de seguridad.

---

## Contribuciones y licencia

¡Cualquier issue, idea o Pull Request es bienvenida!

Distribuido bajo licencia **[MIT](LICENSE)** © 2026 Alejandro Cuntín.
