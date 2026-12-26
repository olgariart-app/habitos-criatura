// Saca la superficie de un volumen definido por una función de distancia (redes de superficie).
export type V = [number, number, number];

export function surface(f: (p: V) => number, min: V, max: V, step: number): { positions: number[]; indices: number[] } {
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / step) + 1);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const d = new Float32Array(nx * ny * nz);
  // Primero cada 4 celdas: donde la superficie queda lejos no hace falta calcular el detalle.
  const B = 4;
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const c = f([min[0] + (i + B / 2) * step, min[1] + (j + B / 2) * step, min[2] + (k + B / 2) * step]);
        const far = Math.abs(c) > step * B * 1.9;
        for (let kk = k; kk < Math.min(nz, k + B); kk++)
          for (let jj = j; jj < Math.min(ny, j + B); jj++)
            for (let ii = i; ii < Math.min(nx, i + B); ii++) d[at(ii, jj, kk)] = far ? c : f([min[0] + ii * step, min[1] + jj * step, min[2] + kk * step]);
      }
  const id = new Int32Array(nx * ny * nz).fill(-1);
  const positions: number[] = [];
  const indices: number[] = [];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let x = 0, y = 0, z = 0, n = 0;
        const v = (a: number, b: number, c: number) => d[at(i + a, j + b, k + c)];
        const edge = (a: V, b: V) => {
          const p = v(...a), q = v(...b);
          if (p < 0 === q < 0) return;
          const t = p / (p - q);
          x += a[0] + (b[0] - a[0]) * t;
          y += a[1] + (b[1] - a[1]) * t;
          z += a[2] + (b[2] - a[2]) * t;
          n++;
        };
        for (const a of [0, 1]) for (const b of [0, 1]) { edge([0, a, b], [1, a, b]); edge([a, 0, b], [a, 1, b]); edge([a, b, 0], [a, b, 1]); }
        if (!n) continue;
        id[at(i, j, k)] = positions.length / 3;
        positions.push(min[0] + (i + x / n) * step, min[1] + (j + y / n) * step, min[2] + (k + z / n) * step);
      }
  const quad = (a: number, b: number, c: number, e: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || e < 0) return;
    indices.push(...(flip ? [a, c, b, a, e, c] : [a, b, c, a, c, e]));
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const inside = d[at(i, j, k)] < 0;
        if (inside !== d[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !inside);
        if (inside !== d[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !inside);
        if (inside !== d[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !inside);
      }
  return { positions, indices };
}
