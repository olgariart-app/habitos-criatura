// Mantiene la pantalla encendida durante una actividad, si el dispositivo lo permite.
export function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null;
  let over = false;
  const ask = async () => {
    if (over || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    try {
      const l = await navigator.wakeLock.request('screen');
      if (over) void l.release();
      else lock = l;
    } catch {
      // Con poca batería el sistema puede negarse: la actividad sigue igual.
    }
  };
  void ask();
  document.addEventListener('visibilitychange', ask); // el sistema lo suelta al salir de la app
  return () => {
    over = true;
    document.removeEventListener('visibilitychange', ask);
    void lock?.release();
  };
}
