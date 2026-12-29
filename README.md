# Denis Komarov

Personal website of Denis Komarov.

## Files

- `index.html`: the English page. `assets/css/site.css`, `assets/js/site.js`: styles and behaviour.
- `translations/`: the RU, IT, DE texts, keyed by the English text; `unchanged.json` lists the names that are not translated.
- `ru/`, `it/`, `de/`: built pages, do not edit them by hand.
- `docs/PORTFOLIO_CONTENT.md`: requirements and test cases; change it before the code.
- After editing the page, a translation, a style or a script run `python3 scripts/check_assets.py --write`.
- `tests/`: the browser check, also run on every pull request: `cd tests && npm ci && npm test && npm run speed` (set `CHROME_PATH` if Chrome is not installed in the usual place).
- `assets/css/touch.css`: phones, tablets, the light version for slow devices (class `is-light`) and the installation button.
- `assets/css/access.css`: more contrast, less transparency, Windows contrast themes, the reading line; keep it the last stylesheet.
- `assets/strong/`: embers, sparks and depth, downloaded only by a strong computer (UC-DK-11). To see them on any computer run `sessionStorage.setItem('portfolio-strong','on')` in the console and reload; `off` forbids them.
- `assets/projects/*-720.webp`: the small copy of every picture for phones (720 px wide). A new picture needs one too.
- `tests/other-browsers.mjs`: the page in Firefox and Safari (`node tests/other-browsers.mjs firefox`); GitHub runs both.
- `assets/screens/`: pictures for the installation window, made by `scripts/make_screens.mjs`; run it again when the look of the page changes.
- `docs/EXPLORER_RESEARCH.md`: ideas that were studied, with decisions.
- Font: the system font of the device. Only the terminal has its own, the variable JetBrains Mono (OFL) in `assets/fonts/`, loaded near the terminal.
- Libraries, kept in `assets/vendor/`: GSAP with ScrollTrigger 3.15.1 ([standard licence](https://gsap.com/standard-license)), D3 force modules (ISC) and Lenis 1.3.32 (MIT, smooth wheel, only with a mouse). GSAP and D3 load only near the blocks that use them, Lenis after the page. `gsap-scrolltrigger.js` is the npm package `gsap` bundled with `esbuild --bundle --minify --format=esm`.

## Usage restrictions

This repository and website are proprietary. All rights are reserved.

The project is public only for deployment, portfolio, review, and demonstration purposes. Public access does not grant permission to copy, reuse, redistribute, resell, clone, host, modify, publish, sublicense, or use this website as a template.

No part of this project, including source code, design, text, images, layout, branding, screenshots, or other assets, may be copied, modified, redistributed, published, used commercially, or used to create derivative works without explicit written permission from the author.

See [`LICENSE`](./LICENSE) for full restrictions.

## Security

Security policy: [`SECURITY.md`](./SECURITY.md)

Do not publish vulnerability details in public issues, pull requests, discussions, comments, or social media. Report security issues privately to the repository owner.

## Copyright

Copyright © 2026 Denis Komarov. All rights reserved.