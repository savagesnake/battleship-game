import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import type { VisualTheme } from '../themes/types';
import type { Rect } from './boardLayout';

/** Sea seen from above: rolling swell lit from the top left, sparkle, and thin foam along the crests. */
const FRAGMENT = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float uTime;
uniform vec2 uSpan;
uniform vec2 uOffset;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uLight;
uniform vec3 uFoam;
varying vec2 outTexCoord;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Value noise with its slope: x = height, yz = gradient.
vec3 noised(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 du = 6.0 * f * (1.0 - f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return vec3(
    a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y,
    du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx));
}

void main() {
  vec2 p = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uSpan + uOffset;
  float t = uTime;

  vec3 swell = noised(p * vec2(0.22, 0.34) + vec2(t * 0.10, t * 0.05));
  vec2 q = p + (swell.x - 0.5) * 1.6;

  float height = 0.0;
  vec2 slope = vec2(0.0);
  float amp = 0.5;
  float freq = 0.55;
  mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
  vec2 s = q;
  for (int i = 0; i < 4; i++) {
    float dir = mod(float(i), 2.0) * 2.0 - 1.0;
    vec3 n = noised(s * freq + vec2(t * 0.22 * dir, t * 0.16));
    height += amp * n.x;
    slope += amp * freq * n.yz;
    s = turn * s;
    amp *= 0.5;
    freq *= 1.9;
  }

  vec3 normal = normalize(vec3(-slope * 1.15, 1.0));
  vec3 light = normalize(vec3(-0.55, -0.65, 0.75));
  float lit = clamp(dot(normal, light), 0.0, 1.0);
  float spark = pow(clamp(dot(normal, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 48.0);

  float level = smoothstep(0.18, 0.78, height * 0.72 + swell.x * 0.34);
  vec3 color = mix(uDeep, uMid, level);
  color = mix(color, uLight, 0.34 * smoothstep(0.55, 0.95, lit) * level);
  color += uLight * spark * 0.16;

  // Foam: a thin line where a second noise field crosses its midpoint, only on the high water.
  // More noise breaks the line into short whitecaps.
  float ridge = abs(noised(q * vec2(1.1, 2.1) + vec2(-t * 0.18, t * 0.12)).x - 0.5);
  float broken = smoothstep(0.5, 0.78, noised(q * vec2(1.7, 2.6) + vec2(t * 0.25, 7.0)).x);
  float foam = smoothstep(0.09, 0.0, ridge) * broken * smoothstep(0.35, 0.8, level);
  color = mix(color, uFoam, foam * 0.17);

  vec2 edge = abs(outTexCoord - 0.5) * 2.0;
  color *= 1.0 - 0.34 * smoothstep(0.55, 1.35, length(edge));
  gl_FragColor = vec4(color, 1.0);
}
`;

const rgb = (color: number): [number, number, number] => [
  ((color >> 16) & 0xff) / 255,
  ((color >> 8) & 0xff) / 255,
  (color & 0xff) / 255,
];

/**
 * Animated water filling a rectangle (SPEC §8). Without WebGL it falls back to the theme's water tile,
 * then to a flat colour. `offset` shifts the pattern so neighbouring boards don't look identical.
 */
export function drawOcean(
  scene: Phaser.Scene,
  rect: Rect,
  cellSize: number,
  options: { theme?: VisualTheme; offset?: number } = {},
): Phaser.GameObjects.Shader | Phaser.GameObjects.TileSprite | Phaser.GameObjects.Rectangle {
  const { theme = activeTheme(), offset = 0 } = options;
  const { colors } = theme;
  if (scene.sys.renderer.type === Phaser.WEBGL) {
    return scene.add.shader(
      {
        name: 'Ocean',
        fragmentSource: FRAGMENT,
        setupUniforms: (setUniform: (name: string, value: unknown) => void) => {
          setUniform('uTime', scene.game.loop.time / 1000);
          setUniform('uSpan', [rect.width / cellSize, rect.height / cellSize]);
          setUniform('uOffset', [offset, offset * 0.7]);
          setUniform('uDeep', rgb(colors.waterDeep));
          setUniform('uMid', rgb(colors.waterMid));
          setUniform('uLight', rgb(colors.waterLight));
          setUniform('uFoam', rgb(colors.foam));
        },
      },
      rect.x + rect.width / 2,
      rect.y + rect.height / 2,
      rect.width,
      rect.height,
    );
  }
  const key = assetKey(theme.id, 'water');
  if (scene.textures.exists(key)) {
    return scene.add
      .tileSprite(rect.x, rect.y, rect.width, rect.height, key)
      .setOrigin(0)
      .setTileScale(cellSize / tokens.sizes.artCellPx);
  }
  return scene.add.rectangle(rect.x, rect.y, rect.width, rect.height, colors.water).setOrigin(0);
}
