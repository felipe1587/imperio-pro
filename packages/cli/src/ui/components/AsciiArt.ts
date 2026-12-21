/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Imperio Pro terminal identity, drawn from the clean logo
 * (docs/assets/imperio-pro-logo.svg): the neon `</>` code symbol inside a
 * circuit ring with node terminals (`o─╮ ╭─o`) and the IMPERIO PRO
 * wordmark. The compact long art (the opening header) adds the hooded
 * figure with glowing eyes (`● ●`) and the SECURE · CONTAIN · PROTECT
 * seal line from the Império Secure visual, in the same neon register.
 * No shield, no lightning bolt, no cat, no third-party mark.
 *
 * Widths (columns): long 65, short 41, tiny 14, compact long 59,
 * compact short 29, compact tiny 5. The compact long art therefore fits
 * an 80-column terminal together with the header padding.
 */

export const shortAsciiLogo = `
█████ █   █ ████  █████ ████  █████  ███
  █   ██ ██ █   █ █     █   █   █   █   █
  █   █ █ █ ████  ████  ████    █   █   █
  █   █   █ █     █     █ █     █   █   █
█████ █   █ █     █████ █  █  █████  ███
o─╮ ╭─o  </>  ── AI CODING AGENT ──
`;

export const longAsciiLogo = `
█████ █   █ ████  █████ ████  █████  ███        ████  ████   ███
  █   ██ ██ █   █ █     █   █   █   █   █       █   █ █   █ █   █
  █   █ █ █ ████  ████  ████    █   █   █       ████  ████  █   █
  █   █   █ █     █     █ █     █   █   █       █     █ █   █   █
█████ █   █ █     █████ █  █  █████  ███        █     █  █   ███
o─╮ ╭─o   </>   ───── AI CODING AGENT ─────   ╱│╱│╱╲
`;

export const tinyAsciiLogo = `
   o──╮ ╭──o
  ╭───╯ ╰───╮
 ╭─╯  </>  ╰─╮
 │           │
 ╰─╮       ╭─╯
  ╰───╮ ╭───╯
   o──╯ ╰──o
  IMPERIO PRO
`;

export const shortAsciiLogoCompactText = `
o╮ ╭o ╦ ╔╦╗ ╦═╗ ╔═╗ ╦═╗ ╦ ╔═╗
╰</>╯ ║ ║║║ ╠═╝ ╠═  ╠╦╝ ║ ║ ║
╭   ╮ ╩ ╩ ╩ ╩   ╚═╝ ╩╚═ ╩ ╚═╝
o╯ ╰o ── AI CODING AGENT ──
`;

export const longAsciiLogoCompactText = `
  o─╮ ╭─o   ╦ ╔╦╗ ╦═╗ ╔═╗ ╦═╗ ╦ ╔═╗  ╔═╗ ╦═╗ ╔═╗    ╭───╮
 ╭─╯</>╰─╮  ║ ║║║ ╠═╝ ╠═  ╠╦╝ ║ ║ ║  ╠═╝ ╠╦╝ ║ ║   ╱ ● ● ╲
 ╰─╮   ╭─╯  ╩ ╩ ╩ ╩   ╚═╝ ╩╚═ ╩ ╚═╝  ╩   ╩╚═ ╚═╝   │  ▽  │
  o─╯ ╰─o   ── SECURE · CONTAIN · PROTECT ──        ╰───╯
`;

export const tinyAsciiLogoCompactText = `
o╮ ╭o
╰</>╯
╭   ╮
o╯ ╰o
`;
