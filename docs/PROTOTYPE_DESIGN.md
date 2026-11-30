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

- Each acolyte has 18 health and rolls 2d6.
- The warden has 22 health, plus 10 for each acolyte after the first.
- Strike deals the die. Guard blocks the die until the round ends. Hymn restores 3, from tier 4. Reckless deals the die + 4 and costs 4, from tier 5. Judgment deals 10 and needs a 6.
- The warden’s primary die of 4 or more is Crush (die + 3). Every other used die is Smite (the die).
- Brace, the fallback, grants 1 block.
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
| `dice.ts` | d6 rolls and the warden’s variable pool |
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
- `assets/ui/die_limestone.png`, `action_card_frame.png`, `dialogue_banner.png` — dice, cards, and dialogue

`combat_floor.png` and `combat_stage.png` are not in the scene. The floor is a photograph and the stage is a second full nave; either one fights the three painted layers. The die’s carved pips are decoration: the number on top of the die is the roll.

## Out of this prototype

Saves, online play, location voting beyond this single nave, and any numeric rule that is still marked open. Those stay in the handoff until they are decided.
