# Engineering Explorer: what to build and what not (issue #49)

Research of 28.12.2026 on version 2.7.1 and the change that closes issues #41–#49. A decision here is a recommendation; new work starts with a scenario in `PORTFOLIO_CONTENT.md`.

## Decisions

| Idea | Decision | Reason |
| --- | --- | --- |
| Projects by direction: frontend, backend, security, graphics, testing | Built inside the search (UC-DK-07) | Eleven projects fit on the page. A row of filter buttons over the grid would leave holes in it and add one more control; a word in the search gives the same answer and leads to the story |
| Map by technologies, projects and directions | Not a separate mode | A press on a project or a group already shows its links, and the list «Projects and their technologies» gives the reverse view |
| «Requirement → architecture → test → code» with links to real files | Best next step, prototype below | This is what the page claims («every requirement is linked to its test and its code») and a visitor cannot see it yet |
| Aviation visualisation | No | denis-aviation already has live flights and 3D aircraft; a copy here would repeat it and slow the page |
| Interactive DK logo, 3D models of screens | No | No task of a visitor becomes easier; the pictures now open larger instead |
| React, WebGPU or another library | No | Nothing on the page needs it |

## Browser features

| Feature | Decision |
| --- | --- |
| Container queries | Not now: each block has one place on the page, so the width of the window is enough |
| Subgrid | Not now: cards have no rows that must line up with each other |
| Web Animations API | Already used where it is shorter than a library: the lines of the map |
| oklch | Not now: the palette is fixed, a change of notation would give the same colours |
| Page Visibility | Used: the typed line stops in a hidden tab. CSS animations and drawing by frames are stopped by the browser itself |
| `content-visibility` | No: estimated heights would move the target of a jump to a section and the ScrollTrigger marks |
| `srcset` | No: 1120 px pictures are right for phones and dense screens, all of a page weighs about 0.5 MB and loads by need; a second set would help only ordinary screens |

## Prototype: one requirement from end to end

A real chain from BEST SOUND, all four links lead to files in the public repository:

1. Requirement: [BS-R87 in RAD](https://github.com/TCFB-Foundation/best-sound/blob/main/docs/RAD.md), a password is accepted only together with the «you are not a robot» check.
2. Links: [traceability matrix](https://github.com/TCFB-Foundation/best-sound/blob/main/docs/TRACEABILITY.md), BS-R87 → SC-BS-52 → UC-BS-39 → TC-BS-135, TC-BS-136.
3. Test cases: [TCS](https://github.com/TCFB-Foundation/best-sound/blob/main/docs/test/TCS.md).
4. Code: [`src/scripts/human.ts`](https://github.com/TCFB-Foundation/best-sound/blob/main/src/scripts/human.ts).

In the story of a project it would be one row of four steps after «Proof»: Requirement → Test case → Code → Release. On a phone the steps stand under each other.

Accept it when:

- each step names one real identifier and opens a file or a line of a fixed version, not of a moving branch;
- a check in the pull request fails when an identifier is no longer in the file;
- the row works with the keyboard, without scripts and without animations, in four languages;
- «Work» does not get longer than it was in 2.7.1, and the score of «Browser check» does not fall.
