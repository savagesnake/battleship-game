import Phaser from 'phaser';

/**
 * Makes ADD blending add light without touching the canvas's transparency. Phaser's default scales what's
 * underneath by its alpha, which on our see-through canvas leaves a dark box around every glow.
 */
export function useTrueAdditiveBlend(renderer: Phaser.Scene['sys']['renderer']): void {
  if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
  const { gl } = renderer;
  const add = renderer.blendModes[Phaser.BlendModes.ADD];
  if (add) add.func = [gl.ONE, gl.ONE, gl.ZERO, gl.ONE];
}

/** Small white sprites the effects tint and scale. Drawn once at boot, so there's no extra art to load. */
export function createEffectTextures(scene: Phaser.Scene): void {
  const radial = (key: string, size: number, stops: readonly [number, number][]) => {
    if (scene.textures.exists(key)) return;
    const texture = scene.textures.createCanvas(key, size, size);
    if (!texture) return;
    const { context } = texture;
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [at, alpha] of stops) gradient.addColorStop(at, `rgba(255,255,255,${alpha})`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    texture.refresh();
  };
  radial('fx:soft', 128, [[0, 1], [0.35, 0.45], [1, 0]]);
  radial('fx:puff', 64, [[0, 0.8], [0.5, 0.5], [0.8, 0.15], [1, 0]]);
  radial('fx:dot', 32, [[0, 1], [0.45, 1], [0.6, 0.4], [1, 0]]);
  radial('fx:ring', 128, [[0, 0], [0.7, 0], [0.86, 1], [0.92, 0.7], [1, 0]]);
}
