import { Game } from './src/core/Game.js';

const canvas = document.getElementById('game-canvas');
const game = new Game(canvas);

game.init().catch((err) => {
  console.error('Failed to start Neon Survival:', err);
});
