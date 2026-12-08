import { Text } from 'pixi.js';
import type { Insets } from './ControlsBar';
import { FONT } from './fonts';
import type { Theme } from './theme';

const MARGIN = 12;

/**
 * Small "seed 48213" in the top trailing corner, in screen space so it stays 13 px
 * at any world scale. Shows the seed of the battle on screen (also in the error
 * state, so a failed battle can be reported); hidden before the first battle.
 */
export class SeedLabel extends Text {
  constructor(theme: Theme) {
    super({ text: '', style: { fontFamily: FONT, fontSize: 13, fontWeight: '500', fill: theme.textSecondary } });
    this.label = 'seed-label';
    this.anchor.set(1, 0);
    this.visible = false;
  }

  set seed(value: number | null) {
    this.visible = value !== null;
    this.text = value === null ? '' : `seed ${value}`;
  }

  applyTheme(theme: Theme): void {
    this.style.fill = theme.textSecondary;
  }

  layout(width: number, insets: Insets): void {
    this.position.set(Math.round(width - insets.right - MARGIN), Math.round(insets.top + MARGIN));
  }
}
