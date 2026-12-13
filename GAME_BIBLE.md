# Aðventugarðurinn í háska · Game bible
**Third edition • 13 December 2026 • Design direction and playtest criteria**

A child loses a red star. You chase it through the snow, hang it back on the tree, and hear two notes. The lights on the big tree start spitting sparks. There is time to sprint over and kill the switch, or leave it and hope you remember where the extinguisher lives. This is the rhythm of a good shift in Keflavík.

## What we keep

The park is a real place to learn. Keep the 16 named locations, Icelandic voices, original character art, music, warm huts, winter light and a little municipal absurdity. Preserve the art on the start screen. Gully thinks ahead and can call for help. Raven covers ground faster and handles the trailer himself. Both can finish. Nobody needs to read a manual to do the first job.

The reference build is aron5109/adventugardurinn-gemini-fixes at 027166e32b544907b757b3bc638bad9d0024d520. Its bundled HTML has Git object ID 17750611e301edd64933cf24551f0eed3bf6c6ac. The source build reproduced that exact object before changes.

| Observation in that build | Decision for v3 | What to look for |
| --- | --- | --- |
| The cat walks through the starting silhouette. Arches sit across the face. | Protect the actor and move the cat's start. | At spawn both boots and the head are easy to find. |
| The lens follows each step. Very close zoom masks the next turn. | Keep one angle. Give the walker a little freedom in frame and look ahead gently. | Tap a direction, reverse it, then hold it. No camera twitch on a tap, no bounce at rest. |
| The guide can aim straight through the skating rink. | Lead around hard obstacles. Keep the final marker outside the sprite. | Walk to the toilet from the arches without memorising the detour. |
| Calls, status alerts, speech and action buttons claim the same space. | Use one announcement position, one action position and one speaking character. | Ring during a weather change with a need at 90%. Read the next step. |
| Controls advertise debug features. The task button can retain keyboard focus. | Keep test controls out of normal play. Release movement on pause and return focus on dismissal. | Open the map, close it and walk with no mouse click. |
| The first minute can be empty. A task list full of timers can punish reading. | Offer an optional quick win near spawn, then give the player room. Pause when reading the journal. | Discover an action before the first timed call. |
| Returning the extinguisher can end a shift without warning. | Distinguish the last step, then show a shift record. | Know what won, see the result and choose either character again. |

## A shift, beat by beat

1. **Arrival.** Pick a character. Start at Ljósbogarnir with 70% of that character's energy and 1.500 kr. Show one short introduction. A small optional activity teaches steering and gives an early reward. The first scheduled jobs still have a minute of breathing room.
2. **Rounds.** An arrow helps with the first open job. A manual choice in Verkefni has priority. Switch the destination within a job without renewing the deadline. A quick response can prevent a fire. A slower player can recover with the extinguisher.
3. **Complications.** New ordinary assignments start at least 35 seconds apart. Leave space for the mayor's briefing. A blizzard lasts one active minute. Let visitors clear the grounds. Avoid sending the player to unavailable guests. The bear shift requires three minutes outdoors with guests. A five-minute clock should allow a fair return trip.
4. **Finale.** Grýla gets priority from 3:15 when conditions allow. Direct the player to the tool and then to her. The return to Baksturskofinn keeps the original 15-minute deadline. Make that final hand-in a deliberate act. Ordinary jobs have five minutes. Missing one names the job. The fridge secret requires an explicit second choice.
5. **Encore.** Show elapsed active time, jobs and optional progress on conclusion. A new shift resets actors, timers, quests, inputs and cues. Keep personal control and sound settings. No network score upload.

### Encounters

| Where | Interaction and payoff | Regression to prevent |
| --- | --- | --- |
| 1 and 2 | Switch off sparks within 32 seconds or fetch, spray and return the extinguisher | A spent tool cannot serve two jobs. |
| 3, 15 and 16 | Cocoa and marshmallows for Gully, coffee and a hot dog for Raven. Rest by the fire. | No charge for refusal, no repeated purchase on held input. |
| 6 and 10 | Reach the actual door past the rink. Call Raven, drive the trailer or step inside. | Choosing the door must never trigger a call. |
| 10 | Put on the bear suit, entertain guests, return the suit. | Indoor time cannot count as a performance. |
| 11 and the snowman | Recover the red star or carrot. Return it to its owner. | A picked-up prop leaves the snow. The arrow follows the second step. |
| 12 | Ask the leader, enlist Jólakötturinn, follow the chase. | Give the camera and controls back together. |
| 13 | Repair the gate. Collect strays and close up. | Never ask for a loose animal already following the player. |
| 14 | Hear the mayor, hoist the flag and watch it rise. | Only one reward for the whole sequence. |
| Grýla | Find the tool, catch her, then return it. | No accidental victory while treating a tree fire. |

## How it should feel

**Hands.** Start on press and stop on release. Arrows and WASD are screen-relative. Normalise diagonals before applying fatigue. Move through small, bounded collision steps and slide along walls. Touch supports a sliding thumb and a second finger. A visible action works with one primary key. Keep E, K and F for returning players. Esc backs out. Repeated keydown cannot confirm an irreversible choice.

