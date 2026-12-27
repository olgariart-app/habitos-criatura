# Decisiones técnicas

## 1. PWA en lugar de app nativa (18 dic 2026)

App web instalable desde Safari en la pantalla de inicio. Motivo: funciona en el
iPhone 16 sin Mac ni cuenta de desarrollador de Apple, y se desarrolla entero desde
Windows. La prueba técnica dio 60 fps estables en el jardín 3D.
Alternativa descartada por ahora: Expo + React Native (necesita la cuenta de Apple
para instalarse de forma estable). La separación de capas permite migrar más adelante.

## 2. React + TypeScript + Vite

Ecosistema maduro para interfaces y el mismo que usa react-three-fiber para el 3D.

## 3. IndexedDB con Dexie para los datos

Base de datos del navegador, disponible sin conexión, con transacciones (o se guarda
todo o nada). Dexie simplifica las versiones de la estructura.

## 4. Copias de seguridad por archivo, sin servicios externos

iOS puede negar el almacenamiento persistente a las PWA (en el iPhone de Olga lo
niega) y borrar datos si falta espacio. La protección es un archivo JSON que se
exporta con el menú de compartir de iOS y se guarda donde se quiera (Google Drive).
Se importa con el selector de archivos de iOS. No se integra la API de Google Drive:
no hace falta y evitaría cuentas, permisos y claves.

El archivo lleva versión del formato, versión de la estructura de datos y una suma
de control SHA-256. Al importar se valida todo antes de tocar nada y se guarda un
punto de restauración para poder deshacer.

## 5. Eliminar = archivar

Los hábitos eliminados se archivan para no perder su historial y poder recuperarlos.

## 6. Un registro por hábito y día

El identificador del registro es `hábito:fecha`, así es imposible duplicar registros.

## 7. (Retirada: crecimiento de cultivos del juego anterior)

## 8. Rachas y constancia (18 de diciembre de 2026)
- Las rachas no se guardan aparte: se calculan siempre a partir de los registros, las pausas y las reglas con fecha. Así corregir un día pasado las actualiza y nunca se desajustan.
- Racha por hábito en su propio periodo. El periodo en curso, los días que no tocan y las pausas no la rompen.
- Racha global en semanas: cuenta la semana con al menos el 70 % de sus objetivos cumplidos (elección de Olga).
- `constancySummary()` en `src/core/habits/streaks.ts` es el punto de conexión para el juego en una fase posterior.
- Al cambiar la frecuencia, la regla nueva se aplica desde el inicio del periodo actual y la anterior se guarda con su fecha de fin.

## 9. App independiente centrada en una criatura (22 de diciembre de 2026)

- Repositorio nuevo con su propio historial, que empieza con una copia íntegra de habitos-jardin
  0.12.0. No es un fork. Las decisiones 1 a 8 vienen de allí.
- Base de datos, caché, formato y nombre de las copias propios, porque las dos apps comparten
  dominio en GitHub Pages (ver `docs/ARQUITECTURA.md`).
- La base de datos empieza en la versión 1: no hereda tablas ni migraciones del jardín.
- Se pueden importar copias de habitos-jardin para no empezar de cero; solo hábitos y ajustes.
- Una única tabla `game` (clave y valor) hasta definir las mecánicas de la criatura.
- Del motor anterior se conserva lo genérico: lienzo, modelos, cámara, gestos, luz, rutas,
  movimiento y guardado automático.

## 10. Identidad visual nueva (22 de diciembre de 2026)

- Base neutra con degradados muy suaves; el color marca jerarquía: azul y violeta para actuar,
  menta para lo cumplido, coral para hoy y los avisos, amarillo para créditos y recompensas.
- Todos los colores, sombras y radios salen de `src/ui/styles/tokens.css`, con modo claro y oscuro.
- La letra (Plus Jakarta Sans) va incluida en la app: no se descarga de ningún servicio externo.
- Las categorías creadas con la paleta antigua se ven con el tono equivalente de la nueva, sin
  cambiar lo guardado (`categoryColor`).

## 11. Economía conectada a los hábitos (22 de diciembre de 2026)

- La capa `core/rewards` + `data/rewards` es la única que conoce los dos sistemas. Lee los hábitos
  y nunca los modifica.
- Cada cumplimiento tiene un identificador fijo (hábito, día y número de vez). La recompensa se
  guarda con ese identificador y su importe no cambia: sincronizar es repetible sin duplicar.
- Desmarcar desactiva la recompensa; volver a marcar reactiva la misma. Si los créditos ya se
  habían gastado, el saldo se queda en 0 y se compensa con las siguientes recompensas.
