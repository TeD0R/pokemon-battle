import { gsap } from 'gsap';
import { Container, Graphics, Text } from 'pixi.js';
import { hpColor, type Theme } from './theme';
import { FONT, worldTextResolution } from './fonts';

const HEIGHT = 12;

/**
 * HP bar drawn with Graphics. `displayHp` is what GSAP tweens; every update redraws
 * the fill (green → yellow → red) and the "HP x / y" number beside the colour.
 */
export class HpBar extends Container {
  private readonly bar = new Graphics();
  private readonly numbers: Text;
  private theme: Theme;
  private readonly maxHp: number;
  private readonly barWidth: number;
  displayHp: number;

  constructor(maxHp: number, barWidth: number, theme: Theme, textScale = 1) {
    super();
    this.maxHp = maxHp;
    this.barWidth = barWidth;
    this.theme = theme;
    this.displayHp = maxHp;
    this.numbers = new Text({
      text: '',
      resolution: worldTextResolution(),
      style: { fontFamily: FONT, fontSize: Math.round(15 * textScale), fontWeight: '500', fill: theme.textSecondary },
    });
    this.numbers.anchor.set(1, 0);
    this.numbers.position.set(barWidth, HEIGHT + 4);
    this.addChild(this.bar, this.numbers);
    this.redraw();
  }

  /** Tween to `hp`; the caller adds the returned tween to its timeline. */
  tweenTo(hp: number, duration = 0.5): gsap.core.Tween {
    return gsap.to(this, {
      displayHp: hp,
      duration,
      ease: 'power2.out',
      onUpdate: () => this.redraw(),
    });
  }

  /** Jump straight to `hp` (used by "Пропусни"). */
  set(hp: number): void {
    gsap.killTweensOf(this);
    this.displayHp = hp;
    this.redraw();
  }

  applyTheme(theme: Theme): void {
    this.theme = theme;
    this.numbers.style.fill = theme.textSecondary;
    this.redraw();
  }

  private redraw(): void {
    const hp = Math.max(0, Math.min(this.maxHp, this.displayHp));
    const ratio = this.maxHp > 0 ? hp / this.maxHp : 0;
    const w = this.barWidth * ratio;
    const r = HEIGHT / 2;

    this.bar.clear().roundRect(0, 0, this.barWidth, HEIGHT, r).fill(this.theme.hpTrack);
    if (w > 0) {
      // Clamp the radius so a sliver of HP still draws as a pill, not a glitch.
      this.bar.roundRect(0, 0, w, HEIGHT, Math.min(r, w / 2)).fill(hpColor(this.theme, ratio));
    }
    this.numbers.text = `HP ${Math.ceil(hp)} / ${this.maxHp}`;
  }
}
