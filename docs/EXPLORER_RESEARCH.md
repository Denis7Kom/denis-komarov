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
| Container queries | Used since 2.9.0: a compact tile has three different widths at one width of the window |
| Subgrid | Used since 2.9.0: headings and texts of the cards of a row start on one line |
| Web Animations API | Already used where it is shorter than a library: the lines of the map |
| oklch, `color-mix()` | Used since 2.9.0 for the new lights, mixed from the colours of the palette; the palette itself is unchanged |
| Page Visibility | Used: the typed line stops in a hidden tab. CSS animations and drawing by frames are stopped by the browser itself |
| `content-visibility` | Used since 2.9.0 only for the large tiles, whose height is known. Not for sections: estimated heights would move the target of a jump and the ScrollTrigger marks |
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

## Libraries asked for on 28.12.2026

| Library | Decision |
| --- | --- |
| Lenis 1.3.32 | Used on devices with a mouse, loaded after the page, off with «Stop animations» |
| Variable font | JetBrains Mono (OFL) in the terminal only. The page keeps the system font, as Denis decided |
| Xterm.js 6.0.0 | No. Checked: the content security policy of the page blocks the styles that it writes into the page, so the policy would have to be weakened. It also weighs 88 KB compressed; the present terminal takes answers from the page and works with a screen reader and on a phone |
| MapLibre GL JS 6 | No. 1.5 MB of code against about 0.5 MB for the whole page, and there is no geography here. The live map of flights belongs to denis-aviation |
