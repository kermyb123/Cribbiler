# Note contrast fix — December 3, 2026

Continuation of prototype review on codex/cribbiler-color-themes-20261203 (PR #2). Base: 91ecd212b871b72f05a0a36c0b05972056299921. Inspected current branch and open PRs before editing; no other session changes found on this branch.

User reported low contrast in handwritten and typed notes and requested white backgrounds or white ink on dark backgrounds.
Implemented fixed white note paper with dark ink (#17212b) and readable secondary text (#475569) for both editors and message cards, independent of color palette and day/night mode. Other app surfaces retain their selected appearance.
Root cause: handwriting was saved as a transparent PNG with dark strokes; displaying it on dark cards reduced contrast. Drawings now export with an opaque white backing, and image/card CSS also gives existing in-session drawings white backing.
Validation: JavaScript syntax passed. Browser computed styles verified white paper and dark typed text for canvas, editor and message cards in all eight palette/mode combinations. Pointer drawing and posting passed; typed note entry and posting passed; final dark-mode message board visually inspected.
No production React/HA/Immich changes or deployment. Physical touch hardware and full application Bun checks not run.
