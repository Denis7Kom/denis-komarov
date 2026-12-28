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

Alternatives: smaller projects are compact tiles in the project grid, and their text opens inside the tile; FantaD has no public website, so it links to the code only. Contact details and the education section are unchanged.

## SC-DK-02 — A client with little signal and no mouse

Luca opens the site on the train with a slow connection. He has a tremor, so he moves around with the keyboard, and moving pictures distract him. The text appears at once, project pictures load when he reaches them. His phone is old: while he reads a long text, nothing off the screen keeps moving, so the page does not drain the battery. He opens the language list in the header and switches the page to Italian, stops the animations with the small «Stop animations» button in the footer and reads the contacts. Next time the page is Italian and still from the start.

## UC-DK-02 — Read the site on a slow device or with assistive technology

Based on SC-DK-02. Actor: visitor.

1. The visitor opens the page; the text does not wait for the pictures.
2. The visitor moves with Tab; the focused element is visible.
3. The visitor stops or turns on the animations with a small, quiet button in the footer, on one line with the version and to the left of it. Its visible label says what a press does. The choice is remembered.
4. The visitor opens the language list in the header and changes the language; a screen reader announces the chosen one and the page opens in that language with a translated title.

An endless animation runs only while its block is on the screen, and it moves blocks without a new layout of the page.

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

## SC-DK-05 — A technical lead wants more than a list

Jonas chooses a contractor and opens the German page on a laptop. In the project grid he moves the mouse over BEST SOUND and sees its other screens without leaving the page. He presses the tile and gets to the detailed story: while he reads what was built, the screen next to the text changes. In the stack section he points at «Supabase» and sees which projects use it. He types `projects` and `open 1` in the terminal and lands on the live site. His colleague opens the same page on an old phone with animations off and reads the same text as plain blocks.

## UC-DK-05 — Explore projects and technologies interactively

Based on SC-DK-05. Actor: visitor.

1. The visitor looks over the project grid. Large tiles hold three real screens of the project: a mouse moved across the tile, or a swipe, shows the others. FantaD has no public website and shows its logo.
2. The visitor presses a large tile and gets to the detailed story of that project; a compact tile opens its text in place.
3. While the visitor scrolls the story, the text moves as usual and the screen beside it stays and changes with the paragraph being read.
4. On the technology map the visitor points at a technology, a group or a project; its links stand out and a line under the map names them.
5. In the terminal the visitor types a command or presses a ready one: `help`, `projects`, `open <number>`, `skills`, `about`, `contacts`, `clear`. An unknown command points to `help`.

Alternatives:

- Animations stopped or «reduce motion»: nothing moves with the scroll; the screens of a story are a row that the visitor swipes.
- Screens narrower than 1000 px: the same row instead of the screen that stays; below 900 px the technologies are a list, because labels of a map would not be readable.
- No scripts: tiles, stories and the technology list work; the map and the terminal are not shown.
- No WebGL: the light on the first screen stays a still gradient.

Limits: a link on the map means that the technology is used in the code of that project. Libraries load only when the visitor gets near the block that needs them.

## SC-DK-06 — A client keeps the site on her phone

Marta liked the Russian page of Denis and adds it to the Home Screen of her phone. The icon with the orange «DK» opens the site without the address bar, in Russian. In the metro there is no signal, and she shows the projects to a colleague: the page and its pictures open. A week later Denis publishes a new version; with a signal Marta sees it at once.

## UC-DK-06 — Install the site and read it without a network

Based on SC-DK-06. Actor: visitor.

1. The visitor installs the site from the browser menu («Install app» on Android and computers, «Add to Home Screen» on iPhone).
2. The icon opens the site in its own window, in the language of the page from which it was installed.
3. The first start with a network saves the pages in all languages, pictures and libraries.
4. Without a network the site opens from the saved copy.
5. With a network the page always comes from the site, so a new version is seen at once.

Alternatives:

- A visitor who has not installed the site also gets the pages without a network after the first visit, but only the pictures that were already seen. The rest is not downloaded, to save traffic.
- The browser has no service workers or blocks storage: the site works as an ordinary page.

