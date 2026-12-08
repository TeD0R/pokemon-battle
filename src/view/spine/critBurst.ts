// Spine crit effect, dev server only: the Spine Runtimes licence asks every user to hold a
// Spine licence (see README, "Spine"). main.ts loads this module through a dynamic import
// under `import.meta.env.DEV`, so production builds carry no Spine code; a Vite plugin
// (vite.config.ts) fails the build if they ever do. The skeleton, atlas and image are made by
// scripts/gen-crit-burst.mjs, not in the Spine Editor.
import { Assets, type Texture } from 'pixi.js';
import {
  AtlasAttachmentLoader,
  SkeletonJson,
  Spine,
  SpineTexture,
  TextureAtlas,
  type SkeletonData,
} from '@esotericsoftware/spine-pixi-v8';
import type { CritEffect } from '../effects';
import skeletonJson from './crit-burst.json';
import atlasText from './crit-burst.atlas?raw';
import pageUrl from './crit-burst.png?url';

export const CRIT_ANIMATION = 'burst';

/** The hand-written atlas and skeleton, parsed; page textures are attached by `loadCritBurst`. */
export function parseCritBurst(): { atlas: TextureAtlas; data: SkeletonData } {
  const atlas = new TextureAtlas(atlasText);
  const data = new SkeletonJson(new AtlasAttachmentLoader(atlas)).readSkeletonData(skeletonJson);
  return { atlas, data };
}

/**
 * One burst per crit, drawn in the layer at the defender's centre and tinted with the crit
 * colour. GSAP owns its clock (`autoUpdate: false`, `spine.update` from a tween), so ×2,
 * „Пропусни“ (`progress(1)`) and the scene's `killAll` apply to it like to every other tween.
 */
export function createCritEffect(data: SkeletonData): CritEffect {
  const animation = data.findAnimation(CRIT_ANIMATION);
  if (!animation) throw new Error(`Spine animation "${CRIT_ANIMATION}" is missing`);
  const duration = animation.duration;

  return (tl, spot, at) => {
    const spine = new Spine({ skeletonData: data, autoUpdate: false });
    spine.label = 'crit-burst';
    spine.position.set(spot.x, spot.y);
    spine.scale.set(spot.scale);
    const c = spot.color;
    spine.skeleton.color.set(((c >> 16) & 0xff) / 255, ((c >> 8) & 0xff) / 255, (c & 0xff) / 255, 1);
    spine.state.setAnimation(0, CRIT_ANIMATION, false);
    spine.visible = false;
    spot.layer.addChild(spine);

    const clock = { t: 0 };
    let applied = 0;
    tl.to(
      clock,
      {
        t: duration,
        duration,
        ease: 'none',
        onStart: () => {
          spine.visible = true;
        },
        onUpdate: () => {
          spine.update(clock.t - applied);
          applied = clock.t;
        },
        onComplete: () => spine.destroy(),
      },
      at,
    );
  };
}

/** Parses the effect and loads its page image (linear filtering, from the atlas). */
export async function loadCritBurst(): Promise<CritEffect> {
  const { atlas, data } = parseCritBurst();
  const texture = await Assets.load<Texture>({ src: pageUrl, data: { alphaMode: 'premultiply-alpha-on-upload' } });
  for (const page of atlas.pages) page.setTexture(SpineTexture.from(texture.source));
  return createCritEffect(data);
}
