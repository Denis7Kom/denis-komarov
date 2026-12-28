# Portfolio content: scenario, use case, test cases

Written before the 2026-12 content update. The page text must follow this file.

## SC-DK-01 — A client checks Denis's experience

Marta runs a small agency in Salerno. She opens the site on her phone, switches it to Italian and wants to know in a minute what Denis has built for clients and how he works. Right after the first screen she sees BEST SOUND and TaxiLux marked as client work. Further down she reads how the work is organised, opens the live TaxiLux site and returns to write an email.

## UC-DK-01 — Review projects and working method

Based on SC-DK-01. Actor: visitor.

1. The visitor picks a language (EN, RU, IT, DE).
2. The visitor compares four case studies, which follow the first screen: BEST SOUND and TaxiLux (client work), FantaD (team project), denis-aviation (personal project).
3. The visitor reads «How I work»: scenario, use case, test case, code and release.
4. The visitor opens the live site or the code of a project.

Alternatives: smaller projects are under «More projects»; FantaD has no public website, so it links to the code only. Contact details and the education section are unchanged.

## SC-DK-02 — A client with little signal and no mouse

Luca opens the site on the train with a slow connection. He has a tremor, so he moves around with the keyboard, and moving pictures distract him. The text appears at once, project pictures load when he reaches them. He opens the language list in the header and switches the page to Italian, stops the animations with the «Stop animations» button at the end of the page and reads the contacts. Next time the page is Italian and still from the start.

## UC-DK-02 — Read the site on a slow device or with assistive technology

Based on SC-DK-02. Actor: visitor.

1. The visitor opens the page; the text does not wait for the pictures.
2. The visitor moves with Tab; the focused element is visible.
3. The visitor stops or turns on the animations with the button at the end of the page, on the right above the footer. Its visible label says what a press does. The choice is remembered.
4. The visitor opens the language list in the header and changes the language; a screen reader announces the chosen one and the page opens in that language with a translated title.

Alternatives: the system setting «reduce motion» stops the animations without the button; when scripts do not run, all English content is visible; when the browser blocks storage, the choices last until the page is closed.

## SC-DK-04 — A client finds Denis in her own language

Marta searches in Italian and finds the Italian page. Its title and description in the results are Italian, and she never sees English text. She sends the link to a Russian-speaking partner, Oleg; he presses RU while reading «Projects» and stays at the projects, now in Russian. Next time Oleg opens the main address, he gets the Russian page.

## UC-DK-04 — Open the site in one language by its address

Based on SC-DK-04. Actor: visitor.

1. The visitor opens the address of a language: `/` (English), `/ru/`, `/it/` or `/de/`.
2. The page arrives already in that language: text, title, description, link preview and the names of the controls.
3. The visitor chooses another language; the same section opens at the address of that language, and the choice is remembered.
4. Later the visitor opens `/`; the remembered language opens.

Alternatives: choosing EN on a translated page opens `/` in English, whatever was remembered; without scripts the language links still work, but the choice is not remembered; an address of a language always shows that language.

The translated pages are built from `index.html` and `translations/`; Denis does not edit them by hand. A text without a translation stops the page check.

## SC-DK-03 — Someone tries to run foreign code on the page

Denis makes a mistake in a later change and text from outside reaches the page as HTML with a script. The browser refuses to run it, because the page allows only its own files.

## UC-DK-03 — Keep foreign code out

Based on SC-DK-03. Actor: Denis (maintainer).

1. Denis opens a pull request.
2. «Page check» compares the page with the rules: no embedded pictures, inline styles or files from other sites; the content security policy matches the page.
3. Denis fixes what the check lists, or runs `python3 scripts/check_assets.py --write` after editing a style or a script.

Limit: GitHub Pages does not let the site set response headers, so protection from being shown inside a frame of another site is not available.

## Test cases

| ID | Use case | Steps | Expected result |
| --- | --- | --- | --- |
| TC-DK-01 | UC-DK-01, 1 | Open `/ru/`, `/it/`, `/de/` | New text in «How I work», «Stack», «Work» and the first screen is translated |
| TC-DK-02 | UC-DK-01, 2 | Scroll past the first screen; compare the menu | «Work» is the first section after the first screen and the first menu item; the menu follows the order of the sections. Four case studies with the right label; SQUAD COMMAND and BINARIO are under «More projects», numbered 01–07 with the rest |
| TC-DK-03 | UC-DK-01 | View at 1920, 1440, 1100, 820, 390 and 340 px in every language | No horizontal scrolling, no text outside its block, all project pictures load. On the first screen the headline does not reach the dashboard card, the card is not cut off and the floating labels cover no text. The header is one row: logo on the left, menu in the centre of the page (from 1240 px; below that a menu button at the right), search, languages and the contact button on the right (no contact button up to 1000 px). Search is a bare icon, languages are a globe with the current code, only the contact button is filled. Opened lists stay inside the screen. The animation button is on the right above the footer and is not covered by «Back to top». Education cards and «More projects» leave no empty cells in a row (07 takes the full width) |
| TC-DK-04 | UC-DK-01, 4 | Read the links of the case studies | Live and code links lead to the matching project; FantaD has only a code link |
| TC-DK-05 | UC-DK-01 | Read «Technical stack» | «Know well»: Python, Java, C, PHP, HTML, CSS. Other languages and tools are under «Also use», «Data & services» and «Tests & releases». Kotlin, Ruby and Swift are not listed |
| TC-DK-06 | UC-DK-02, 1 | Lighthouse, mobile profile; `python3 scripts/check_assets.py` | Performance 90 or more, `index.html` under 100 KB, every picture under 200 KB, project pictures load lazily |
| TC-DK-07 | UC-DK-02 | Tab through the page; open the language list, close it with Escape and with a click outside; press the animation button at the end of the page and reload; choose a language; repeat with scripts off and with «reduce motion» | Focus is visible and returns to the list button after Escape; no endless animation after the press and after the reload, and the button then offers to turn them on; only the chosen language has `aria-current="page"`; without scripts nothing is hidden; text contrast is at least 4.5 (large text 3) |
| TC-DK-08 | UC-DK-03 | Add a script and HTML text to the open page from the console; run the page check | The browser blocks both; the check passes |
| TC-DK-09 | UC-DK-04, 1–2 | Open `/`, `/ru/`, `/it/`, `/de/` with scripts off; run `python3 scripts/check_assets.py` | Each page shows its language, with its own `lang`, title, description, canonical address and links to the other three (`hreflang`). The check passes; it fails when a text has no translation or a page was not rebuilt |
| TC-DK-10 | UC-DK-04, 3–4 | On `/it/` scroll to the projects and press RU; open `/`; press EN; reload; open `/de/` | `/ru/#work` in Russian; `/` leads to `/ru/`; EN opens `/` in English and it stays English after the reload; `/de/` stays German |
