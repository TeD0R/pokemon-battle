import { Container, FederatedMouseEvent, Graphics, Rectangle, Text } from 'pixi.js';
import type { FederatedEvent } from 'pixi.js';
import type { Theme } from './theme';
import { FONT } from './fonts';

export type ButtonKind = 'prominent' | 'secondary';

export interface ButtonOptions {
  label: string;
  kind: ButtonKind;
  theme: Theme;
  onPress: () => void;
  /** Every label this button can show; the width fits the longest so it does not jump. */
  labels?: string[];
  /**
   * Put this button's shadow element first in Tab order. Pixi appends shadow elements
   * in the order they first appear, so a button shown later would otherwise come last
   * even when it sits above the others on screen.
   */
  tabFirst?: boolean;
  /**
   * Icon-only button: draws into `g` (centred at 0, 0) in the text colour, and `label`
   * becomes the accessible name only. Redrawn on every state or label change.
   */
  icon?: (g: Graphics, color: number) => void;
}

const HEIGHT = 44; // HIG minimum hit target
const PAD_X = 20;
const RADIUS = 12;
const FONT_SIZE = 17;

/**
 * A Pixi-drawn button with hover, pressed, focus and disabled states.
 * Pixi's accessibility layer gives it a shadow `<button>` for Tab, Enter and Space;
 * that element's name and `aria-disabled` are kept in sync here because Pixi sets
 * them only once, when it creates the element.
 */
export class Button extends Container {
  private readonly bg = new Graphics();
  private readonly ring = new Graphics();
  private readonly text: Text;
  private readonly iconGfx = new Graphics();
  private readonly drawIcon: ((g: Graphics, color: number) => void) | undefined;
  private readonly onPressCb: () => void;
  private readonly kind: ButtonKind;
  private theme: Theme;
  private labelText: string;
  private enabledFlag = true;
  private hovered = false;
  private pressed = false;
  private focused = false;
  private syncedDiv: HTMLElement | null | undefined = null;
  private readonly tabFirst: boolean;
  private focusPending = false;
  readonly buttonWidth: number;
  readonly buttonHeight = HEIGHT;

  constructor(opts: ButtonOptions) {
    super();
    this.kind = opts.kind;
    this.theme = opts.theme;
    this.labelText = opts.label;
    this.onPressCb = opts.onPress;
    this.tabFirst = opts.tabFirst ?? false;
    this.drawIcon = opts.icon;

    this.text = new Text({
      text: opts.label,
      style: { fontFamily: FONT, fontSize: FONT_SIZE, fontWeight: '600', fill: 0xffffff },
    });
    this.text.anchor.set(0.5);

    const widest = Math.max(
      ...(opts.labels ?? [opts.label]).map((l) => {
        this.text.text = l;
        return this.text.width;
      }),
    );
    this.text.text = opts.label;
    this.buttonWidth = this.drawIcon ? HEIGHT : Math.max(HEIGHT, Math.ceil(widest + PAD_X * 2));
    this.text.position.set(this.buttonWidth / 2, HEIGHT / 2);
    this.text.visible = !this.drawIcon;
    this.iconGfx.position.set(this.buttonWidth / 2, HEIGHT / 2);

    this.addChild(this.ring, this.bg, this.text, this.iconGfx);
    this.hitArea = new Rectangle(0, 0, this.buttonWidth, HEIGHT);

    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.accessible = true;
    this.accessibleType = 'button';
    this.accessibleTitle = opts.label;
    this.accessibleHint = opts.label;
    // Mouse and touch go to the canvas; the shadow button serves keyboard and screen readers.
    this.accessiblePointerEvents = 'none';

    this.on('pointertap', () => {
      if (this.enabledFlag) this.onPressCb();
    });
    this.on('pointerover', () => this.setHover(true));
    this.on('pointerout', () => {
      this.setHover(false);
      this.setPressed(false);
    });
    this.on('pointerdown', () => this.setPressed(true));
    this.on('pointerup', () => this.setPressed(false));
    this.on('pointerupoutside', () => this.setPressed(false));
    // The accessibility layer maps focus/blur of the shadow button to plain
    // (non-mouse) mouseover/mouseout events; real mice send FederatedMouseEvents.
    this.on('mouseover', (e: FederatedEvent) => {
      if (!(e instanceof FederatedMouseEvent)) this.setFocused(true);
    });
    this.on('mouseout', (e: FederatedEvent) => {
      if (!(e instanceof FederatedMouseEvent)) this.setFocused(false);
    });
    // Pixi may hand this button a new (pooled) shadow element; re-sync when it does.
    this.onRender = () => {
      if (this._accessibleDiv !== this.syncedDiv) this.syncA11y();
    };

    this.redraw();
  }

