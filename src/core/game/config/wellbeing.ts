// BIENESTAR. Va de `min` a 100 y baja despacio con las horas. Nunca llega a 0: una mascota no
// puede morir, enfermar ni irse. Valores para equilibrar.
export const WELLBEING = {
  max: 100,
  /** Nunca baja de aquí, pase el tiempo que pase. */
  min: 12,
  /** Bienestar que se pierde por hora (de 100 a «hambriento» en unas 30 horas). */
  lossPerHour: 1.85,
  /** Por debajo, «hambriento». */
  hungryBelow: 45,
  /** Por debajo, «apático». */
  apatheticBelow: 22,
  /** Con lo que llega una mascota nueva. */
  initial: 80,
  /** La ración gratuita de recuperación sube hasta aquí: lo justo para volver a estar activa. */
  rescueTo: 55,
  /** Tras una comida premium, estas horas el bienestar baja más despacio… */
  satedHours: 24,
  /** …a este ritmo respecto al normal. */
  satedFactor: 0.5,
  /** Horas que dura el buen humor extra de una golosina. */
  treatHours: 4,
} as const;
