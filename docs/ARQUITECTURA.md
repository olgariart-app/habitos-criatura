# Arquitectura

React + TypeScript + Vite, instalable como PWA. Dos sistemas separados (hábitos y juego) que
comparten solo la base de datos local, las fechas, la copia de seguridad y la PWA.

```
src/
  core/                 Lógica pura (sin pantalla, sin base de datos, sin 3D)
    types.ts            Tipos compartidos y lista de tablas de la copia
    backup/             Formato de la copia; original.ts lee las copias de habitos-jardin
    habits/             SISTEMA DE HÁBITOS: frecuencias, progreso, estadísticas, rachas
    game/               SISTEMA DE JUEGO (base reutilizable, sin mecánicas)
      navigation.ts     Rutas por una cuadrícula interna, rodeando obstáculos
      movement.ts       Movimiento continuo por una ruta
      camera.ts         Ajustes de la cámara oblicua
      daylight.ts       Luz de día según la hora
      catalog/          Fichas de datos (forma de un escenario, horario de luz)
  data/                 Base de datos (Dexie / IndexedDB «habitos-criatura»)
    game/               Datos del juego: gameRepo.ts (clave y valor) y autosave.ts
  game/                 VIDEOJUEGO, carga diferida
    index.ts            Única puerta de entrada: loadGameView() con import dinámico
    GameView.tsx        Pantalla provisional: aquí irá la criatura
    engine/             Lienzo 3D, carga de modelos GLB, luz y liberación de memoria
    camera/             Cámara con zoom y desplazamiento, y gestos
  ui/                   Pantallas de la app (Hábitos, Mi mundo, Evolución, Perfil)
  platform/             Compartir y abrir archivos, actualizaciones de la app instalada
```

`engine/`, `camera/` y la lógica de `core/game` se conservan del juego anterior y todavía no se
usan: no se descargan en la app publicada hasta que `GameView` los importe.

## Reglas (comprobadas por `tests/architecture.test.ts`)

- `core` no depende de la base de datos, la interfaz ni el navegador.
- `core/habits` y `core/game` no se importan entre sí.
- `src/game` y `data/game` no usan nada de los hábitos (todavía no hay integración). El punto
  de conexión previsto es `constancySummary()` en `core/habits/streaks.ts`.
- Three.js y React Three Fiber solo aparecen dentro de `src/game`.
- El resto de la app solo carga `src/game` con import dinámico.

## Datos

- Tablas de hábitos: `categories`, `habits`, `logs`, `settings`. Tabla del juego: `game` (vacía).
- Copia de seguridad: un único archivo con todas las tablas, estructura 1.
- Importar o restaurar es una sola transacción: si algo falla a mitad, no cambia nada.
- Cambios futuros: `version(2)` en `data/db.ts`, y `SCHEMA_VERSION` y `migrations` en
  `core/backup/format.ts`. Nunca se modifica una versión ya publicada.

## Convivencia con habitos-jardin

Las dos apps se publican en el mismo dominio y el navegador guarda los datos por dominio, no por
carpeta. Por eso ningún nombre coincide (`tests/independence.test.ts`):

| | habitos-jardin | esta app |
| --- | --- | --- |
| Carpeta publicada | `/habitos-jardin/` | `/habitos-criatura/` |
| Base de datos | `habitos-jardin` | `habitos-criatura` |
| Caché sin conexión | `workbox-precache…/habitos-jardin/` | `habitos-criatura-precache…` |
| Formato de la copia | `habitos-jardin-backup` | `habitos-criatura-backup` |
| Nombre e icono | Hábitos, brote | Criatura, huella |

Ninguna usa localStorage. Esta app sabe importar una copia de habitos-jardin (solo hábitos y
ajustes); la original rechaza las copias de esta.
