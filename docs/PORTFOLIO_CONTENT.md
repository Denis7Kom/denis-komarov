# Portfolio content: scenario, use case, test cases

Written before the 2026-12 content update. The page text must follow this file.

## SC-DK-01 — A client checks Denis's experience

Marta runs a small agency in Salerno. She opens the site on her phone, switches it to Italian and wants to know in a minute what Denis has built for clients and how he works. Right after the first screen she sees BEST SOUND and TaxiLux marked as client work. Further down she reads how the work is organised, opens the live TaxiLux site and returns to write an email.

## UC-DK-01 — Review projects and working method

Below the copyright, show Denis’s ORCID iD with its icon and a link to his GitHub profile identifying his GitHub Developer Program membership. Keep both links readable on small screens.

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

The first screen shows no invented measurements: no «live» marks, no percent bars and no imitation of a running release. Its small terminal names the four steps of Denis's work.

Alternatives: the system setting «reduce motion» stops the animations without the button; when scripts do not run, all English content is visible; when the browser blocks storage, the choices last until the page is closed.

## SC-DK-07 — A visitor looks for one thing on a long page

Oleg remembers that Denis worked with Supabase. He presses Ctrl+K, types `supabase` and sees the technology and the three projects that use it, each result with its kind. He goes down with the arrow, presses Enter and is at the project at once: the page does not fly past half-empty screens. After reading he is far from the header, so he presses the small search button at the bottom of the screen and types `security`. In the terminal he types `go`, completes it with Tab and gets to the contacts with `goto contact`.

## UC-DK-07 — Find a place on the page and get there

Based on SC-DK-07. Actor: visitor.

1. The visitor opens the search with the button in the header, with Ctrl+K or, far from the header, with the button beside «Back to top».
2. The visitor types a word. The results are sections, projects, technologies and projects of a direction (frontend, backend, security, graphics, testing); each result names its kind. The number of results is announced.
3. The visitor chooses with the mouse or with the arrows and Enter; Escape closes the search and returns the focus.
4. The page shows the chosen place. A place farther than one and a half screens opens at once, a near one with a smooth movement. Text of the place is visible on arrival. A compact project opens its text, a technology is picked on the map.

Alternatives: nothing is found, and a message says so; without scripts the menu links work, and everything that the search and the terminal show is also ordinary text of the page.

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

1. The visitor looks over the project grid. Large tiles hold three real screens of the project: a mouse moved across the tile, a swipe, or the button with the dots, shows the others. The button works with a mouse, a finger and the keyboard and says which screen is shown. FantaD has no public website and shows its logo.
2. The visitor presses a large tile and gets to the detailed story of that project; a compact tile opens its text in place. The open tile grows to the length of its text, so it never gets a scroll bar of its own; it lies over the tiles below, and nothing around it moves. It closes with its button, with Escape, and when the visitor turns to something else on the page.
3. While the visitor scrolls the story, the text moves as usual and the screen beside it stays and changes with the paragraph being read. The paragraphs stand close to each other, without empty space between them. A button on the screen opens it larger; there the visitor leafs through with buttons, arrows or a swipe, and Escape returns to the story.
4. On the technology map the visitor points at a technology, a group or a project; its links stand out and a line under the map names them. With the keyboard Tab enters the map, arrows move, Enter or Space keeps the choice, Escape clears it; a click or a tap keeps it too. The line under a kept project links to its story. A list «project: its technologies» gives the same in words.
5. In the terminal the visitor types a command or presses a ready one: `help`, `projects`, `open <number>`, `goto <section>`, `skills`, `about`, `contacts`, `clear`. Tab completes a command that has been started; in an empty line it moves on as usual. An unknown command points to `help`.

Alternatives:

