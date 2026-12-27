# Estado de las funcionalidades

Estados: Pendiente · En desarrollo · Implementada · Probada (tests automáticos y simulador) · Validada (confirmada por Olga en su iPhone)

Última actualización: 27 de diciembre de 2026

## Dirección editorial y mejoras (26 de diciembre, versión 0.9.0)

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Diseño editorial en toda la app, claro y oscuro | Probada | Marfil y carbón, tipografía con serifa en los títulos |
| Ajuste a la maqueta de Olga (0.10.0) | Probada | Colores, serifa, tarjeta «Hoy», barra inferior redondeada, en todas las pantallas |
| Aviso al completar, con «Deshacer» | Probada | Devuelve el registro y los créditos a como estaban |
| Categorías en tarjetas, con icono y color propios | Probada | También al crear o editar un hábito |
| Borrar una categoría repartiendo antes sus hábitos | Probada | «Bienestar» usa el mismo camino |
| Economía nueva, con límite diario y resultado semanal y mensual | Probada | `ECONOMIA.md`. El saldo anterior se conserva |
| Vista anual en Evolución | Probada | Compara con el año anterior si hay datos |
| Anillo de categorías | Probada | En semana, mes y año |
| Seis mascotas con el estilo de las referencias de Olga (0.13.0) | Probada | Mate, cabeza grande, a cuatro patas, con todas las posturas, marcas y accesorios. Falta medir la fluidez en el iPhone de Olga |
| Zorro, oso y dragón como animales exóticos (0.12.0) | Probada | Sustituyen a Zuri, Boro y Tiko sin perder nada. Adoptar uno nuevo pide grado (II, III y IV) y créditos (400, 600 y 900). Falta verlos en el iPhone de Olga |
| Comida, juguetes, accesorios y muebles con el estilo nuevo | Probada | Hecho en la 0.17.0 |

## App independiente (22 de diciembre, versión 0.1.0)

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Copia íntegra de habitos-jardin 0.12.0 | Hecho | Primer commit de este repositorio |
| Nombre, icono, base de datos, caché y copias propias | Probada | Las dos apps a la vez en el mismo dominio, sin interferencias |
| Hábitos, Evolución y Perfil iguales que en la original | Probada | Comparadas pantalla a pantalla con los mismos datos |
| Copias de seguridad propias e importación de copias de habitos-jardin | Probada | De la original solo se traen hábitos y ajustes |
| Juego del jardín retirado | Hecho | |
| Instalable y sin conexión | Probada | Icono provisional (huella) |
| Publicación en GitHub Pages | Hecho | `https://olgariart-app.github.io/habitos-criatura/` |
| Instalación en el iPhone de Olga | Pendiente de validar | |

## Fase 1: rediseño visual (22 de diciembre, versión 0.2.0)

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Identidad nueva en Hábitos, Evolución, Perfil y fichas | Probada | Los cálculos no cambian |
| Modo claro, oscuro y automático | Probada | Perfil → Apariencia |
| Iconos propios de un solo estilo, también por categoría | Probada | Sin emojis |
| Animaciones al completar, al cambiar de sección y en las barras | Probada | Respetan «Reducir movimiento» del iPhone |

## Fase 2: créditos, experiencia y grados (22 de diciembre, versión 0.3.0)

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Dificultad por hábito (5 niveles) | Probada | No existía: se guarda en los datos del juego; sin elegir cuenta como media |
| Créditos por cumplimiento, una sola vez | Probada | Recargar, importar o pulsar varias veces no duplica |
| Corrección al desmarcar | Probada | Se retira la recompensa y al volver a marcar vuelve la misma |
| Bonificación por racha (3, 7, 14 y 30 cumplimientos seguidos) | Probada | En la frecuencia de cada hábito |
| Experiencia y cinco grados | Probada | La app no tenía experiencia: se crea una sola, a partir de los cumplimientos |
| Pantalla «Créditos y grados» | Probada | Perfil, o tocando el saldo |

