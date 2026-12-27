import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { BattleScene } from './scenes/BattleScene';
import { BootScene } from './scenes/BootScene';
import { GameOverScene } from './scenes/GameOverScene';
import { PlacementScene } from './scenes/PlacementScene';
import { createBackdrop } from './view/pageBackground';
import { canvasConfig, followWindow } from './view/viewport';

createBackdrop();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  // See-through canvas: the page background image shows behind each scene.
  transparent: true,
  scale: canvasConfig(),
  scene: [BootScene, MenuScene, PlacementScene, BattleScene, GameOverScene],
});

followWindow(game);
