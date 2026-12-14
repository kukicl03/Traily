/** Contour-line geometry shared by TopoSurface and ContourField. */
export function rng(seed: number) {
  let s = seed * 9301 + 49297
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

export function contourPath(cx: number, cy: number, r: number, wobble: number[], phase: number[]) {
  const pts: [number, number][] = []
  const n = 48
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2
    const k =
      1 +
      wobble[0] * Math.sin(2 * t + phase[0]) +
      wobble[1] * Math.sin(3 * t + phase[1]) +
      wobble[2] * Math.sin(5 * t + phase[2])
    pts.push([cx + Math.cos(t) * r * k * 1.35, cy + Math.sin(t) * r * k])
  }
  // Closed Catmull-Rom to cubic Bézier for smooth contours.
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return `${d}Z`
}
