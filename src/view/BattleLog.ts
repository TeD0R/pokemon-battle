import { Container, Text } from 'pixi.js';
import { FONT } from './fonts';
import type { Rect } from './layout';
import type { Theme } from './theme';

const GAP = 4;
/** Longest line before wrapping, in screen pixels (about 75 characters). */
const MAX_WIDTH = 560;

/**
 * The battle log on the stage (X6): the same lines the screen reader hears, centred in the
 * strip between the lower fighter's platform and the controls bar. The newest line is at
 * the bottom; the one before it sits above in the secondary colour when the strip has room
 * for both (otherwise only the newest is shown, and none when even that does not fit). Screen space, so it stays 15 px on a phone.
 * Canvas text is hidden from screen readers, which already hear these lines.
 */
export class BattleLog extends Container {
  private readonly last: Text;
  private readonly prev: Text;
  private band: Rect = { x: 0, y: 0, width: 0, height: 0 };
  private theme: Theme;

  constructor(theme: Theme) {
    super();
    this.label = 'battle-log';
    this.theme = theme;
    const make = () =>
      new Text({ text: '', style: { fontFamily: FONT, fontSize: 15, align: 'center', wordWrap: true, wordWrapWidth: MAX_WIDTH } });
    this.prev = make();
    this.last = make();
    for (const t of [this.prev, this.last]) t.anchor.set(0.5, 0);
    this.addChild(this.prev, this.last);
    this.visible = false;
    this.restyle();
  }

  push(line: string): void {
    this.prev.text = this.last.text;
    this.last.text = line;
    this.relayout();
  }

  clear(): void {
    this.prev.text = '';
    this.last.text = '';
    this.relayout();
  }

  /** `band`: the free strip in screen pixels (see `logBand`). */
  layout(band: Rect): void {
    this.band = band;
    this.relayout();
  }

  applyTheme(theme: Theme): void {
    this.theme = theme;
    this.restyle();
  }

  private restyle(): void {
    const stroke = { color: this.theme.background, width: 4, join: 'round' as const };
    this.last.style.fill = this.theme.text;
    this.last.style.fontWeight = '600';
    this.last.style.stroke = stroke;
    this.prev.style.fill = this.theme.textSecondary;
    this.prev.style.fontWeight = '500';
    this.prev.style.stroke = stroke;
  }

  private relayout(): void {
    const b = this.band;
    const wrap = Math.max(160, Math.min(MAX_WIDTH, b.width));
    this.last.style.wordWrapWidth = wrap;
    this.prev.style.wordWrapWidth = wrap;
    const cx = Math.round(b.x + b.width / 2);
    const bottom = b.y + b.height;
    // Whole pixels keep the text crisp.
    this.last.position.set(cx, Math.round(bottom - this.last.height));
    // Too little room (a small window, or 200 % zoom): show nothing rather than cover a
    // fighter. The live region and the numbers over the fighters still tell the story.
    this.last.visible = this.last.height <= b.height;
    const room = b.height - this.last.height - GAP;
    this.prev.visible = this.last.visible && this.prev.text !== '' && this.prev.height <= room;
    this.prev.position.set(cx, Math.round(this.last.y - GAP - this.prev.height));
  }
}
