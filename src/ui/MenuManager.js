/**
 * Overlay menus — start, pause, game over with transitions.
 */
export class MenuManager {
  constructor(game) {
    this.game = game;

    this.startScreen = document.getElementById('start-screen');
    this.pauseMenu = document.getElementById('pause-menu');
    this.gameOverScreen = document.getElementById('game-over-screen');
    this.finalScore = document.getElementById('final-score');
    this.finalWave = document.getElementById('final-wave');

    document.getElementById('btn-start').addEventListener('click', () => game.start());
    document.getElementById('btn-resume').addEventListener('click', () => game.resume());
    document.getElementById('btn-restart').addEventListener('click', () => game.restart());
    document.getElementById('btn-restart-pause').addEventListener('click', () => game.restart());
  }

  showStart() {
    this._hideAll();
    this._showOverlay(this.startScreen);
  }

  showPause() {
    this._showOverlay(this.pauseMenu);
  }

  hidePause() {
    this._hideOverlay(this.pauseMenu);
  }

  showGameOver(score, wave) {
    this._hideAll();
    this.finalScore.textContent = score;
    this.finalWave.textContent = wave;
    this._showOverlay(this.gameOverScreen);
  }

  hideAll() {
    this._hideAll();
  }

  _showOverlay(el) {
    el.classList.add('visible');
    const panel = el.querySelector('.neon-panel');
    panel?.classList.remove('panel-enter');
    void panel?.offsetWidth;
    panel?.classList.add('panel-enter');
  }

  _hideOverlay(el) {
    el.classList.remove('visible');
    el.querySelector('.neon-panel')?.classList.remove('panel-enter');
  }

  _hideAll() {
    for (const el of [this.startScreen, this.pauseMenu, this.gameOverScreen]) {
      this._hideOverlay(el);
    }
  }
}
