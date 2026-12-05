# Yogurt Run EX special race / Phase 1
URL: ?mode=yogurt-ex&course=story
Normal game default is unchanged. Battle logic: battle.mjs. Visual adapters are gated by specialRace in game.js.
9 racers: Mark II and eight authors. Three laps. Rank 1 wins. Retry resets attacks and ammunition. CPU finish after player.
Controls: GO / ArrowUp throttle; BOOST / Space; Z front bottle; X rear bottle. Touch attack buttons separate.
Tuning: frontReload 2.6s, rearCount 5, cpuInterval 6.5s, slowSeconds 1.6. UI test parameters before start.
External integration: window CustomEvent yogurt-race-result; same-origin parent postMessage, structured type yogurt-run-ex:special-race-result version1. Cross-origin allowlist and narrative integration are Phase 2, not implemented.
Original source attack models retained; optimized copies used in game.