## Fases 3 y 4: Mi mundo, alimentación y bienestar (22 de diciembre, versión 0.4.0)

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Habitación 3D con la cámara a la altura de la mascota | Probada | Primer plano, seguimiento y vista amplia. Falta medirla en el iPhone |
| Seis especies con carácter propio | Probada | Tres básicas gratuitas y tres exóticas |
| Adoptar, poner nombre, color y marcas; elegir quién va en primer plano | Probada | Plazas según el grado |
| Acariciar, llamar, caminar a un punto, jugar con la pelota | Probada | |
| Alimentación y bienestar (activo, hambriento, apático) | Probada | Nunca baja de un mínimo; ración gratuita de recuperación |
| Día y noche según la hora | Probada | |

## Fases 5 a 8 (22 de diciembre, versión 0.8.0)

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Tienda con cinco secciones, precios centralizados y grados | Probada | Los accesorios y ambientes se prueban antes de comprar |
| Inventario permanente; la comida se consume | Probada | Dos toques seguidos no cobran dos veces |
| Accesorios: cabeza, gafas y cuello | Probada | |
| Modo decorar: colocar, mover, girar y retirar | Probada | Solo sitios válidos; las mascotas rodean los muebles |
| Paredes, suelos, ventanas, luz, exteriores, ambientes y colecciones | Probada | |
| Vida autónoma: pasear, dormir, ventana, juguetes, muebles y otras mascotas | Probada | Con carácter por especie |
| Concentración, descanso y respiración con la mascota | Probada | Siguen contando con la app cerrada; no dan créditos |
| Paseos con temporizador o a mano | Probada | Solo tiempo |
| Pasos de Apple Salud | No conectado | Requiere una app nativa; `StepSource` está preparado |
| Rendimiento en el iPhone 16 | Pendiente de validar | |

# Heredado de habitos-jardin

## Fase 3: sistema de hábitos

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Crear, editar y validar hábitos | Probada | Formulario con resumen de la frecuencia |
| Eliminar = archivar, recuperar y borrar para siempre | Probada | Borrar para siempre guarda antes un punto de restauración |
| Categorías (crear, renombrar, borrar) | Probada | Al borrar una, sus hábitos quedan «Sin categoría» |
| Frecuencias: diaria, días concretos, días/semana, veces/mes, cada N días | Probada | «Veces por semana» se retiró (se convierte en días por semana) |
| Objetivos con cantidad (minutos, páginas…) | Probada | |
| Pantalla Hoy: marcar con un toque, − / +, escribir cantidad | Probada | |
| Progreso diario y semanal («2 de 3 esta semana») | Probada | Lo que falta de un periodo abierto no cuenta como fallo |
| Primera semana o mes incompleto | Probada | El objetivo se reduce en proporción a los días disponibles |
| Sin registros duplicados | Probada | Un registro por hábito y día |
| Historial y corrección de días pasados | Probada | Desde Hoy (‹) o desde el calendario de la ficha del hábito |
| Estadísticas semanales y mensuales, comparación, evolución | Probada | Solo datos reales |
| Calendario interactivo | Probado | Tocar un día muestra el detalle y permite corregirlo |
| Semana de lunes a domingo (configurable) | Probada | Perfil → «La semana empieza el» |

## Ajustes de Hábitos (petición del 18 de diciembre)

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Siete categorías de serie (Salud, Deporte, Aprendizaje, Trabajo, Creatividad, Hogar, Bienestar) | Probada | Se pueden personalizar en Perfil |
| Secciones desplegables Diarios / Semanales y Mensuales / Completados | Probada | Con contadores; Diarios abierta por defecto |
| Pausar y reanudar un hábito | Probada | Los días en pausa no cuentan; recuperar un archivado ya no cuenta ese tiempo como fallo |
| Cambios de frecuencia con fecha | Probada | El pasado se calcula con la regla de entonces |
| Rachas por hábito (actual, mejor, anteriores, constancia) | Probada | |
| Racha global (semanas con al menos el 70 %) | Probada | |
| Datos versión 2 y migración automática | Probada | Punto de restauración antes; las copias antiguas se pueden importar |

