# Arquitectura

React + TypeScript + Vite, instalable como PWA. Dos sistemas separados (hábitos y juego) que
comparten solo la base de datos local, las fechas, la copia de seguridad y la PWA.

```
src/
  core/                 Lógica pura (sin pantalla, sin base de datos, sin 3D)
    types.ts            Tipos compartidos y lista de tablas de la copia
    backup/             Formato de la copia; original.ts lee las copias de habitos-jardin
    habits/             SISTEMA DE HÁBITOS: frecuencias, progreso, estadísticas, rachas
    game/               SISTEMA DE JUEGO
      config/           Valores para equilibrar: economía, bienestar y comportamiento
      catalog/          Fichas de datos: especies, productos y horario de luz
      wallet.ts         Créditos, experiencia y grados
      shop.ts           Reglas de compra e inventario
      wellbeing.ts      Bienestar según la última comida
      pets.ts           Ficha de un animal, colección y quién está en la sala
      room.ts           Habitación: medidas, estilo y colocación válida de objetos
      petSim.ts         COMPORTAMIENTO: qué hace cada mascota, por dónde va, pelotas y comida
      strollSim.ts      PASEO: quién va delante, quién acompaña, qué hay cerca (datos en catalog/neighbourhood.ts)
      navigation.ts     Rutas por una cuadrícula interna, rodeando obstáculos
      movement.ts       Movimiento continuo por una ruta
      sessions.ts       Actividades compartidas (temporizador y respiración)
      walks.ts          Paseos y fuente de pasos intercambiable (hoy, ninguna)
      view.ts           Contrato entre la interfaz y la escena 3D
    rewards/            Única lógica que une hábitos y economía (cumplimientos y extras de cada periodo)
  data/                 Base de datos (Dexie / IndexedDB «habitos-criatura»)
    game/               Datos del juego: gameRepo (clave y valor), walletRepo, worldRepo
    rewards/            Sincroniza los cumplimientos con las recompensas
  game/                 ESCENA 3D, carga diferida
    index.ts            Única puerta de entrada: loadGameView() con import dinámico
    GameView.tsx        Une React con la escena
    StrollView.tsx      Lo mismo para el paseo (scene/strollScene.ts y scene/strollInput.ts)
    scene/              Escena, cámara a la altura de la mascota, gestos y destellos
    models/             Modelos provisionales: mascotas, accesorios, muebles y habitación
    engine/             Lienzo 3D, carga de modelos GLB, luz y liberación de memoria
  ui/                   Pantallas de la app (Hábitos, Mi mundo, Evolución, Perfil)
    world/              Paneles y controles de Mi mundo
  platform/             Compartir y abrir archivos, actualizaciones de la app instalada
```

## Cambiar los modelos 3D

Las mascotas guardadas solo dicen su especie, variedad y accesorios. Para poner modelos
definitivos basta con otra función en `PET_MODELS` (`models/petModels.ts`) que rellene el mismo
esqueleto `PetModel`; las animaciones y los accesorios funcionan igual y no se pierde nada.
`engine/assets.ts` ya carga archivos GLB. Lo mismo vale para los muebles (`models/furniture.ts`).

Las miniaturas de la tienda (`public/items`) salen de esos modelos con `tools/thumbnails.mjs`.

## Reglas (comprobadas por `tests/architecture.test.ts`)

- `core` no depende de la base de datos, la interfaz ni el navegador.
- `core/habits` y `core/game` no se importan entre sí.
- `src/game` y `data/game` no usan nada de los hábitos. Solo `core/rewards` y `data/rewards` unen los
  dos sistemas, y leen los hábitos sin modificarlos.
- Three.js y React Three Fiber solo aparecen dentro de `src/game`.
- El resto de la app solo carga `src/game` con import dinámico.

## Datos

- Tablas de hábitos: `categories`, `habits`, `logs`, `settings`. Tabla del juego: `game`
  (clave y valor), con créditos, mascotas, inventario, habitación, actividades y paseos.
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
