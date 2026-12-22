# Hábitos y criatura

App personal de seguimiento de hábitos con un videojuego de cuidado de una criatura virtual
(en preparación), hecha como aplicación web instalable (PWA) para iPhone.

Nació como copia de [habitos-jardin](https://github.com/olgariart-app/habitos-jardin) 0.12.0,
pero es un proyecto independiente: repositorio, historial, publicación y datos propios.

- Estado de cada funcionalidad: [docs/ESTADO.md](docs/ESTADO.md)
- Arquitectura: [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)
- Decisiones técnicas: [docs/DECISIONES.md](docs/DECISIONES.md)

## Comandos

```bash
npm install
npm test          # tests automáticos
npm run dev       # servidor de desarrollo
npm run build     # versión publicable en dist/
```

Cada cambio en `main` pasa los tests y se publica en GitHub Pages
(`https://olgariart-app.github.io/habitos-criatura/`).

## Privacidad

El repositorio y la web solo contienen el programa. Los datos de hábitos se guardan únicamente
en el iPhone y en las copias de seguridad que exportes tú.