## Perfil como centro de configuración (18 de diciembre)

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Menú con cinco secciones y submenús | Probada | Mi perfil, Configuración de hábitos, Notificaciones, Datos y copias, Apariencia |
| Categorías: renombrar, color, crear, número de hábitos | Probada | |
| Borrar categoría reasignando sus hábitos | Probada | Ningún hábito se borra |
| Guía de Google Drive | Probada | Menú de compartir y app Archivos |
| Notificaciones | Probada | Solo aviso de copia dentro de la app; recordatorios con hora aplazados (límites de iOS) |
| Apariencia | Probada | Tema Cálido; estructura preparada para más temas |

## Evolución rediseñada (19 de diciembre)

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Resumen de semana o mes: %, objetivos cumplidos, barra, frase y comparación | Probada | La comparación solo aparece si los dos periodos tienen datos |
| Desglose Diarios / Semanales (+ Mensuales en el mes; Cada X días si hay) | Probada | 3 sesiones de 3 = 1 objetivo; los mensuales no entran en la semana; una semana entre dos meses cuenta una vez |
| Calendario que sigue al periodo (7 días o mes completo) con 4 tonos de verde | Probada | 0 % blanco con borde; futuro o sin objetivos, neutro; filtro por categoría |
| Las sesiones semanales/mensuales suman al color del día en que se hicieron | Probada | Una sesión a medias no suma ni resta |
| Detalle del día (cantidades y «sesión 2 de 3 esa semana») | Probada | Hoy seleccionado por defecto; «Corregir este día» |
| Gráfica «Últimas semanas» | Quitada | Se mantiene la tarjeta Constancia general |

## Hábitos más compacto (19 de diciembre)

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Calendario mensual de círculos (sin números) con navegación entre meses | Probada | Solo hábitos diarios: oscuro 100 %, medio 50–99 %, claro 1–49 %, gris sin registros u objetivos; futuros atenuados |
| Progreso del día integrado: fecha, %, barra fina y «X de Y hábitos completados» | Probada | Sin hábitos diarios: estado neutro, no 0 % |
| Quitadas las tarjetas de semana, mes, racha y la tira semanal | Probada | La racha sigue en Evolución |
| Fecha seleccionada en grande bajo el título (día en verde, mes, día de la semana y año) | Probada | Cambia al elegir otro día |
| Botón «+» redondo terracota, flotante abajo a la derecha | Probada | Abre el formulario de siempre; deja espacio al final para no tapar el último hábito |

## 0.14.0: diseño tranquilo con color a elegir

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| Letra, tarjetas, botones y barra inferior nuevos en toda la app | Probada | iPhone simulado, claro y oscuro |
| Hábitos: mascota en la cabecera, semana en anillos, calendario desplegable y tarjetas de hábitos | Probada | Retrato dibujado una vez y guardado en el dispositivo |
| Evolución: porcentaje grande, barras de la semana, rachas, objetivos y mes completo con filtro | Probada | Gráfica anual y anillo de categorías conservados |
| Perfil → Apariencia: seis colores y claro, oscuro o automático | Probada | Contraste comprobado en las pruebas |

## 0.15.0: animales con variedades y sección propia

| Funcionalidad | Estado | Notas |
| --- | --- | --- |
| 27 variedades de seis especies, con pelaje por capas | Probada | Todas las posturas y accesorios. Falta medir la fluidez en el iPhone de Olga |
| Sección Animales: descubrir, ver de cerca, conseguir y poner nombre | Probada | Con créditos y grados. El primero es gratis |
| Tres animales como máximo en la sala; colección sin límite | Probada | Los de fuera conservan accesorios, bienestar y nombre |
| Comida básica, premium y golosinas, y todos los objetos rehechos con textura (0.17.0) | Probada | Nueve platos. Falta medir la fluidez en el iPhone de Olga |
| Mi mundo despejado, con menú e inventario (0.16.0) | Probada | Dos botones; todo lo demás, cerrado |
| Ojos y expresión del diseño de la 0.13 en los 27 animales (0.18.1) | Probada | Pedido por Olga; cuerpo y pelo no cambian |
| Paseo por el barrio: calle, parque y plaza, con doce rincones y pequeños recuerdos (0.18.0) | Probada | Primera zona. Falta medir la fluidez en el iPhone de Olga |
