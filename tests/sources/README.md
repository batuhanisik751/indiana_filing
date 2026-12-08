# Sources the tests check quotes against

`small-claims-manual.pdf` is the Indiana Small Claims Manual (pages say "Updated 12/23/2025"), unchanged, from
https://www.in.gov/courts/files/small-claims-manual.pdf, downloaded December 8, 2026. The word list quotes its
Definitions (pages 6 to 10), and `features/25-word-list.test.mjs` checks each quote against it word for word.

When the Manual is updated, replace this file and run that test.
