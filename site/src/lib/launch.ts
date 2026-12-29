// Whether this build shows the whole site, or the front page alone as the live site did before its launch. The dev
// server always shows the whole site. site/launch.ts is the switch, and vite.config.ts writes its answer in here.

/** True once the site is launched, and on the dev server and in a build made to preview the launch. */
export const launched: boolean = import.meta.env.launched;