- Animations stopped or «reduce motion»: nothing moves with the scroll; the screens of a story are a row that the visitor swipes.
- Screens narrower than 1000 px: the same row instead of the screen that stays; below 900 px the technologies are a list, because labels of a map would not be readable.
- No scripts: tiles, stories and the technology list work; the map and the terminal are not shown.
- No WebGL, narrow/touch, reduced motion or contrast preferences: the light on the first screen stays a still gradient. On a suitable desktop the optional light has a 72,000-pixel maximum at 20 updates/s; repeated slow frame tails lower it to 24,000 pixels at 12 updates/s, then fall back to the existing gradient if still slow. No rendering while offscreen or the tab is hidden.

Limits: a link on the map means that the technology is used in the code of that project. Libraries load only when the visitor gets near the block that needs them.

## SC-DK-06 — A client keeps the site on her phone

Marta liked the Russian page of Denis and adds it to the Home Screen of her phone. The icon with the orange «DK» opens the site without the address bar, in Russian. In the metro there is no signal, and she shows the projects to a colleague: the page and its pictures open. A week later Denis publishes a new version; with a signal Marta sees it at once.

## UC-DK-06 — Install the site and read it without a network

Based on SC-DK-06. Actor: visitor.

1. The visitor installs the site with the button «Install app» in the phone menu or in the footer, or from the browser menu. The button is shown only when the browser can install the site and it is not installed yet. On an iPhone and an iPad, where a site may not open the installation itself, the button shows the two steps: «Share», then «Add to Home Screen». The installation window of Chrome shows screens of the site in the language of the page.
2. The icon opens the site in its own window, in the language of the page from which it was installed.
3. The first start with a network saves the pages in all languages, pictures and libraries.
4. Without a network the site opens from the saved copy.
5. With a network the page always comes from the site, so a new version is seen at once.
6. While there is no network, a small note says that the saved copy is shown.
7. A long press on the icon offers «Work», «Terminal» and «Contact».

Alternatives:

- A visitor who has not installed the site also gets the pages without a network after the first visit, but only the pictures that were already seen. The rest is not downloaded, to save traffic.
- The browser has no service workers or blocks storage: the site works as an ordinary page.

Limits: links to other sites need a network. Only files of this site are saved; other sites of Denis at the same address keep their own copies.

## SC-DK-08 — A client judges the taste of the developer

Elena compares three developers and opens the page on a laptop with a mouse. The headings of the sections rise word by word when she gets to them, a soft light follows the mouse over the cards and catches the edges of the cards beside it, the contact buttons lean a little towards the mouse. She turns the wheel and the page moves smoothly, but a press on the menu still brings her to the place at once. She opens the details of a project: the text appears whole, without a grey scroll bar. Her father opens the same page on a phone with «reduce motion» and sees the same page, only still.

## UC-DK-08 — See the page answer to the mouse and the scroll

Based on SC-DK-08. Actor: visitor.

1. The visitor scrolls to a section. The words of its heading rise from under a mask, once. A line runs along the four steps of «How I work» in their order.
2. The visitor moves the mouse over a group of cards. A light follows it inside the card, and the edges of the neighbouring cards near the mouse light up. The buttons of the header, the first screen and «Contact» lean towards the mouse and return.
3. The visitor turns the wheel; the page moves smoothly. The wheel inside a block with its own scroll moves that block. A jump to a section, «Back», the keyboard and a finger work as without this.
4. The visitor opens the search or a larger screen; the window appears and disappears softly.
5. The visitor types a command in the terminal; it is set in the terminal's own font and becomes heavier when it is sent. A light runs along the frame of the terminal while the field is active.
6. Cards of one row have their headings and texts on the same lines. The scroll bars that remain are thin and in the colours of the page.

Alternatives: animations stopped or «reduce motion»: everything is in its final place, the wheel works as usual; a finger or no mouse: no light and no leaning; an older browser: the same content without the effect.

Limits: no effect hides text from a screen reader or from a page without scripts. The font of the page is the system one; only the terminal has a font file, and it loads when the terminal is near.

## SC-DK-09 — A client reads the site on an old phone and on a tablet

Paolo has a five-year-old phone with a cracked protector and big fingers. He reads the project cards in the sun without zooming, hits every button at the first try, and the page follows his finger. After the first seconds the pictures on the first screen come to rest and the phone stays cool. In the evening he opens the page on a tablet in both positions: the lines are not so long that he loses his place.

