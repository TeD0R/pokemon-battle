import { Container, Graphics, Sprite, Text, Texture, type DestroyOptions } from 'pixi.js';
import type { GifSprite } from 'pixi.js/gif';
import type { Fighter } from '../battle/types';
import { groundOf, SPRITE_SIZE, type WorldLayout } from './layout';
import type { Theme } from './theme';
import { gifSprite, type SpriteArt } from './gifSprites';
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
  /** The sprite again when it is an animated GIF (X9), for `destroy`. */
  private readonly gif: GifSprite | null = null;
  /** The ground line (feet) below the view's origin; the shadow rests on it. */
  readonly groundY: number;
  private readonly platform: { rx: number; ry: number };
  readonly info = new Container();
  readonly hpBar: HpBar;
  private readonly nameText: Text;
  private readonly spriteScale: number;
  /** Top of the drawn Pokémon (first opaque pixel row), relative to the view's origin. */
  readonly headY: number;

  /** `playing`: a GIF animates (false under reduced motion: it shows its first frame). */
  constructor(fighter: Fighter, art: SpriteArt, mirrored: boolean, layout: WorldLayout, theme: Theme, playing = true) {
    super();
    const home = fighter.side === 'left' ? layout.left : layout.right;
    this.position.set(home.x, home.y);
    this.spriteScale = layout.spriteScale;

    const g = groundOf(layout);
    // Top of the drawn Pokémon, relative to the view's origin.
    let contentTop: number;
    if (art instanceof Texture) {
      this.sprite = new Sprite(art);
      this.sprite.anchor.set(0.5);
      // Sprites have different transparent padding in their 96 × 96 box, so measure the
      // first opaque row (fallback: a third of the way down).
      const topRow = opaqueTopRow(art) ?? SPRITE_SIZE / 3;
      contentTop = (topRow - SPRITE_SIZE / 2) * this.spriteScale;
    } else {
      // A GIF is cropped to the Pokémon at the same pixel size: its bottom edge goes on the
      // ground line, at rest position (0, 0) like the still sprite.
      this.gif = gifSprite(art, playing);
      this.sprite = this.gif;
      const h = art.height * this.spriteScale;
      this.sprite.anchor.set(0.5, 1 - g.y / h);
      contentTop = g.y - h;
    }
    this.sprite.scale.set(mirrored ? -this.spriteScale : this.spriteScale, this.spriteScale);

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
    // Info block just above the drawn Pokémon.
    this.headY = contentTop;
    const infoHeight = Math.round(66 * layout.textScale);
    // Never above the top edge of the world.
    const infoY = Math.max(-home.y + 6, Math.round(contentTop - 8 - infoHeight));
    this.info.position.set(-layout.barWidth / 2, infoY);

    this.addChild(this.shadow, this.body, this.info);
    this.drawShadow(theme);
  }

  /**
   * `GifSprite.destroy(x)` treats any truthy `x` (such as `{ children: true }`) as "destroy
   * the GIF data too", but that data sits in the Assets cache for replays: keep it.
   */
  override destroy(options?: DestroyOptions): void {
    this.gif?.destroy(false);
    super.destroy(options);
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
