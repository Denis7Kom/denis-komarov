# Portfolio content: scenario, use case, test cases

Written before the 2026-12 content update. The page text must follow this file.

## SC-DK-01 — A client checks Denis's experience

Marta runs a small agency in Salerno. She opens the site on her phone, switches it to Italian and wants to know in a minute what Denis has built for clients and how he works. She sees BEST SOUND and TaxiLux marked as client work, reads how the work is organised, opens the live TaxiLux site and returns to write an email.

## UC-DK-01 — Review projects and working method

Based on SC-DK-01. Actor: visitor.

1. The visitor picks a language (EN, RU, IT, DE).
2. The visitor reads «How I work»: scenario, use case, test case, code and release.
3. The visitor compares four case studies: BEST SOUND and TaxiLux (client work), FantaD (team project), denis-aviation (personal project).
4. The visitor opens the live site or the code of a project.

Alternatives: smaller projects are under «More projects»; FantaD has no public website, so it links to the code only. Contact details and the education section are unchanged.

## Test cases

| ID | Use case | Steps | Expected result |
| --- | --- | --- | --- |
| TC-DK-01 | UC-DK-01, 1 | Switch to RU, IT, DE | New text in «How I work», «Stack», «Work» and the first screen is translated |
| TC-DK-02 | UC-DK-01, 3 | Open «Work» | Four case studies with the right label; SQUAD COMMAND and BINARIO are under «More projects», numbered 01–07 with the rest |
| TC-DK-03 | UC-DK-01 | View at 1920, 1440, 1100, 820, 390 and 340 px in every language | No horizontal scrolling, no text outside its block, all project pictures load. On the first screen the headline does not reach the dashboard card, the card is not cut off and the floating labels cover no text. Education cards and «More projects» leave no empty cells in a row (07 takes the full width) |
| TC-DK-04 | UC-DK-01, 4 | Read the links of the case studies | Live and code links lead to the matching project; FantaD has only a code link |
| TC-DK-05 | UC-DK-01, 2 | Read «Technical stack» | «Know well»: Python, Java, C, PHP, HTML, CSS. Other languages and tools are under «Also use», «Data & services» and «Tests & releases». Kotlin, Ruby and Swift are not listed |