- Hábitos semanales, mensuales o cada X días: se premia cada sesión hasta el objetivo del periodo.
- Pausar, archivar, borrar o cambiar la frecuencia de un hábito no quita lo ya ganado.
- Lo anterior a la activación de la economía da experiencia, pero no créditos.
- No había dificultad ni experiencia en la app: la dificultad se guarda en los datos del juego y la
  experiencia es la suma de los cumplimientos. Todos los valores están en
  `core/game/config/economy.ts`.

## 12. Mi mundo (22 de diciembre de 2026)

- La cámara está dentro de la habitación, a la altura de los ojos de la mascota. Solo se eleva al
  decorar. No hay vista isométrica.
- Bienestar calculado a partir de la hora de la última comida, sin procesos en segundo plano: de 100
  a «hambriento» en unas 30 horas, con un mínimo de 12. Nadie muere ni desaparece.
- La ración de recuperación es gratuita, aparece siempre que la mascota no está activa y la deja
  activa. Acariciar siempre es posible.
- El comportamiento (`petSim.ts`) es lógica pura con pesos por personalidad, bienestar y lo que hacen
  las demás, para que no hagan todas lo mismo a la vez.
- Modelos hechos con formas sencillas, sin texturas ni descargas. Una mascota son unas 10 piezas.

## 13. Tienda, decoración, actividades y paseos (22 de diciembre de 2026)

- Un producto comprado no se pierde nunca; solo se gasta la comida. Hasta 4 unidades de cada mueble.
- Se decora sobre un borrador y se guarda con «Listo». No se puede guardar un objeto que choque, se
  salga o deje a las mascotas sin paso. Mientras se decora, las mascotas no se ven.
- Las actividades y los paseos no dan créditos: la única fuente son los hábitos.
- Los paseos guardan solo tiempo. Los pasos quedan vacíos hasta que haya una fuente real; no se
  estiman.

## 14. Dirección editorial, categorías, recompensas y evolución (26 de diciembre de 2026)

- Fondo liso marfil o carbón con un grano de papel (`ui/assets/papel.png`) al 5 %. Sin degradados,
  transparencias ni formas decorativas. Coral = acción, menta = hecho, lavanda = secundario, amarillo =
  créditos; la selección se marca con carbón. Títulos y cifras grandes en Newsreader; lo demás en Jakarta.
  Las dos tipografías van dentro de la app.
- Un solo hueco para avisos breves (`ui/snackbar.ts`). Solo «Deshacer» recibe toques. Deshacer restaura
  la fila anterior completa, no solo la cantidad.
- Categorías con icono (`icon`, opcional). No hace falta subir la versión de la base de datos: sin él, se
  deduce del nombre. Los colores antiguos se muestran con su equivalente sin reescribir lo guardado.
- «Bienestar» desaparece sola si está vacía; con hábitos se queda hasta que se decide a dónde va cada uno.
- Economía nueva: ver `ECONOMIA.md`.
- La vista anual y el anillo se calculan de los registros cada vez; no se guarda nada.

## 15. Muestra artística de Mi mundo (26 de diciembre de 2026)

- Las mascotas se esculpen con código: `tools/arte/esculpir.ts`, con las formas de `formas.ts`, genera los `.glb`
  de `src/game/models/pets`.
- El material del pelo no escribe su cobertura en el alfa del lienzo: si lo hace, el pelo sale moteado de blanco.

## 16. Ajuste a la maqueta de Hábitos (26 de diciembre de 2026)

- Olga envió la maqueta de Hábitos en claro y oscuro. Manda sobre el punto 14 en colores y formas: marfil
  y carbón azulado, menta, coral y lavanda más vivos, serifa con más peso, barra inferior redondeada.
- Hoy se marca con un círculo coral y su número. El progreso del día es una tarjeta propia.
- Los títulos de sección van fuera de las tarjetas. La barra de avance solo sale si el objetivo es mayor que 1.
- La píldora de créditos muestra saldo y flecha; el grado sigue en Perfil y en Créditos y grados.
- Olga pide mascotas claramente virtuales: formas orgánicas y un poco de textura, sin realismo.
- Segunda muestra: cabeza y ojos algo mayores, patas cortas y llenas, manchas limpias, 12 capas de textura en vez
  de 22 y colores vivos de la app. Los objetos pierden veta y grano reales y ganan formas más gruesas.

## 17. Animales básicos y cara nueva (26 de diciembre de 2026)

- Olga aprueba proporciones, cuerpo y textura del zorro, pero no los ojos ni la expresión. Pide empezar por
  gato, perro y conejo, y dejar zorro, oso y dragón como animales exóticos que se adquieren más adelante.
- Ojos, párpados y boca se dibujan en el material (`pets/face.ts`), sin piezas pegadas. De tres caras, Olga elige
  «Dulce»: ojos oscuros y sencillos con brillo.
- Validado por Olga: Boro pasa a ser el oso, Zuri el zorro y Tiko el dragón (sección 19).

