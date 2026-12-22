// Vista del juego (se carga de forma diferida desde src/game/index.ts).
// PROVISIONAL: el sistema de cuidado de la criatura aún no está definido. Cuando lo esté, este
// componente montará la escena (engine/GameCanvas) con los datos de data/game.
export default function GameView() {
  return (
    <section className="card empty">
      <p className="eyebrow">En desarrollo</p>
      <p>El sistema de cuidado de tu criatura está en desarrollo.</p>
      <p className="muted small">Mientras tanto, tus hábitos, tu evolución y tu perfil funcionan como siempre.</p>
    </section>
  );
}
