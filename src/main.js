// Entry point: Phaser game config and scene boot
import GameScene from './scenes/GameScene.js';
import CRTPipeline from './pipelines/CRTPipeline.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#111111',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  physics: { default: 'arcade', arcade: { debug: false } }, // We will not use physics collisions; kept off
  pipeline: {
    'CRTPipeline': CRTPipeline
  },
  scene: [GameScene],
  pixelArt: true,
  roundPixels: true,
};

new Phaser.Game(config);