## 18. Mascotas esculpidas en la app (26 de diciembre de 2026)

- `pets/sculpted.ts` cumple el mismo contrato que los modelos sencillos (`PetModel`). El animador mueve partes
  vacías y `drive` lleva ese movimiento al esqueleto. Las patas buscan su apoyo en el suelo, así no flotan ni patinan.
- Las cinco marcas vienen calculadas en el archivo; color y marcas son ajustes del material (`pets/coat.ts`).
- Cada archivo pesa unos 200 KB, se descarga al necesitarlo y queda guardado sin conexión. Si falla, se dibuja un
  modelo sencillo y se vuelve a intentar en la siguiente visita. Nada de lo guardado depende del modelo.
- Diez capas de textura para la mascota en primer plano y cinco para las demás; si el móvil no llega a 40 imágenes
  por segundo, cinco para todas y menos resolución.

## 19. Zorro, oso y dragón, las mascotas exóticas (26 de diciembre de 2026)

- Usan los mismos identificadores guardados (`zuri`, `boro` y `tiko`). No hay migración: cada mascota adoptada
  conserva nombre, color, marca, accesorios y bienestar, y solo cambia su modelo. Un Boro azul es ahora un oso azul.
- Adoptar una nueva pide grado y créditos (`EXOTIC`, en `economy.ts`): zorro, grado II y 400; oso, grado III y 600;
  dragón, grado IV y 900. Las que ya vivían en la habitación no pagan ni se bloquean.
- La adopción y el cobro se guardan en la misma transacción, como una compra más (`mascota:<especie>`).
- El dragón lleva huesos propios para las alas y un cuarto canal con el color de cuernos, cresta y membranas.
- Los tres modelos sencillos anteriores quedan solo como sustitutos si no se puede descargar un archivo.

## 20. Estilo mate a cuatro patas (26 de diciembre de 2026)

- Olga envía tres referencias (figuras mate, cabeza grande, ojos pequeños) y pide verlas «a cuatro patas». Aprueba la
  prueba para todas las mascotas. Este estilo sustituye al pelaje por capas de las secciones 17 y 18. Los personajes
  son propios: las referencias solo marcan proporciones y acabado.
- Color, marcas y zonas claras viajan en la malla como distancia a su borde y el material las recorta
  (`pets/clay.ts`): el borde es limpio de cerca y cambiar de color no reconstruye nada.
- Cada mascota se dibuja una vez (26.000 triángulos) en lugar de por capas (hasta 135.000). El grano es un cálculo del
  material que se retira en las que se ven de lejos.
- Las patas son cortas. Buscan su apoyo como antes y se estiran un poco cuando el suelo queda lejos.
- Los muebles, la comida, los juguetes y los accesorios seguirán este mismo acabado.

## 21. Diseño tranquilo con color a elegir (27 de diciembre de 2026)

- A Olga no le gusta la identidad de marfil y serif (secciones 10, 14 y 16). Tras descartar tres direcciones coloridas
  pide «algo más sencillo, moderno y tranquilo» y aprueba una combinación: fondo casi neutro, tarjetas blancas sin borde
  ni sombra, números grandes y finos (Outfit) y un único acento.
- El acento se elige en Perfil → Apariencia: verde (de serie), azul, violeta, malva, arcilla y grafito, cada uno en claro
  y oscuro. Es el ajuste `color`; los tonos están en `tokens.css` y una prueba comprueba su contraste (4,5:1).
- Hábitos se abre con la mascota que se cuida (`HomePet`). Su retrato se dibuja en 3D una sola vez por aspecto
  (`game/portrait.ts`), se guarda en la tabla `meta` del dispositivo y no viaja en las copias. Si falla, la pantalla funciona igual.
- La cabecera enseña la semana; el calendario del mes se abre desde la fecha. Diarios, semanales y completados siguen
  siendo secciones plegables, ahora abiertas al entrar.
- Evolución conserva la gráfica anual, el anillo de categorías, el desglose y la corrección de días. Los colores de las
  categorías son los que elige la persona; todo lo demás usa el acento.

## 22. Variedades, colección y sección Animales (27 de diciembre de 2026)

- Olga pide variedades con aspecto propio en lugar de un selector de color. El animal guarda su `variety`
  (`core/game/catalog/species.ts`) y no se puede cambiar; los accesorios sí. Hay 27: 6 gatos, 6 perros, 4 conejos,
  3 vacas, 4 zorros y 4 osos. El dragón sale del catálogo.
- Cada variedad tiene su cuerpo (`tools/arte/variedades.ts`): proporciones, orejas, hocico, cola, largo y rizo del pelo.
  `esculpir.ts` genera un archivo de 15.000 triángulos por variedad, y una prueba comprueba que catálogo, archivos e imágenes coinciden.