## UC-DK-09 — Read comfortably on a phone, a tablet and a slow device

Based on SC-DK-09. Actor: visitor.

1. The visitor reads on a touch screen. Text is 14 px or larger; the drawing on the first screen is a decoration and may be smaller, from 12 px.
2. The visitor presses. A button or a separate link is at least 48 px high and wide on a touch screen (WCAG 2.2 asks for 24 px, its strict level for 44 px, Android for 48 dp).
3. A line of text holds at most about 80 characters on every screen.
4. The visitor enlarges the text twice or uses a width of 320 px; nothing is cut and the page does not move sideways.
5. On a touch screen the decorative animations run a few times and stop. The background does not have to be drawn again while the page moves.
6. A slow device gets the light version of the page: the same content and colours without blur, endless animations, drawn light and smooth wheel. A device is slow when it asks to save data, has at most 2 GB of memory or 2 processor cores, or draws fewer than about 33 frames a second during the first scroll. The choice is kept until the tab is closed.
7. A phone gets pictures of its own size. While the page moves, the browser moves the progress line by itself, without a script on every frame.
8. The page answers a press at once, also on a phone with a slow processor: the menu, the search, a tile and a larger screen. The light version draws no blur behind windows.

Alternatives: the browser does not tell the memory (Safari, Firefox): only the measured frames decide.

## SC-DK-10 — A person with low vision applies the usual aids

Marta sees badly. In Windows she uses a contrast theme, on her phone «Increase contrast» and «Reduce transparency». She walks through the page with Tab: every stop has a name, the yellow frame is always in sight and no floating button lies on it. A screen reader pronounces the English words in English and says which section is current. Her brother opens the same page in Firefox and Safari and sees the same.

## UC-DK-10 — Use the page with the aids of the system, by international rules

Based on SC-DK-10. Actor: visitor. The measure is WCAG 2.2, level AA (EN 301 549 in Europe names the same criteria), and level AAA for contrast when the visitor asks for more contrast.

1. Text has a contrast of 4.5 : 1 or more with what is really drawn behind it, large text 3 : 1. Logotypes are an exception of the standard.
2. When the system asks for more contrast, it is 7 : 1 and 4.5 : 1, and blocks have solid backgrounds and clear borders.
3. When the system asks for less transparency, nothing is blurred and panels are solid.
4. In a contrast theme of Windows all text, buttons and links are in the colours of the theme, headings are not cut, decorative light is gone.
5. Tab stops only at things that do something or scroll; each has a name and a visible frame, is on the screen and is not covered.
6. The visible words of a button are part of its name, so voice control finds it. The current section is marked for a screen reader.
7. The page works the same in Chrome, Firefox and Safari.

Alternatives: an old browser does not know such a request: the ordinary look, which meets item 1.

## SC-DK-11 — A visitor with a powerful computer gets a show

Andrea opens the page on a computer with a good graphics card. Embers rise in the warm light of the first screen and drift away from the mouse, the panel on the right turns after it. Sparks follow the pointer and scatter at every press. The small project tiles lean towards the pointer like real cards, and their pictures lie deeper than their titles. The screens of the stories stand up from the page while Andrea scrolls. On the map light runs along the lines of the chosen technology. A friend opens the same address on an old laptop: no embers, but the page is just as quick as before.

## UC-DK-11 — See more effects on a strong computer

Based on SC-DK-11. Actor: visitor.

