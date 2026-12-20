# Drawer Staircase on Duty — World's Worst Guard Dog: The Snack Heist

[![make.fun bounty](https://make.fun/badge/u-ikancesi-world-s-worst-guard-dog-the-snack-heist-525e4e1a.svg)](https://make.fun/c/u-ikancesi-world-s-worst-guard-dog-the-snack-heist-525e4e1a?utm_source=github&utm_medium=readme&utm_campaign=u-ikancesi-world-s-worst-guard-dog-the-snack-heist-525e4e1a)
[![rank](https://make.fun/badge/u-ikancesi-world-s-worst-guard-dog-the-snack-heist-525e4e1a/khaw22/guard-dog-drawer-staircase/rank.svg)](https://make.fun/c/u-ikancesi-world-s-worst-guard-dog-the-snack-heist-525e4e1a/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-ikancesi-world-s-worst-guard-dog-the-snack-heist-525e4e1a)
[![reward](https://make.fun/badge/u-ikancesi-world-s-worst-guard-dog-the-snack-heist-525e4e1a/khaw22/guard-dog-drawer-staircase/reward.svg)](https://make.fun/c/u-ikancesi-world-s-worst-guard-dog-the-snack-heist-525e4e1a/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-ikancesi-world-s-worst-guard-dog-the-snack-heist-525e4e1a)

Entry for the make.fun bounty **World's Worst Guard Dog: The Snack Heist**
($2 pot): one original, completely wordless comedic image of an overly
friendly, clueless guard dog enthusiastically helping a tiny sneaky animal
raid snacks from a kitchen counter instead of guarding the house.

## The gag

The device is the **drawer staircase**: the guard dog has proudly pulled
the three kitchen drawers out into a staircase, holds the bottom drawer's
handle open with one paw, and presents the whole arrangement with the
other paw — tail wagging, star badge on his collar, beaming at the
viewer. The raccoon climbs his staircase mid-scramble: one foot on the
top step, one paw grabbing a cookie toward the open jar, cheeks already
stuffed, loot sack beside him on the middle step. The help is not
passive: the dog built the burglar's access route out of the kitchen
furniture and is holding it open.

The picture is wordless by construction — `main.ts` draws shapes only,
never lettering. Faces and poses are exaggerated to read at a glance:
the dog's misplaced pride (raised brows, huge grin, tongue out, pride
sparkles) against the raccoon's sneaky success (bandit mask, stuffed
cheeks, smug grin, crumb trail up the steps). The composition is one
clean frame: dog, staircase, raccoon, cookie jar.

## How it runs

`main.ts` (Node, no dependencies) rasterizes the cartoon at 2x with
hand-written shape primitives, downsamples to 1024x1024, encodes a PNG
with Node's built-in zlib, validates the sealed gate with `assertGate()`
(PNG signature, 1024x1024, at most 1 MiB), and writes
`/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR/entry.png`). Output is
deterministic: two runs produce byte-identical files (44,485 bytes),
verified in a grader-style rehearsal (read-only tree, unprivileged uid).

## License

MIT (see LICENSE).