  get label(): string {
    return this.labelText;
  }

  set label(value: string) {
    if (value === this.labelText) return;
    this.labelText = value;
    this.text.text = value;
    this.accessibleTitle = value;
    this.accessibleHint = value;
    this.syncA11y();
    if (this.drawIcon) this.redraw();
  }

  get enabled(): boolean {
    return this.enabledFlag;
  }

  set enabled(value: boolean) {
    if (value === this.enabledFlag) return;
    this.enabledFlag = value;
    this.cursor = value ? 'pointer' : 'default';
    if (!value) this.pressed = false;
    this.redraw();
    this.syncA11y();
  }

  /**
   * Move keyboard focus to this button. Pixi creates the shadow element on its next
   * render after the button becomes visible, so the focus may land a frame later.
   */
  requestFocus(): void {
    this.focusPending = true;
    this.syncA11y();
  }

  applyTheme(theme: Theme): void {
    this.theme = theme;
    this.redraw();
  }

  private setHover(v: boolean): void {
    this.hovered = v;
    this.redraw();
  }

  private setPressed(v: boolean): void {
    this.pressed = v && this.enabledFlag;
    this.redraw();
  }

  private setFocused(v: boolean): void {
    this.focused = v;
    this.redraw();
  }

  private syncA11y(): void {
    const div = this._accessibleDiv;
    this.syncedDiv = div;
    if (!div) return;
    // The canvas draws the focus ring (outside the button, in the theme colour);
    // the transparent shadow element would add a second, browser-drawn one.
    div.style.outline = 'none';
    div.title = this.labelText;
    div.setAttribute('aria-label', this.labelText);
    if (this.enabledFlag) div.removeAttribute('aria-disabled');
    else div.setAttribute('aria-disabled', 'true');
    const parent = div.parentNode;
    if (this.tabFirst && parent && parent.firstChild !== div) parent.insertBefore(div, parent.firstChild);
    if (this.focusPending && div.isConnected) {
      this.focusPending = false;
      div.focus();
    }
  }

  private redraw(): void {
    const t = this.theme;
    const prominent = this.kind === 'prominent';
    const fill = prominent ? t.prominentFill : t.secondaryFill;
    const ink = prominent ? t.prominentText : t.secondaryText;
    this.text.style.fill = ink;
    if (this.drawIcon) this.drawIcon(this.iconGfx.clear(), ink);

    this.bg.clear().roundRect(0, 0, this.buttonWidth, HEIGHT, RADIUS).fill(fill);
    if (this.enabledFlag && (this.pressed || this.hovered)) {
      // Darken on press, lighten/darken slightly on hover (overlay keeps the token colours).
      const overlay = this.pressed ? 0x000000 : t.name === 'dark' ? 0xffffff : 0x000000;
      const alpha = this.pressed ? 0.22 : 0.1;
      this.bg.roundRect(0, 0, this.buttonWidth, HEIGHT, RADIUS).fill({ color: overlay, alpha });
    }

    this.ring.clear();
    if (this.focused) {
      this.ring
        .roundRect(-4, -4, this.buttonWidth + 8, HEIGHT + 8, RADIUS + 4)
        .stroke({ width: 3, color: t.focusRing });
    }

    // Disabled: dimmed, not hidden. The focus ring stays fully visible.
    this.bg.alpha = this.enabledFlag ? 1 : 0.4;
    this.text.alpha = this.enabledFlag ? 1 : 0.45;
    this.iconGfx.alpha = this.text.alpha;
  }
}
