import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { BattleScene } from './scenes/BattleScene';
import { BootScene } from './scenes/BootScene';
import { GameOverScene } from './scenes/GameOverScene';
import { PlacementScene } from './scenes/PlacementScene';
import { layout } from './view/boardLayout';
import { applyPageBackground } from './view/pageBackground';

applyPageBackground();

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: layout.width,
  height: layout.height,
  // See-through canvas: the page background image shows behind each scene's translucent panel.
  transparent: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, PlacementScene, BattleScene, GameOverScene],
});