Limits: links to other sites need a network. Only files of this site are saved; other sites of Denis at the same address keep their own copies.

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
| TC-DK-02 | UC-DK-01, 2 | Scroll past the first screen; compare the menu | «Work» is the first section after the first screen and the first menu item; the menu follows the order of the sections. The project grid shows 11 projects: BEST SOUND, FantaD, TaxiLux and denis-aviation large, seven smaller ones compact, each with its own kind (client, team, personal) |
| TC-DK-03 | UC-DK-01 | View at 1920, 1440, 1100, 820, 390, 340 and 320 px in every language | No horizontal scrolling, no text outside its block, the «Details» button covers no label, all project pictures load. On the first screen the headline does not reach the dashboard card, the card is not cut off and the floating labels cover no text. The header is one row: logo on the left, menu in the centre of the page (from 1240 px; below that a menu button at the right), search, languages and the contact button on the right (no contact button up to 1000 px). Search is a bare icon, languages are a globe with the current code, only the contact button is filled. Opened lists stay inside the screen. The animation button is a small one in the footer, at the left of the version on the same line, at least 24 px high, and is not covered by «Back to top». The text uses the system font of the device (Segoe UI on Windows); no font file is loaded. Education cards and the project grid leave no empty cells in a row |
| TC-DK-04 | UC-DK-01, 4 | Read the links of the case studies | Live and code links lead to the matching project; FantaD has only a code link |
| TC-DK-05 | UC-DK-01 | Read «Technical stack» | «Know well»: Python, Java, C, PHP, HTML, CSS. Other languages and tools are under «Also use», «Data & services» and «Tests & releases». Kotlin, Ruby and Swift are not listed |
| TC-DK-06 | UC-DK-02, 1 | Lighthouse, mobile profile; `python3 scripts/check_assets.py` | Performance 90 or more, `index.html` under 100 KB, every picture under 200 KB, project pictures load lazily |
| TC-DK-07 | UC-DK-02 | Tab through the page; open the language list, close it with Escape and with a click outside; press the animation button in the footer and reload; choose a language; repeat with scripts off and with «reduce motion» | Focus is visible and returns to the list button after Escape; no endless animation after the press and after the reload, and the button then offers to turn them on; only the chosen language has `aria-current="page"`; without scripts nothing is hidden; text contrast is at least 4.5 (large text 3) |
| TC-DK-08 | UC-DK-03 | Add a script and HTML text to the open page from the console; run the page check | The browser blocks both; the check passes |
| TC-DK-09 | UC-DK-04, 1–2 | Open `/`, `/ru/`, `/it/`, `/de/` with scripts off; run `python3 scripts/check_assets.py` | Each page shows its language, with its own `lang`, title, description, canonical address and links to the other three (`hreflang`). The check passes; it fails when a text has no translation or a page was not rebuilt |
| TC-DK-10 | UC-DK-04, 3–4 | On `/it/` scroll to the projects and press RU; open `/`; press EN; reload; open `/de/` | `/ru/#work` in Russian; `/` leads to `/ru/`; EN opens `/` in English and it stays English after the reload; `/de/` stays German |
| TC-DK-11 | UC-DK-05, 1–2 | Move the mouse across a large tile; press it; open and close a compact tile with the mouse and with the keyboard | Other screens of the project appear; the page goes to the story of the same project; the text opens inside the tile, fits it or scrolls, and the size of the grid does not change |
| TC-DK-12 | UC-DK-05, 3 | At 1440 px scroll through a story; stop the animations; repeat at 390 px | The screen stays beside the text and changes 1 → 2 → 3 and back; with animations stopped and on a phone the screens are a row that can be swiped; no text is hidden |
| TC-DK-13 | UC-DK-05, 4 | At 1440 px point at «Supabase», then at TaxiLux; open the page at 390 px | BEST SOUND, FantaD and SQUAD COMMAND stand out; for TaxiLux its technologies; labels do not overlap; on the phone there is a list |
| TC-DK-14 | UC-DK-05, 5 | In every language run `help`, `projects`, `open 1`, `skills`, `about`, `contacts`, `clear`, `abc` and `<b>x</b>` | Answers are in the language of the page; `open 1` opens BEST SOUND; contacts are the same as in «Contact»; unknown text is shown as text and points to `help` |
| TC-DK-15 | UC-DK-05, limits | Open the page and do not scroll; look at the loaded files | GSAP and D3 are not loaded until the block that needs them is near |
| TC-DK-16 | UC-DK-06, 1–2 | In Chrome open each language and read the manifest in the developer tools; open the start address | No installation errors; the name is in the language of the page; the start address opens the same language |
| TC-DK-17 | UC-DK-06, 3–4 | Open `/ru/` in the installed window, wait, switch the network off, open all four languages and scroll to the end | Pages, styles, all pictures, the map and the terminal work; no error in the console |
| TC-DK-18 | UC-DK-06, alternatives | Open `/` in a tab without scrolling, switch the network off, reload | The page opens; project pictures were not downloaded in advance |
| TC-DK-19 | UC-DK-06, 5 | After a visit change a page on the server and reload; change `sw.js` and reload | The new page is seen at once; old copies of this site are deleted, copies of other sites at the same address stay |
| TC-DK-20 | UC-DK-02, 1 | On a phone, a tablet and a computer scroll to «About» and wait; return to the top | No endless animation runs and the typed line stands still while the first screen is away; both go on after the return; the page looks the same as before |
