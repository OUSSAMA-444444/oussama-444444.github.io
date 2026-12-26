# Oussama Touate — AI & Machine Learning

[Portfolio](https://oussama-444444.github.io/) · [Guided tour](https://oussama-444444.github.io/?film)

A personal portfolio built with Vite, GSAP, ScrollTrigger and Lenis. Animated cursors assemble the page as you scroll. Press **F** to toggle the guided tour, or select **Building** to reveal everything immediately. The portrait follows a mouse or pen. The eyes lead, then the head and chest follow. On a left turn the collar shifts with the chest, the left side of the portrait recedes, and the opposite shoulder comes forward. The breeze enters from the red-lit side and lifts the outer curls. Touch screens keep the gentle breathing, breeze and blinks without tracking taps. Reduced motion leaves the photograph still.

## Development

Use Node.js 22.12 or later. Run `npm ci` and `npm run dev` to start locally. Run `npm run build` followed by `npm run preview` to check the production build.

The hero and contact details live in `index.html`. Edit project descriptions and previews in `projects.js`, experience in `main.js` and animation settings in `build.js`. The hero reads public repository and authored commit counts from GitHub’s public REST API on load and every five minutes while visible. Commit search reflects indexed public commits on default branches. If GitHub is unreachable or rate-limited, each counter retains its last successful value in the browser or uses the HTML snapshot. No token is needed.

The portrait uses a depth grid fitted to the 1254 × 1254 image. Tune the portrait in `portrait-config.js`. The `head.left` and `head.right` limits are degrees from the photographed pose. Increase `head.sensitivity` for more turn midway to the screen edge. It preserves those limits. The `response` values set milliseconds to roughly 80% of a step at critical damping. In development, add `?portraitDebug` to see yaw and pitch in degrees, eye landmarks and joint pivots. Leaving the hero releases the gaze. Browsers without WebGL keep the original still photo. Run `node --test` to check timing, pose transitions and the depth grid.

The Pages workflow automatically builds and publishes `dist/` after a push to `main`.

## Visuals

The portrait is an AI-assisted interpretation of my own photograph. The MRI examples come from [The Tumor Paradox](https://github.com/OUSSAMA-444444/the-tumor-paradox), based on the Cheng Brain Tumor Dataset. Project previews use illustrative dashboard values. The Mobility Copilot comparison shows a prototype with fictional train times.


© 2026 Oussama Touate. All rights reserved.