- Vuelve el pelaje por capas (`pets/coat.ts`), ahora con los colores como distancia a su borde: el borde sigue los
  mechones. Sustituye al acabado liso de la sección 20, que a Olga le parece demasiado sencillo.
- El blanco del pecho termina bajo la barbilla (`bib` en `formas.ts`) y no llega a la cabeza en ninguna especie.
- La colección no tiene límite. En la sala caben tres (`ROOM_LIMIT`), y `petsInRoom` lo garantiza al leer, se guarde lo
  que se guarde. Los de fuera conservan todo y su bienestar se detiene, para que tener muchos no sea una carga.
- El primer animal de grado I es gratis; los demás cuestan de 120 a 680 créditos. Vacas y zorros llegan en el grado II y osos en el III.
- La ficha enseña una imagen fija al instante y la cambia por el animal en 3D (`game/petStage.ts`), que se gira con el dedo.
- Los modelos se descargan al ver cada animal y quedan guardados para usarlos sin conexión; no se descargan todos al instalar.
- Olga autoriza a borrar los datos de prueba. No hace falta: las fichas anteriores pasan a una variedad de su especie.

## 23. Mi mundo despejado (27 de diciembre de 2026)

- Olga pide que la habitación ocupe la pantalla y que todo esté cerrado al entrar. Solo quedan dos botones: salir
  (arriba) y opciones (abajo). La barra de secciones no aparece dentro de Mi mundo.
- El menú (`MenuPanel`) agrupa alimentar, jugar, mascotas, tienda, inventario, decoración, paseos, actividades y ajustes,
  con los créditos y el estado de la mascota elegida. Cerrar cualquier panel devuelve la pantalla completa.
- El nombre y el bienestar salen un momento al tocar a la mascota. Si alguna tiene hambre, un punto discreto en el botón; sin avisos.
- El inventario tiene su propio panel: desde ahí se da comida, se ponen accesorios y se colocan muebles.
- Al entrar, la mascota se acerca a saludar. La que tapa a otra se desvanece del todo: con pelo por capas, la media transparencia se veía como ruido.

## 24. Comida y objetos con acabado natural (27 de diciembre de 2026)

- Olga ve la comida y los objetos demasiado geométricos. Se rehacen todos en código, sin descargar modelos.
- `finish.ts`: un material con una sola textura pequeña de cuatro dibujos (nube, veta, tejido y punto), que cada pieza usa a su
  manera. Madera, tela, punto, felpa, cerámica, barro, metal… sin más archivos ni más órdenes de dibujo.
- `build.ts`: formas blandas (cojines, bloques acolchados, hojas con nervio, irregularidad) y una sombra suave ya calculada
  donde unas piezas tocan a otras.
- `food.ts`: cada plato se compone de ingredientes sueltos, que desaparecen a medida que la mascota come. Va en el cuenco de la
  habitación; las golosinas, en su propio plato delante. Cada categoría tiene su vajilla: barro, cerámica sobre madera y plato
  de postre.
- Las categorías se distinguen por la vajilla y por la forma de la ficha, no con colores nuevos.
- Las miniaturas salen de los mismos modelos y se recortan para llenar su hueco.

## 25. Paseo por el barrio (27 de diciembre de 2026)

- Olga pide un paseo virtual opcional, con la referencia de Nintendogs. Primera zona: la calle de casa, el parque y la plaza.
- Se sale desde Mi mundo, Paseos. La mascota elegida va delante y las demás de la sala acompañan si se quiere.
- Arrastrar camina, tocar el suelo va hasta ahí y tocar a una mascota la acaricia. En el ordenador, también las flechas.
- Doce rincones con algo que hacer y tres hallazgos en cada salida. Se guardan como recuerdo (clave `stroll`): no dan créditos ni
  experiencia, ni hay avisos ni metas. El paseo real cronometrado sigue aparte.
- Todo se modela en código. Los objetos repetidos se construyen una vez y se copian por manzanas, para no dibujar lo que no se ve.
  Si el dispositivo no llega a 40 imágenes por segundo, baja la hierba y las sombras, y después la resolución.
- Lo que queda pegado a la cámara se deshace en puntos en lugar de tapar a la mascota.
- La luz sigue la hora: de noche se encienden farolas y ventanas.

## 26. La cara anterior en los animales nuevos (27 de diciembre de 2026)

- Olga pide recuperar «del diseño anterior los ojos y la expresión de los animales». Se entiende el de la 0.13 (sección 20).
- Vuelven los ojos pequeños, ovalados y oscuros con un solo brillo, más separados y a la altura de la nariz; la boca en «w», la
  nariz lisa y el rubor. Desaparecen el iris de color, el párpado y los bigotes. Cuerpo, pelo y dibujo no cambian.
- En los de pelo oscuro alrededor del ojo, un reborde claro muy fino (`rim`) para que la mirada no se pierda.
