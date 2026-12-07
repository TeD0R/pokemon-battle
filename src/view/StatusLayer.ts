import { gsap } from 'gsap';
import { Container, Graphics, Text } from 'pixi.js';
import { Button } from './Button';
import { placeCentred, type Anchor, type Rect } from './layout';
import type { Theme } from './theme';
import { FONT } from './fonts';

export type StatusMode =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  /** `anchor`: the free spot to centre the line on (see `winnerAnchor`). */
  | { kind: 'winner'; name: string; anchor: Anchor }
  | { kind: 'hidden' };

const PAD = 20;
const GAP = 14;

/**
 * Screen-space message panel centred over the battlefield: idle hint, loader,
 * error with "Опитай пак", and "X печели!". Screen space keeps its text and the
 * retry button at full size on a phone, whatever the world scale is.
 */
export class StatusLayer extends Container {
  private readonly pill = new Graphics();
  private readonly spinner = new Graphics();
  private readonly message: Text;
  readonly retry: Button;
  private theme: Theme;
  private mode: StatusMode = { kind: 'hidden' };
  private spin: gsap.core.Tween | null = null;
  private pop: gsap.core.Tween | null = null;
  private area: Rect = { x: 0, y: 0, width: 0, height: 0 };

  constructor(theme: Theme, onRetry: () => void) {
    super();
    this.label = 'status-layer';
    this.theme = theme;
    this.message = new Text({
      text: '',
      style: { fontFamily: FONT, fontSize: 17, fill: theme.text, align: 'center', wordWrap: true, wordWrapWidth: 420 },
    });
    this.message.anchor.set(0.5, 0);
    // The panel sits above the controls bar, so its button comes first in Tab order.
    this.retry = new Button({ label: 'Опитай пак', kind: 'prominent', theme, onPress: onRetry, tabFirst: true });
    this.addChild(this.pill, this.spinner, this.message, this.retry);
    this.show({ kind: 'idle' });
  }

  show(mode: StatusMode): void {
    this.mode = mode;
    this.spin?.kill();
    this.spin = null;
    this.pop?.kill();
    this.pop = null;
    this.scale.set(1);
    this.alpha = 1;

    this.visible = mode.kind !== 'hidden';
    this.spinner.visible = mode.kind === 'loading';
    this.retry.visible = mode.kind === 'error';
    this.restyle();

    switch (mode.kind) {
      case 'idle':
        this.message.text = 'Натиснете „Нова битка“, за да започне битка.';
        break;
      case 'loading':
        this.message.text = 'Зареждане…';
        this.spin = gsap.to(this.spinner, { rotation: `+=${Math.PI * 2}`, duration: 0.9, ease: 'none', repeat: -1 });
        break;
      case 'error':
        this.message.text = mode.message;
        // A keyboard or screen-reader user (focus on one of the buttons) lands on the
        // fix, like a default button; a mouse user's focus is not moved.
        if (document.activeElement instanceof HTMLButtonElement) this.retry.requestFocus();
        break;
      case 'winner':
        this.message.text = `${mode.name} печели!`;
        this.pop = gsap.from(this, { alpha: 0, duration: 0.35, ease: 'power2.out' });
        break;
      case 'hidden':
        this.message.text = '';
        break;
    }
    this.relayout();
  }

  /** Centre over `area` (the battlefield's rectangle in screen pixels). */
  layout(area: Rect): void {
    this.area = area;
    this.relayout();
  }

  /**
   * New colours only. Unlike show(), it does not move focus to "Опитай пак" or replay the
   * winner fade-in, so a system appearance switch changes nothing but the colours.
   */
  applyTheme(theme: Theme): void {
    this.theme = theme;
    this.retry.applyTheme(theme);
    this.restyle();
    this.relayout();
  }

  /** Text style for the current mode and theme. */
  private restyle(): void {
    const kind = this.mode.kind;
    const style = this.message.style;
    style.fontSize = kind === 'winner' ? 30 : 17;
    style.fontWeight = kind === 'winner' ? '800' : '500';
    style.fill = kind === 'error' ? this.theme.error : kind === 'idle' ? this.theme.textSecondary : this.theme.text;
    // The winner line has no panel (it would hide the name below it on short screens);
    // an outline in the background colour keeps it legible over a sprite instead.
    style.stroke = kind === 'winner' ? { color: this.theme.background, width: 6, join: 'round' } : { width: 0 };
  }

  private relayout(): void {
    const a = this.area;
    this.message.style.wordWrapWidth = Math.max(160, Math.min(420, a.width - 2 * PAD - 32));

    // Stack: [spinner] message [retry], centred on x = 0.
    let y = 0;
    if (this.spinner.visible) {
      this.spinner.clear().arc(0, 0, 14, 0, Math.PI * 1.5).stroke({ width: 4, color: this.theme.prominentFill, cap: 'round' });
      this.spinner.position.set(0, y + 14);
      y += 28 + GAP;
    }
    this.message.position.set(0, y);
    y += this.message.height;
    if (this.retry.visible) {
      y += GAP;
      this.retry.position.set(-this.retry.buttonWidth / 2, y);
      y += this.retry.buttonHeight;
    }

    const contentW = Math.max(this.message.width, this.retry.visible ? this.retry.buttonWidth : 0, this.spinner.visible ? 28 : 0);
    const w = contentW + PAD * 2;
    const h = y + PAD * 2;
    this.pill.clear();
    if (this.mode.kind !== 'winner') {
      this.pill.roundRect(-w / 2, -PAD, w, h, 16).fill({ color: this.theme.background, alpha: 0.92 });
    }

    // Centre the stack in the area. The winner line goes to the edge on the loser's side
    // instead, so it never covers the winner's name, HP or sprite. Whole pixels keep the text crisp.
    if (this.mode.kind === 'winner') {
      const w = this.message.width;
      const p = placeCentred(a, this.mode.anchor, w, this.message.height, PAD);
      this.position.set(Math.round(p.x + w / 2), Math.round(p.y));
    } else {
      this.position.set(Math.round(a.x + a.width / 2), Math.round(a.y + (a.height - y) / 2));
    }
  }
}
