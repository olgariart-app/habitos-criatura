# Economía: cómo se ganan los créditos (desde la versión 0.9)

Todos los valores están en `src/core/game/config/economy.ts`. Los cálculos, en `core/game/wallet.ts`,
`core/rewards/completions.ts` y `core/rewards/periods.ts`. Ninguno modifica los hábitos.

## Qué fallaba

Con las reglas anteriores (5 a 50 créditos por vez, sin límite) una rutina normal de seis hábitos daba
unos 2.000 créditos al mes y diez hábitos medios, casi 5.000. Todo el catálogo cuesta unos 9.000: se
podía comprar entero en dos meses, y sumar hábitos sencillos era la forma más rápida de conseguirlo.

## Fórmula de cada vez que se completa un hábito

`dificultad × frecuencia × (1 + constancia)`, dentro del límite del día.

| Dificultad | Muy fácil | Fácil | Media | Difícil | Muy difícil |
| --- | --- | --- | --- | --- | --- |
| Antes | 5 | 10 | 20 | 35 | 50 |
| Ahora | 2 | 4 | 7 | 12 | 18 |

| Frecuencia | Cada día | 4 o 5 por semana | 2 o 3 por semana | 1 por semana | 2 o 3 al mes | 1 al mes |
| --- | --- | --- | --- | --- | --- | --- |
| Multiplica por | 1 | 1,15 | 1,35 | 1,7 | 2,2 | 3 |

| Constancia (seguidas) | 7 días, 3 semanas o 2 meses | 21 días, 8 semanas o 4 meses | 60 días, 16 semanas u 8 meses |
| --- | --- | --- | --- |
| Extra | +10 % | +20 % | +30 % |

- **Límite del día:** los primeros 30 créditos cuentan enteros; a partir de ahí la mitad, hasta 45.
- La experiencia por dificultad (5, 10, 20, 35, 50) y los grados no cambian.

## Resultado de la semana y del mes

Al terminar, un extra sobre lo ganado con hábitos en ese periodo:

| Nivel | Cumplimiento | Semana | Mes |
| --- | --- | --- | --- |
| Básica | desde 40 % | +5 % | +3 % |
| Buena | desde 60 % | +10 % | +6 % |
| Excelente | desde 80 % | +15 % | +10 % |
| Extraordinaria | desde 95 % | +20 % | +15 % |

Por debajo del 40 % no se resta nada.

## Créditos al mes (simulación de 13 semanas con las reglas reales)

| Rutina | Cumpliendo | Antes | Ahora |
| --- | --- | --- | --- |
| 1 hábito diario medio | 75 % | 505 | 210 |
| 2 fáciles diarios y 1 medio 3 veces por semana | 75 % | 711 | 331 |
| 3 medios y 1 fácil diarios, 1 difícil 3 veces por semana, 1 mensual | 50 % | 1.328 | 526 |
| La misma | 75 % | 2.067 | 852 |
| La misma | 100 % | 3.039 | 1.366 |
| 10 muy fáciles diarios | 75 % | 1.208 | 545 |
| 10 medios diarios | 75 % | 4.850 | 1.508 |

Con la rutina de seis hábitos al 75 %: un accesorio, cada día y medio o dos días y medio; un mueble,
unos 5 días; una colección, unas 2 semanas y media; el catálogo completo, casi un año.

## Precios

No suben, para no quitar valor a los créditos que ya se tienen. Solo baja la ración básica, de 5 a 3,
para que alimentar a varias mascotas no se lleve todo lo ganado. La ración de recuperación sigue gratis.

## Comida (desde la 0.17.0)

Una mascota pierde unos 44 puntos de bienestar al día. Eso no cambia.

| Categoría | Precio | Efecto | Para qué |
| --- | --- | --- | --- |
| Básica | 3 a 5 | +40 a +60 | Cada día. La que más alimenta por crédito |
| Golosinas | 8 a 12 | +10 a +12 y 4 horas de muy buen humor | Un capricho. No sustituye a una comida |
| Premium | 15 a 20 | +75 a +90 y, durante 24 horas, el bienestar baja a la mitad de ritmo | Dar de comer menos veces. Ahorra unos 22 puntos |

- Antes una golosina costaba 25 y daba +35: más cara que un plato completo. Ahora cuesta menos y alimenta menos.
- El estofado y el salmón cuestan lo mismo que antes. Lo comprado se conserva.
- Un test comprueba que ni la premium, contando lo que ahorra, rinde más por crédito que la básica.

## Garantías

- Lo ganado antes de la 0.9 se conserva tal cual: cada recompensa guarda su importe. No gasta límite
  diario ni genera extras.
- Un cumplimiento, una recompensa; un periodo, un extra. Recargar, importar o repetir no duplica.
- Deshacer retira la recompensa. Volver a marcar la devuelve, dentro del límite del día.
- El extra de un periodo queda fijo y solo se recalcula si se corrige un día de ese periodo. Pausar,
  archivar o borrar un hábito después no lo cambia.
