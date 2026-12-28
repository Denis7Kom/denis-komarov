# Denis Komarov

Personal website of Denis Komarov.

## Files

- `index.html`: the English page. `assets/css/site.css`, `assets/js/site.js`: styles and behaviour.
- `translations/`: the RU, IT, DE texts, keyed by the English text; `unchanged.json` lists the names that are not translated.
- `ru/`, `it/`, `de/`: built pages, do not edit them by hand.
- `docs/PORTFOLIO_CONTENT.md`: requirements and test cases; change it before the code.
- After editing the page, a translation, a style or a script run `python3 scripts/check_assets.py --write`.
- `tests/`: the browser check, also run on every pull request: `cd tests && npm ci && npm test && npm run speed` (set `CHROME_PATH` if Chrome is not installed in the usual place).
- `docs/EXPLORER_RESEARCH.md`: ideas that were studied, with decisions.
- Font: the system font of the device; no font files.
- Libraries, kept in `assets/vendor/`: GSAP with ScrollTrigger 3.15.1 ([standard licence](https://gsap.com/standard-license)) and D3 force modules (ISC). They load only near the blocks that use them. `gsap-scrolltrigger.js` is the npm package `gsap` bundled with `esbuild --bundle --minify --format=esm`.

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