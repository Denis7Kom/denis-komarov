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

Luca opens the site on the train with a slow connection. He has a tremor, so he moves around with the keyboard, and moving pictures distract him. The text appears at once, project pictures load when he reaches them. He stops the animations with the button in the header, switches the page to Italian and reads the contacts. Next time the page is Italian and still from the start.

## UC-DK-02 — Read the site on a slow device or with assistive technology

Based on SC-DK-02. Actor: visitor.

1. The visitor opens the page; the text does not wait for the pictures.
2. The visitor moves with Tab; the focused element is visible.
3. The visitor pauses or resumes the animations with the header button. The choice is remembered.
4. The visitor changes the language; a screen reader announces the chosen one and the page title is translated.

Alternatives: the system setting «reduce motion» stops the animations without the button; when scripts do not run, all English content is visible; when the browser blocks storage, the choices last until the page is closed.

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
| TC-DK-01 | UC-DK-01, 1 | Switch to RU, IT, DE | New text in «How I work», «Stack», «Work» and the first screen is translated |
| TC-DK-02 | UC-DK-01, 2 | Scroll past the first screen; compare the menu | «Work» is the first section after the first screen and the first menu item; the menu follows the order of the sections. Four case studies with the right label; SQUAD COMMAND and BINARIO are under «More projects», numbered 01–07 with the rest |
| TC-DK-03 | UC-DK-01 | View at 1920, 1440, 1100, 820, 390 and 340 px in every language | No horizontal scrolling, no text outside its block, all project pictures load. On the first screen the headline does not reach the dashboard card, the card is not cut off and the floating labels cover no text. Education cards and «More projects» leave no empty cells in a row (07 takes the full width) |
| TC-DK-04 | UC-DK-01, 4 | Read the links of the case studies | Live and code links lead to the matching project; FantaD has only a code link |
| TC-DK-05 | UC-DK-01 | Read «Technical stack» | «Know well»: Python, Java, C, PHP, HTML, CSS. Other languages and tools are under «Also use», «Data & services» and «Tests & releases». Kotlin, Ruby and Swift are not listed |
| TC-DK-06 | UC-DK-02, 1 | Lighthouse, mobile profile; `python3 scripts/check_assets.py` | Performance 90 or more, `index.html` under 100 KB, every picture under 200 KB, project pictures load lazily |
| TC-DK-07 | UC-DK-02 | Tab through the page; press the pause button and reload; choose a language; repeat with scripts off and with «reduce motion» | Focus is visible; no endless animation after the pause and after the reload; only the chosen language has `aria-pressed="true"`; without scripts nothing is hidden; text contrast is at least 4.5 (large text 3) |
| TC-DK-08 | UC-DK-03 | Add a script and HTML text to the open page from the console; run the page check | The browser blocks both; the check passes |