1. The page decides that the computer is strong. All of these are needed: a mouse, a window of 1000 px or wider, 8 processor cores, 8 GB of memory (where the browser tells it), drawing by a graphics card, and at least 48 frames a second in a short measurement after the page has loaded, with no severe frame stalls or repeated slow tails. A hidden tab does not qualify.
2. Only then the page downloads the extra files (`assets/strong/`). Everyone else downloads nothing more.
3. The visitor sees: embers on the first screen, a panel that turns after the mouse, sparks behind the pointer and at a press, small project tiles that lean, with depth and a glare (the large tiles stay straight, because there the mouse turns over the screens), screens of the stories that stand up while scrolling, running light on the chosen lines of the map.
4. The particle canvases use at most 450,000 backing pixels each and at most 30 updates per second. Repeated slow frame tails or a severe stall reduce this to 160,000 pixels and 20 updates per second, then remove the extra effects until the tab is closed if rendering is still slow. Empty canvases do no GPU work; hidden tabs and offscreen embers stop drawing.
5. «Stop animations» stops all of it, and «Turn on animations» brings it back.

Alternatives: «reduce motion», «more contrast», «less transparency», a contrast theme, saving of data, the light version, a phone or a tablet: the page without these effects.

Limits: an effect never hides or moves text away, catches no press and is not read by a screen reader. An open project does not lean, so that its text is easy to read.

## SC-DK-03 — Someone tries to run foreign code on the page

Denis makes a mistake in a later change and text from outside reaches the page as HTML with a script. The browser refuses to run it, because the page allows only its own files.

## UC-DK-03 — Keep foreign code out

Based on SC-DK-03. Actor: Denis (maintainer).

1. Denis opens a pull request.
2. «Page check» compares the page with the rules: no embedded pictures, inline styles or files from other sites; the content security policy matches the page.
3. Denis fixes what the check lists, or runs `python3 scripts/check_assets.py --write` after editing a style or a script.

4. «Browser check» opens the pages in Chrome: layout in four languages, search, terminal, map, pictures, accessibility rules (axe) and speed (Lighthouse, middle of three runs). A failure stops the pull request.

Limit: GitHub Pages does not let the site set response headers, so protection from being shown inside a frame of another site is not available.

## Test cases

