import { Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import type { Fighter } from '../battle/types';
import { groundOf, SPRITE_SIZE, type WorldLayout } from './layout';
import type { Theme } from './theme';
import { HpBar } from './HpBar';
import { FONT, worldTextResolution } from './fonts';
import { opaqueTopRow } from './spriteBounds';

/**
 * One fighter: a soft shadow at its feet (it follows the sprite's jumps; the platform
 * under it belongs to the arena, X5), the sprite (anchor 0.5, so a mirrored sprite stays in place) and an info block
 * with the name and HP bar above it.
 * The container sits at the fighter's home position; effects move the children.
 * The sprite sits in `body`, whose pivot is on the ground line, so the idle breathing
 * (`body.scale.y`) keeps the feet planted while attacks move the sprite itself.
 */
export class PokemonView extends Container {
  readonly sprite: Sprite;
  readonly body = new Container();
  readonly shadow = new Graphics();
  /** The ground line (feet) below the view's origin; the shadow rests on it. */
  readonly groundY: number;
  private readonly platform: { rx: number; ry: number };
  readonly info = new Container();
  readonly hpBar: HpBar;
  private readonly nameText: Text;
  private readonly spriteScale: number;
  /** Top of the drawn Pokémon (first opaque pixel row), relative to the view's origin. */
  readonly headY: number;

  constructor(fighter: Fighter, texture: Texture, mirrored: boolean, layout: WorldLayout, theme: Theme) {
    super();
    const home = fighter.side === 'left' ? layout.left : layout.right;
    this.position.set(home.x, home.y);
    this.spriteScale = layout.spriteScale;

    this.sprite = new Sprite(texture);
    this.sprite.anchor.set(0.5);
    this.sprite.scale.set(mirrored ? -this.spriteScale : this.spriteScale, this.spriteScale);

    const g = groundOf(layout);
    this.groundY = g.y;
    this.platform = { rx: g.rx, ry: g.ry };
    this.shadow.position.set(0, g.y);
    this.body.position.set(0, g.y);
    this.body.pivot.set(0, g.y);
    this.body.addChild(this.sprite);

    this.nameText = new Text({
      text: fighter.pokemon.displayName,
      resolution: worldTextResolution(),
      style: { fontFamily: FONT, fontSize: Math.round(20 * layout.textScale), fontWeight: '700', fill: theme.text },
    });
    this.hpBar = new HpBar(fighter.maxHp, layout.barWidth, theme, layout.textScale);
    this.nameText.position.set(0, 0);
    this.hpBar.position.set(0, Math.round(30 * layout.textScale));
    this.info.addChild(this.nameText, this.hpBar);
    // Info block just above the drawn Pokémon: sprites have different transparent
    // padding, so measure the first opaque row (fallback: a third of the way down).
    const topRow = opaqueTopRow(texture) ?? SPRITE_SIZE / 3;
    const contentTop = (topRow - SPRITE_SIZE / 2) * this.spriteScale;
    this.headY = contentTop;
    const infoHeight = Math.round(66 * layout.textScale);
    // Never above the top edge of the world.
    const infoY = Math.max(-home.y + 6, Math.round(contentTop - 8 - infoHeight));
    this.info.position.set(-layout.barWidth / 2, infoY);

    this.addChild(this.shadow, this.body, this.info);
    this.drawShadow(theme);
  }

  applyTheme(theme: Theme): void {
    this.nameText.style.fill = theme.text;
    this.hpBar.applyTheme(theme);
    this.drawShadow(theme);
  }

  private drawShadow(theme: Theme): void {
    const { rx, ry } = this.platform;
    this.shadow.clear().ellipse(0, 0, rx * 0.6, ry * 0.7).fill({ color: theme.shadow, alpha: theme.shadowAlpha });
  }
}
