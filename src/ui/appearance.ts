// Aspecto de la app: pone en <html> el modo claro u oscuro y el color elegidos. Los tonos salen
// de styles/tokens.css. main.tsx lo aplica antes de dibujar nada.
import type { Settings } from '../data/settingsRepo';

type Appearance = Pick<Settings, 'theme' | 'color'>;

let headerIsSoft = false;

export function applyAppearance(a: Appearance): void {
  const dark = a.theme === 'oscuro' || (a.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const root = document.documentElement;
  root.dataset.theme = dark ? 'oscuro' : 'claro';
  root.dataset.color = a.color;
  paintStatusBar(headerIsSoft);
}

/** Color de la barra de estado: el de la cabecera de Hábitos o el del fondo. */
export function paintStatusBar(soft: boolean): void {
  headerIsSoft = soft;
  const color = getComputedStyle(document.documentElement).getPropertyValue(soft ? '--soft' : '--bg').trim();
  if (color) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}
