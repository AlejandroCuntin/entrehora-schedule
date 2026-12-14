Agenda semanal de escritorio para Windows y versión móvil instalable (PWA), local-first con sincronización opcional en la nube (PC ↔ Móvil).

## Desarrollo

```powershell
npm ci
npm start
npm test
```

## Versión móvil (PWA) y sincronización con Supabase

Entrehora funciona también como aplicación web instalable desde cualquier navegador móvil (con modo offline mediante Service Worker) y se sincroniza automáticamente entre dispositivos usando un proyecto gratuito de **Supabase**.

1. Crea un proyecto en [supabase.com](https://supabase.com) y ejecuta en **SQL Editor**:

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

2. En **Ajustes → Sincronización en la nube (PC ↔ Móvil)** introduce tu Project URL, Anon Key, correo y contraseña en ambos dispositivos. Las credenciales se guardan únicamente en cada dispositivo.

## Documentación adicional

- [Funciones y funcionamiento](PLAN.md)
- [Plan de ajustes y optimización](PLAN-AJUSTES-Y-OPTIMIZACION.md)
- [Validación y mediciones](VALIDACION-AJUSTES.md)

Para comprobar la interfaz con una agenda temporal: `npm run test:ui`.

Después de actualizar el código, elige **Salir de Entrehora** en la bandeja de Windows y vuelve a abrir la aplicación. La X puede mantener el proceso anterior en segundo plano.
