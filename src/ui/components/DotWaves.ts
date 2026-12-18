export type CornerShapeKind = 'flower' | 'cookie' | 'burst';

interface DotMeshSpec {
  strands: number;
  dotsPerStrand: number;
  minR: number;
  maxR: number;
  phase: number;
}

const WAVE_BANDS = 8;

const SHAPE_MESH_SPECS: Record<CornerShapeKind, DotMeshSpec> = {
  flower: { strands: 18, dotsPerStrand: 20, minR: 0.44, maxR: 0.98, phase: 0.3 },
  cookie: { strands: 16, dotsPerStrand: 18, minR: 0.5, maxR: 1.08, phase: 1.4 },
  burst: { strands: 12, dotsPerStrand: 14, minR: 0.64, maxR: 1.28, phase: 2.2 },
};

/**
 * Generates curved halftone wave circles grouped into 8 diagonal phase bands in `0..200`
 * space so each band shimmers and ripples continuously inside its clipped corner shape.
 */
function buildShapeDotWaveMarkup(spec: DotMeshSpec): string {
  const buckets: string[][] = Array.from({ length: WAVE_BANDS }, () => []);

  for (let s = 0; s < spec.strands; s++) {
    const u = s / (spec.strands - 1);
    for (let d = 0; d < spec.dotsPerStrand; d++) {
      const v = d / (spec.dotsPerStrand - 1);
      const baseX = -8 + v * 216 + (u - 0.5) * 18;
      const baseY = -8 + u * 216 - (v - 0.5) * 16;

      const waveA = Math.sin(v * Math.PI * 2.2 + u * 2.8 + spec.phase);
      const waveB = Math.cos(u * Math.PI * 1.85 - v * 2.35 + spec.phase * 0.6);
      const x = baseX + 14 * waveA + 7 * waveB;
      const y = baseY + 13 * waveB + 6 * Math.sin(v * 4.1 + u * 1.7);

      const dist = Math.hypot(x - 100, y - 100);
      if (dist > 103) continue;

      const rimBias = 0.28 + 0.72 * Math.min(1, dist / 96);
      const ridge = 0.48 + 0.52 * Math.sin(v * Math.PI * 2.3 + u * 2.6 + spec.phase + 0.8);
      const radius = spec.minR + (spec.maxR - spec.minR) * ridge * rimBias;
      const opacity = 0.2 + 0.68 * ridge * rimBias;

      const waveProgress = ((v * 1.15 + u * 0.85) * 2.2 + spec.phase * 0.2) % 1;
      const band = Math.min(WAVE_BANDS - 1, Math.floor(waveProgress * WAVE_BANDS));
      buckets[band].push(
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius.toFixed(2)}" fill-opacity="${opacity.toFixed(2)}"/>`,
      );
    }
  }

  return buckets
    .map((circles, band) => {
      const accentCls = band % 3 === 0 ? ' is-accent' : '';
      return `<g class="es-dot-band is-b${band}${accentCls}" fill="currentColor">${circles.join('')}</g>`;
    })
    .join('');
}

const SHAPE_DOT_WAVES: Record<CornerShapeKind, string> = {
  flower: buildShapeDotWaveMarkup(SHAPE_MESH_SPECS.flower),
  cookie: buildShapeDotWaveMarkup(SHAPE_MESH_SPECS.cookie),
  burst: buildShapeDotWaveMarkup(SHAPE_MESH_SPECS.burst),
};

/** Renders the precomputed banded dotted wave layers clipped inside a corner shape. */
export function renderShapeDotWave(kind: CornerShapeKind): string {
  return SHAPE_DOT_WAVES[kind];
}