**Lens.** Start a fresh profile at 150% zoom. Keep the player’s saved zoom across releases. Fixed 170° map rotation and 40° tilt. Smooth the focus in map units, project once and round to whole canvas pixels. Ease look-ahead from actual velocity. Do not tug against a wall. Cap subject displacement in portrait. Reset on spawn, a distant cut or leaving an interior. Keep a single focal point through the cat chase. Respect reduced motion. Never shake the HUD or flash the whole screen for a routine success.

**Light and shape.** Blue snow in shadow, warm windows, a small pool of light under the lamps. Place feet on the same plane as their shadows. Keep the original painted sprites crisp. Use dark midnight ink, blue enamel, pale ice edges and warm gold for the current action. Mint means resolved, coral means urgent. Pair colour with a symbol or word. Use a stepped two-pixel edge, a dark keyline and a short solid drop shadow. Icelandic glyphs belong in every typeface.

**Cast.** Match the [Snjóvaktin drawings](docs/snjovaktin-samanburdur.png) from `gemini-fixes` at `027166e`. Check [the cast in the park](docs/snjovaktin-gardur.png) and [step through poses](https://aron5109.github.io/adventugardurinn-v3/samanburdur/). Preserve the scale of the seven guests and three skaters relative to Gully. Keep the mayor’s telephone hand, the police lights and the trailer hitch aligned throughout motion. Scale the cat as a whole frame to keep snow from showing through the coat. Check the internal canvas size as well as zoom, especially in short landscape. See [the reference tests](docs/MYNDPROF.md).

**Reading order.** Keep place and navigation at the top, condition and touch controls at the foot. Keep the walking lane open. Pin actions to a stable edge. A phone call takes precedence over a routine report. Keep one short report visible at a time. A task update replaces obsolete instructions. The storm clock is persistent. Dialogue belongs to the speaker. Menus use the same borders, selection treatment and verbs. Hide engineering controls during normal play.

**Sound.** The park track belongs under the action. A soft, rising two-note phrase confirms a job. A lighter note rewards exploration. Keep them short and respect the effect switch. Opening a menu or hiding the tab must quiet positional loops. No music before interaction. Visual feedback carries the same information in silence.

## Direction for the next scene

**Frame the boots first.** The actor's ground point rests at 55% of the canvas height. At most five map units of movement fit inside the inner camera band. A tap under 75 ms should give a step without starting a look ahead. After that, build anticipation over 125 ms using actual travel. Limit the lead to 26 map units and shorten it further in a small viewport. A change of room can cut the view. A change of direction cannot.

**Allow for a thumb.** A clear line between two places can still send a player into the corner of a fence. Check a full 18-unit stride in the closest of the eight available directions. If it clips the fence, show the turn out, leave the gate solid and let the player steer. Try the walk from Hreindýrin to the snowball leader as Raven. Repeat with slow taps and a held diagonal.

**Make the choice obvious.** Use midnight blue `#11274A` for panels and the darker `#08142C` for their edge. Place gold `#FFDA85` on the first available action, mint `#89EFBF` on success and coral `#FF9986` on a warning. Set short headings and numerals in Ljós. Use sentence case and the regular interface face for dialogue, instructions and choices. A new verb goes on the button. A reason to act belongs in the journal.

| When two things happen together | What the player sees |
| --- | --- |
| A call comes in while a message is visible | Give the call the whole slot and lower the music. Check the interrupted message again before restoring it. |
| A star is collected during a fire alert | Keep the urgent instruction. Play the chime, update the star counter and show the burst. |
| A critical need competes with a routine job | Give the warning four seconds. Keep the assignment in the journal and resume its introduction if still current. |
| A job is finished while an introduction waits | Remove the obsolete introduction. Show one short result, update stress once and play the two-note cue. |
| The map opens while the player walks | Release held directions, pause active time and quiet the soundtrack. Keep the map orientation. Return focus to the park on dismissal. |

## Release checks

- Compare an actual walk at 30, 60 and 120 display updates per second. Check displacement, idle drift, obstacle clearance and tracking after a reversal.
- Try keyboard at 1280×720, touch at 390×844 and 320×568, and short landscape at 690×320. Repeat with reduced motion. Check the start, picker, two active jobs, calls, map, both rooms, shop, loss, win and replay.
- Test missing audio, disabled local storage, backgrounding, interruption during a touch and a second run as the other character.
- Run the logic and browser suites against the standalone build. Record limits, including which devices were simulated. Keep the source repository untouched. Do not publish a public demo without a release decision.

## Replay and timing

Raven can tap during the upstroke to recover two energy per good throw. The shovel releases at 68% of each 1.6-second stroke. The input window spans 53–83%, with one attempt per stroke. A player who skips this still gets the entire job and its normal reward. The throw prompt uses words as well as colour. Reduced motion hides the moving cursor.

Only winning shifts enter the personal record. Compare resolved jobs first, then collected stars, then the shorter active time. This gives a reason to stay and help the park after Grýla appears. Each character keeps one record in this browser. A fresh shift clears progress. Turning off storage or playing in diagnostic mode leaves the result playable without the record.

## Finding the way

Select a numbered dot or a name on the map for a detour. Walkers should land on a usable approach, especially at the rink, the reindeer gate, the toilet door and Pylsubarinn. On arrival or cancellation, the previous assignment takes over again. Selecting an assignment in the journal cancels a detour. Travel uses active shift time and reading the map pauses the clock. Opening a menu should never buy an item or commit the player to an encounter.

© 2026 Aron Þór Guðmundsson. All rights reserved.
