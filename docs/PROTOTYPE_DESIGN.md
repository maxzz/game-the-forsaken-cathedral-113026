# The Forsaken Cathedral — combat prototype

This is a local, single-screen prototype. It exists to test whether the combat concept in `PROJECT_HANDOFF_CURSOR.md` is understandable in play. It is not the Godot production client, and it does not fill in decisions the handoff leaves open.

The working title is unconfirmed. One encounter is the whole prototype: the nave, one to four acolytes, and the warden.

## What is taken from the handoff

| Decision | How the prototype uses it |
| --- | --- |
| 1–4 players, first registered is host, roster locks | The roster screen. Removing the first name promotes the next one. |
| Shared screen, automatic active player, registration order | One mouse. Planning passes to the next living acolyte when a queue locks. |
| Locked queues are permanent | Lock has no undo. |
| Host confirms turn order every round | The confirm step returns every round. The planning player can reorder their own queue; the host can reorder who goes first. |
| Opponent dice are variable, preparation is visible, the first die is primary | The warden rolls 1–3 dice at the start of the round, in the open, before anyone locks. |
| Primary action resolves first among the opponent’s actions | Crush, when the primary die is high enough, is the warden’s first blow. |
| Card targeting is random | Each warden card names a living acolyte when it is prepared. |
| Invalidated actions fall back | A dead mark is retargeted. An acolyte attack with nothing left to hit becomes Brace. |
| Unused dice are opponent-specific | The warden’s last die, when it rolled at least two, becomes its own guard. Unspent player dice are lost. |
| Encounter victory is “all”, and a shared fall is still a victory | The only opponent must fall. If the last blow drops both sides, the result is victory. |
| Encounter defeat was deferred; a campaign ending is its own screen | A fallen party ends the prototype campaign on a dedicated screen. That trigger is a stand-in, not an approved rule. |
| Dialogue is an overlay, advanced by hand, skippable by the host, and it comes before results | Intro and victory use the banner. Defeat uses the banner, then the ending screen. |
| Three parallax layers, right-left placement, duplicate characters differ by palette | Far, mid, and near layers. Acolytes stand on the left, the warden on the right. Extra acolytes reuse one sprite with a hue shift. |
| Reduced motion | The layer drift stops under `prefers-reduced-motion`. |

## Stand-in numbers

These live only in `src/modules/config.ts`. They are here so a fight can be finished and judged. They are not approved tiers, health, or damage.

- The dice are d12. Health and flat amounts are twice the earlier d6 numbers, and a d6 tier t became 2t − 1, so each tier is met as often as before.
- Each acolyte has 36 health and rolls 2d12.
- The warden has 44 health, plus 20 for each acolyte after the first.
- Strike deals the die. Guard blocks the die until the round ends. Hymn restores 6, from tier 7. Reckless deals the die + 8 and costs 8, from tier 9. Judgment deals 20 and needs an 11.
- The warden’s primary die of 7 or more is Crush (die + 6). Every other used die is Smite (the die).
- Brace, the fallback, grants 2 block.
- Players act in the confirmed order, then the warden, primary first. The handoff does not say how the two sides interleave; this order is the prototype’s choice, so a visible preparation can be answered before the lock.

## How to play

```text
npm install
npm run dev
```

Register one to four names and begin. Skip or step through the dialogue, roll, queue a card onto a die, and lock. With more than one acolyte, the screen passes to the next one. The host confirms the order. Resolve one action at a time, or resolve the rest of the round.

Enter or Space presses the gold button while focus is not in a text field.

A useful first reading of the concept:

1. With one acolyte, notice that the warden’s dice and target are on screen before the queue locks.
2. Spend one die on Strike and one on Guard when a Crush is aimed at you.
3. Lock, confirm, and step. The log should make the guard, the held die, and the primary blow obvious.
4. With two acolytes, let one fall and watch a later warden card retarget.
5. A Reckless blow that drops both sides should still be a victory.

If those moments are readable without opening this file, the loop is carrying the concept. If the log has to be decoded, the presentation is the problem, not the policy labels.

## Modules

Logic is in `src/modules/`. The page in `src/main.ts` and `src/view.ts` only draws state and sends commands.

| Module | Responsibility |
| --- | --- |
| `config.ts` | Stand-in numbers, action catalog, and the lines of dialogue |
| `session.ts` | Names, the four-player cap, and the host |
| `dice.ts` | d12 rolls and the warden’s variable pool |
| `opponent.ts` | Visible preparation, primary die, held die |
| `combat.ts` | One blow, fallback, victory and defeat |
| `encounter.ts` | The round: dialogue, roll, plan, confirm, resolve |
| `app.ts` | Roster screen and commands |
| `state.ts` | Lookups that keep updates immutable |
| `selfcheck.ts` | A scripted fight that runs in development before the page draws |

`npm run typecheck` checks the TypeScript. The scripted fight covers the lock, the held die, primary order, a victory that cuts off the warden’s answer, a shared fall, retargeting, and the dedicated ending.

## Assets in the scene

- `assets/environment/location_cathedral.png` — roster and the campaign ending
- `assets/environment/parallax_far.png`, `parallax_mid.png`, `parallax_near.png` — the nave
- `assets/characters/player_acolyte.png`, `opponent_warden.png` — the two sides
- `assets/ui/die_d12_roll_sprites/die_d12_roll_atlas.png` — the d12: a 16-frame throw that plays when a die first appears, then rests on its last frame
- `assets/ui/action_card_frame.png`, `dialogue_banner.png` — cards and dialogue

`combat_floor.png` and `combat_stage.png` are not in the scene. The floor is a photograph and the stage is a second full nave; either one fights the three painted layers. The d12’s faces are blank and every throw lands in the same pose: the script picks the face, and the number drawn on the front face is the roll. `die_d12.png` is a large still of the same die, and `die_limestone.png` is the retired d6.

## Out of this prototype

Saves, online play, location voting beyond this single nave, and any numeric rule that is still marked open. Those stay in the handoff until they are decided.
