import * as THREE from 'three';
import { Renderer } from './Renderer.js';
import { SceneSetup } from './SceneSetup.js';
import { GameCamera } from './Camera.js';
import { Lights } from './Lights.js';
import { Input } from './Input.js';
import { AssetLoader } from '../loaders/AssetLoader.js';
import { MapLoader } from '../loaders/MapLoader.js';
import { Player } from '../entities/Player.js';
import { createEnemyTemplate } from '../entities/Enemy.js';
import { MovementSystem } from '../systems/MovementSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { WaveSystem } from '../systems/WaveSystem.js';
import { VisualEffects } from '../systems/VisualEffects.js';
import { EnvironmentAnimator } from '../systems/EnvironmentAnimator.js';
import { HUD } from '../ui/HUD.js';
import { MenuManager } from '../ui/MenuManager.js';

/** Game states */
const State = {
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'gameover',
};

/**
 * Main game orchestrator — loop, state, subsystems.
 */
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.state = State.MENU;
    this.score = 0;
    this.mapBounds = 22;

    this.renderer = new Renderer(canvas);
    this.sceneSetup = new SceneSetup();
    this.scene = this.sceneSetup.instance;
    this.camera = new GameCamera();
    this.lights = new Lights(this.scene);
    this.input = new Input();

    this.assetLoader = new AssetLoader();
    this.mapLoader = new MapLoader(this.assetLoader);
    this.player = new Player();
    this.movementSystem = new MovementSystem();
    this.combatSystem = new CombatSystem();
    this.waveSystem = null;
    this.visualEffects = null;
    this.environmentAnimator = null;
    this.hud = new HUD();
    this.menuManager = new MenuManager(this);

    this.clock = new THREE.Clock();
    this._enemyList = [];
    this._pulseMesh = null;
    this._pulseWasActive = false;

    this._onResize = this._onResize.bind(this);
    this._animate = this._animate.bind(this);
  }

  async init() {
    this.input.attach();
    window.addEventListener('resize', this._onResize);

    const mapData = await this.mapLoader.load(this.scene);
    this.mapBounds = mapData.bounds;
    this.environmentAnimator = new EnvironmentAnimator(this.scene, mapData.props || []);

    this.visualEffects = new VisualEffects(this.scene);

    await this.player.load(this.assetLoader);
    this.scene.add(this.player.group);

    const enemyTemplate = await createEnemyTemplate(this.assetLoader);
    this.waveSystem = new WaveSystem(this.scene, enemyTemplate);
    this.waveSystem.setMapBounds(this.mapBounds);
    this.waveSystem.setSpawnPoints(mapData.spawnPoints || []);
    this.waveSystem.onEnemySpawn = (point) => {
      this.visualEffects.spawnDoorSpawn(point.x, point.y ?? 0.5, point.z);
    };
    this.waveSystem.onWaveStart = (wave) => {
      this.hud.updateWave(wave);
      this.hud.pulseWave();
    };
    this.waveSystem.onWaveComplete = () => {
      this.score += 50 * this.waveSystem.wave;
      this.hud.updateScore(this.score);
      this.hud.pulseScore();
    };

    this._createPulseEffect();
    this.menuManager.showStart();
    this.hud.setVisible(false);

    this.clock.start();
    requestAnimationFrame(this._animate);
  }

  _createPulseEffect() {
    const geo = new THREE.RingGeometry(0.5, 2.8, 24);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00f5ff,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    this._pulseMesh = new THREE.Mesh(geo, mat);
    this._pulseMesh.rotation.x = -Math.PI / 2;
    this._pulseMesh.position.y = 0.05;
    this._pulseMesh.visible = false;
    this.scene.add(this._pulseMesh);
  }

  start() {
    this.restart();
    this.menuManager.hideAll();
    this.state = State.PLAYING;
    this.hud.setVisible(true);
  }

  resume() {
    if (this.state === State.PAUSED) {
      this.state = State.PLAYING;
      this.menuManager.hidePause();
      this.clock.start();
    }
  }

  restart() {
    this.score = 0;
    this.player.reset();
    this.combatSystem.reset();
    this.waveSystem.reset();
    this.camera.reset();
    this._pulseWasActive = false;
    this.hud.updateScore(0);
    this.hud.updateWave(0);
    this.hud.updateHealth(this.player.hp, this.player.maxHp);
    this.menuManager.hideAll();
    this.state = State.PLAYING;
    this.hud.setVisible(true);
    this.clock.start();
  }

  _gameOver() {
    this.state = State.GAME_OVER;
    this.camera.addShake(0.35, 0.5);
    this.menuManager.showGameOver(this.score, this.waveSystem.wave);
    this.hud.setVisible(false);
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.resize(w, h);
    this.camera.resize(w / h);
  }

  _collectAliveEnemies() {
    this._enemyList.length = 0;
    for (const e of this.waveSystem.pool) {
      if (e.isAlive) this._enemyList.push(e);
    }
    return this._enemyList;
  }

  _updateAtmosphere(delta) {
    this.environmentAnimator?.update(delta);
    this.visualEffects?.update(delta);
    this.lights.update(this.player.position, delta);
  }

  _update(delta) {
    this._updateAtmosphere(delta);

    if (this.state === State.MENU) {
      this.camera.follow(this.player.position, 0, delta);
      return;
    }

    const pauseToggle = this.input.update(delta);
    if (pauseToggle) {
      if (this.state === State.PLAYING) {
        this.state = State.PAUSED;
        this.menuManager.showPause();
        this.clock.stop();
        return;
      }
      if (this.state === State.PAUSED) {
        this.resume();
        return;
      }
    }

    if (this.state !== State.PLAYING) {
      if (this.state === State.GAME_OVER) {
        this.camera.follow(this.player.position, this.player.group.rotation.y, delta);
      }
      return;
    }

    this.movementSystem.update(delta, this.player, this.input, this.mapBounds);
    this.waveSystem.update(delta);

    const enemies = this._collectAliveEnemies();
    this.combatSystem.update(
      delta,
      this.player,
      enemies,
      (enemy) => {
        this.score += 10 + this.waveSystem.wave * 5;
        this.hud.updateScore(this.score);
        this.hud.pulseScore();
        this.visualEffects.spawnDeath(
          enemy.position.x,
          enemy.position.y,
          enemy.position.z
        );
        this.camera.addShake(0.12, 0.15);
      },
      (damage) => {
        this.player.takeDamage(damage);
        this.hud.updateHealth(this.player.hp, this.player.maxHp);
        this.hud.flashDamage();
        this.camera.addShake(0.22, 0.3);
        if (!this.player.isAlive) this._gameOver();
      }
    );

    if (this._pulseMesh) {
      const active = this.combatSystem.pulseActive;
      this._pulseMesh.visible = active;
      if (active) {
        this._pulseMesh.position.x = this.player.position.x;
        this._pulseMesh.position.z = this.player.position.z;
        const phase = 1 - this.combatSystem.pulseTimer / 0.75;
        const scale = 1 + phase * 0.35;
        this._pulseMesh.scale.set(scale, scale, 1);
        this._pulseMesh.material.opacity = 0.2 + Math.sin(phase * Math.PI) * 0.25;
      }
      if (active && !this._pulseWasActive) {
        this.camera.addShake(0.06, 0.1);
      }
      this._pulseWasActive = active;
    }

    this.camera.follow(this.player.position, this.player.group.rotation.y, delta);
    this.hud.updateHealth(this.player.hp, this.player.maxHp);
  }

  _animate() {
    requestAnimationFrame(this._animate);
    const delta = Math.min(this.clock.getDelta(), 0.05);
    this._update(delta);
    this.renderer.render(this.scene, this.camera.instance);
  }
}
