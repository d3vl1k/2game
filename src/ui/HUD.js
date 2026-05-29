/**
 * HUD — health bar, score, wave display + micro-animations.
 */
export class HUD {
  constructor() {
    this.healthFill = document.getElementById('health-fill');
    this.healthText = document.getElementById('health-text');
    this.healthWrap = document.querySelector('.health-wrap');
    this.scoreValue = document.getElementById('score-value');
    this.waveValue = document.getElementById('wave-value');
    this.scoreStat = document.querySelector('.score-stat');
    this.waveStat = document.querySelector('.wave-stat');
    this.hudEl = document.getElementById('hud');
    this._lastHp = 100;
  }

  setVisible(visible) {
    this.hudEl.classList.toggle('hud-active', visible);
    this.hudEl.style.opacity = visible ? '1' : '0.35';
  }

  updateHealth(current, max) {
    const pct = Math.max(0, (current / max) * 100);
    this.healthFill.style.width = `${pct}%`;
    this.healthText.textContent = Math.ceil(current);

    if (pct < 30) {
      this.healthFill.style.background = 'linear-gradient(90deg, #5c1a1a, #ff3333)';
      this.healthFill.style.boxShadow = '0 0 15px #ff3333';
    } else {
      this.healthFill.style.background = 'linear-gradient(90deg, #1a5c1a, #39ff14)';
      this.healthFill.style.boxShadow = '0 0 15px #39ff14';
    }

    this._lastHp = current;
  }

  flashDamage() {
    this.healthWrap?.classList.remove('damage-flash');
    void this.healthWrap?.offsetWidth;
    this.healthWrap?.classList.add('damage-flash');
  }

  updateScore(score) {
    this.scoreValue.textContent = score;
  }

  pulseScore() {
    this.scoreStat?.classList.remove('stat-pop');
    void this.scoreStat?.offsetWidth;
    this.scoreStat?.classList.add('stat-pop');
  }

  updateWave(wave) {
    this.waveValue.textContent = wave;
  }

  pulseWave() {
    this.waveStat?.classList.remove('stat-pop');
    void this.waveStat?.offsetWidth;
    this.waveStat?.classList.add('stat-pop');
  }
}