| ID | Use case | Steps | Expected result |
| --- | --- | --- | --- |
| TC-DK-01 | UC-DK-01, 1 | Open `/ru/`, `/it/`, `/de/` | New text in «How I work», «Stack», «Work» and the first screen is translated |
| TC-DK-02 | UC-DK-01, 2 | Scroll past the first screen; compare the menu | «Work» is the first section after the first screen and the first menu item; the menu follows the order of the sections. The project grid shows 11 projects: BEST SOUND, FantaD, TaxiLux and denis-aviation large, seven smaller ones compact, each with its own kind (client, team, personal) |
| TC-DK-03 | UC-DK-01 | View at 1920, 1440, 1100, 820, 390, 340 and 320 px in every language | No horizontal scrolling, no text outside its block, the «Details» button covers no label, all project pictures load. On the first screen the headline does not reach the dashboard card, the card is not cut off and the floating labels cover no text. The header is one row: logo on the left, menu in the centre of the page (from 1240 px; below that a menu button at the right), search, languages and the contact button on the right (no contact button up to 1000 px). Search is a bare icon, languages are a globe with the current code, only the contact button is filled. Opened lists stay inside the screen. The footer links to https://orcid.org/0009-0004-2263-7915 and https://github.com/Denis7Kom are keyboard accessible and the local ORCID icon loads. The animation button is a small one in the footer, at the left of the version on the same line, at least 24 px high, and is not covered by «Back to top». The text uses the system font of the device (Segoe UI on Windows); no font file is loaded. Education cards and the project grid leave no empty cells in a row |
| TC-DK-04 | UC-DK-01, 4 | Read the links of the case studies | Live and code links lead to the matching project; FantaD has only a code link |
| TC-DK-05 | UC-DK-01 | Read «Technical stack» | «Know well»: Python, Java, C, PHP, HTML, CSS. Other languages and tools are under «Also use», «Data & services» and «Tests & releases». Kotlin, Ruby and Swift are not listed |
| TC-DK-06 | UC-DK-02, 1 | Lighthouse, mobile profile; `python3 scripts/check_assets.py` | Performance 90 or more, `index.html` under 100 KB, every picture under 200 KB, project pictures load lazily |
| TC-DK-07 | UC-DK-02 | Tab through the page; open the language list, close it with Escape and with a click outside; press the animation button in the footer and reload; choose a language; repeat with scripts off and with «reduce motion» | Focus is visible and returns to the list button after Escape; no endless animation after the press and after the reload, and the button then offers to turn them on; only the chosen language has `aria-current="page"`; without scripts nothing is hidden; text contrast is at least 4.5 (large text 3) |
| TC-DK-08 | UC-DK-03 | Add a script and HTML text to the open page from the console; run the page check | The browser blocks both; the check passes |
| TC-DK-09 | UC-DK-04, 1–2 | Open `/`, `/ru/`, `/it/`, `/de/` with scripts off; run `python3 scripts/check_assets.py` | Each page shows its language, with its own `lang`, title, description, canonical address and links to the other three (`hreflang`). The check passes; it fails when a text has no translation or a page was not rebuilt |
| TC-DK-10 | UC-DK-04, 3–4 | On `/it/` scroll to the projects and press RU; open `/`; press EN; reload; open `/de/` | `/ru/#work` in Russian; `/` leads to `/ru/`; EN opens `/` in English and it stays English after the reload; `/de/` stays German |
| TC-DK-11 | UC-DK-05, 1–2 | Move the mouse across a large tile; press it; open and close a compact tile with the mouse and with the keyboard | Other screens of the project appear; the page goes to the story of the same project; the text opens inside the tile, the tile grows to its text and has no scroll bar at 1440, 1024, 820 and 390 px in four languages; every other tile and the page below stay in their places while it is open; Escape and a step of Tab out of the tile close it |
| TC-DK-12 | UC-DK-05, 3 | At 1440 px scroll through a story; stop the animations; repeat at 390 px | The screen stays beside the text and changes 1 → 2 → 3 and back; with animations stopped and on a phone the screens are a row that can be swiped; no text is hidden |
| TC-DK-13 | UC-DK-05, 4 | At 1440 px point at «Supabase», then at TaxiLux; open the page at 390 px | BEST SOUND, FantaD and SQUAD COMMAND stand out; for TaxiLux its technologies; labels do not overlap; on the phone there is a list |
| TC-DK-14 | UC-DK-05, 5 | In every language run `help`, `projects`, `open 1`, `skills`, `about`, `contacts`, `clear`, `abc` and `<b>x</b>` | Answers are in the language of the page; `open 1` opens BEST SOUND; contacts are the same as in «Contact»; unknown text is shown as text and points to `help` |
| TC-DK-15 | UC-DK-05, limits | Open the page and do not scroll; look at the loaded files | GSAP and D3 are not loaded until the block that needs them is near |
| TC-DK-16 | UC-DK-06, 1–2 | In Chrome open each language and read the manifest in the developer tools; open the start address | No installation errors; the name is in the language of the page; the start address opens the same language |
| TC-DK-17 | UC-DK-06, 3–4 | Open `/ru/` in the installed window, wait, switch the network off, open all four languages and scroll to the end | Pages, styles, all pictures, the map and the terminal work; no error in the console |
| TC-DK-18 | UC-DK-06, alternatives | Open `/` in a tab without scrolling, switch the network off, reload | The page opens; project pictures were not downloaded in advance |
| TC-DK-19 | UC-DK-06, 5 | After a visit change a page on the server and reload; change `sw.js` and reload | The new page is seen at once; old copies of this site are deleted, copies of other sites at the same address stay |
| TC-DK-20 | UC-DK-02, 1 | On a phone, a tablet and a computer scroll to «About» and wait; return to the top | No endless animation runs and the typed line stands still while the first screen is away; both go on after the return; the page looks the same as before |
| TC-DK-21 | UC-DK-07, 3–4 | At 1363 and 390 px go from the first screen to «Stack» and «Contact», back to «Work» and to the top: with the menu, the search, `goto` and «Back to top» | The place is reached at once, no screen without text on the way, the heading is not under the edge; the browser button «Back» returns |
| TC-DK-22 | UC-DK-07, 1–3 | In every language search for the name of a section, `supabase`, `fantad`, the word for security, `zzz`; choose with arrows and Enter; press Escape | Sections, projects and technologies with their kind; `zzz` gives a message; the focus returns to the button after Escape |
| TC-DK-23 | UC-DK-05, 4 | At 1440 px enter the map with Tab, press arrows, Enter on TaxiLux, Tab, then Escape in the map; click a technology and move the mouse away | The focused label has a clear frame, the line names the links and is announced; after Enter the choice stays and a link to the story appears; Escape clears it |
| TC-DK-24 | UC-DK-05, 1 and 3 | With the keyboard and with a finger press the button with dots on a large tile; open a screen of a story, leaf through, press Escape | The next screen appears and the name of the button says its number; the larger picture opens, Escape closes it and the focus returns |
| TC-DK-25 | UC-DK-05, 3 | Compare the length of «Work» at 1363×936 with version 2.7.1 (6537 px) | Shorter, no text removed, the screens still change while reading |
| TC-DK-26 | UC-DK-05, 5 | Type `go` and Tab, `goto contact`, `goto abc`, Tab in an empty line | The command is completed; the page goes to «Contact»; an unknown section gets the list of sections; the focus leaves the field |
| TC-DK-27 | UC-DK-02, 1; UC-DK-04, 2 | Read the first screen and press «Email me» in every language | No «LIVE», percent bars or invented address; the letter is prepared in the language of the page |
| TC-DK-28 | UC-DK-03, 2 | Open a pull request | «Page check» and «Browser check» pass |
| TC-DK-29 | UC-DK-08, 1 | At 1440 px in every language scroll to each section; read the headings with a screen reader or `textContent` | The words rise and end in place, no letter is cut; the text of the heading is unchanged; the line of «How I work» is full at the end |
| TC-DK-30 | UC-DK-08, 2 | At 1440 px move the mouse over the cards of every section and «Contact» | The light is under the mouse, the edge of the neighbour is lit; the light runs along the edge of the whole card in every group, nothing is drawn around the icon; the button leans and returns; no block becomes wider |
| TC-DK-31 | UC-DK-08, 3 | Turn the wheel over the page and over the terminal; press a menu link while the page is still moving | The page moves over several frames; the terminal scrolls alone; the menu link wins and the place stays |
| TC-DK-32 | UC-DK-08, 4 | Open and close the search and a larger screen, also with Escape | The windows appear and disappear, the focus returns, nothing stays over the page |
| TC-DK-33 | UC-DK-08, 5 | Open the page and do not scroll; then scroll to the terminal and run `help` | The font file is loaded only near the terminal; Russian letters are in the same font |
| TC-DK-34 | UC-DK-08, 6 | At 1440 and 820 px compare the cards of a row in «What I build», «How I work», «About», «Aviation» | Headings start on one line, texts start on one line |
| TC-DK-35 | UC-DK-08, alternatives | Repeat TC-DK-29…31 with «reduce motion» and with animations stopped | Everything is in its final place, Lenis is not loaded |
| TC-DK-36 | UC-DK-09, 1–3 | On a phone (320, 390 px), a tablet (820, 1180 px) in four languages measure text, buttons and lines | Text 14 px or larger, buttons 48 px or larger, no more than 80 characters in a line |
| TC-DK-37 | UC-DK-09, 4 | At 390 and 820 px set the text to 200 % and the spacing of WCAG 1.4.12 | No sideways scrolling, no cut text |
| TC-DK-38 | UC-DK-09, 5–6 | On a phone wait on the first screen; open the page with the light version; open it with slow drawing | No endless animation; in the light version no blur, no drawn light, no Lenis, all text visible; slow drawing switches it on |
| TC-DK-39 | UC-DK-06, 1 | Send the installation event of Chrome; open the page as an iPhone; open the installed site | The button appears and opens the installation; on the iPhone it shows the steps; installed, there is no button |
| TC-DK-40 | UC-DK-06, 1, 6 and 7 | Read the manifests; switch the network off and on | Screens for a narrow and a wide window and three shortcuts in the language of the page, all files exist; the note appears and disappears |
| TC-DK-41 | UC-DK-10, 1–2 | Compare the colour of every text with the pixels behind it, at 1440 and 390 px; repeat with «more contrast» | 4.5 : 1 (large text 3 : 1); with «more contrast» 7 : 1 (large text 4.5 : 1); logotypes are left out |
| TC-DK-42 | UC-DK-10, 5–6 | Walk through the page with Tab at 1440 and 390 px | Every stop has a name and a frame, is on the screen and is not covered |
| TC-DK-43 | UC-DK-10, 5–6 | Check the menu, languages, search, a larger screen, open tiles, the installation help and the light version with axe | No violations, including target size and names that contain the visible words |
| TC-DK-44 | UC-DK-10, 3–4 | Open the page with a contrast theme and with «less transparency» | Text in the colours of the theme, headings keep all lines, buttons have borders; no blur |
| TC-DK-45 | UC-DK-09, 7 | On a 360 px phone open the page, then scroll to the end | Before scrolling at most 300 KB and 25 files; pictures are at most 720 px wide; scrolling does not recalculate styles on every frame |
| TC-DK-46 | UC-DK-06, 3 | Save the site, switch the network off, open it on a phone | Pictures appear although only the large ones are saved |
| TC-DK-47 | UC-DK-10, 7 | Open the page in Firefox and Safari, also with the effects of a strong computer: scroll, search, terminal, tile, larger screen, map | Everything works, nothing leaves the screen, no hidden text |
| TC-DK-48 | UC-DK-09, 8 | On a 360 px phone with a processor slowed 4 times press the menu, the search, a tile, a larger screen | Every answer is drawn within 500 ms (the target of Web Vitals is 200 ms, the rest is a reserve for a busy test machine) |
| TC-DK-49 | UC-DK-11, 1–2 and alternatives | Open the page as a strong computer, as a computer with 4 cores, as a phone, with «reduce motion», «more contrast» and the light version | Only the strong computer downloads `assets/strong/`; the others look and weigh as before |
| TC-DK-50 | UC-DK-11, 3 and 5 | On a strong computer move the mouse over the first screen, the tiles, the map; press; open a tile; press «Stop animations» and again | The embers and sparks are drawn, a small tile leans and returns, an open tile and a large one do not lean, links work under the drawing, nothing moves sideways; the button stops and returns everything; no violations by axe |
| TC-DK-51 | UC-DK-11, 4 | On a strong computer slow the drawing down | The effects disappear, the canvases are removed, and they do not return in this tab |
| TC-DK-52 | UC-DK-05, alternatives | Simulate a capable GPU, then repeated slow frame tails | Optional light renders within 72,000 pixels, lowers to 24,000, then disappears without disabling other effects or content |
| TC-DK-53 | UC-DK-05, alternatives | Scroll away and return, hide tab, restore page, change viewport and motion, lose context | No active drawing while away or hidden; eligible return resumes; lost context leaves the gradient |
| TC-DK-54 | UC-DK-05, alternatives | Open all locales on narrow, touch, reduced-motion, contrast and light modes | No optional hero WebGL in these modes, text and gradient remain |
| TC-DK-55 | UC-DK-11, 3–4 | Open at 1920 px, DPR 2, simulate active frame tails and click sparks | Both canvas budgets hold, empty/expired sparks submit nothing, quality lowers then stops and keeps other content |
| TC-DK-56 | UC-DK-11, 4–5 | Scroll away and return, hide and resume, change reduced motion/viewport, lose context | Particle drawing stops when ineligible, resumes when eligible, then static fallback on context loss |
| TC-DK-57 | UC-DK-05, 3; UC-DK-08 | Enter, leave and return to cinema stories; hide and restore tab; choose reduced motion | Cinema triggers active only near the showcase, no collapse/scroll jump on pause, hidden wheel and triggers stop, native still layout remains |
| TC-DK-58 | UC-DK-08, 2 | Send a burst of pointer events, then stop animations | Cursor uses latest position with at most one update per frame; still mode writes nothing |
