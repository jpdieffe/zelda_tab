# JJ's Fairy Link

A three-player companion for **The Legend of Zelda: A Link to the Past (USA)**. Dad's Android phone runs the SNES emulator and displays a controller. JJ's Android tablet receives the game video and audio, controls a fairy by tapping or dragging, and fires short-range homing sparks at nearby enemies and bosses. Michelle can join from another phone as an invincible unicorn with a joystick, magic attacks and healing hearts.

**Play:** https://jpdieffe.github.io/zelda_tab/

Hosted on GitHub Pages. No ChatGPT account or login is required.

## Little Fighter 2 on Dad’s computer

Open [Dad’s direct play link](https://jpdieffe.github.io/zelda_tab/lf2/?role=dad) in desktop Chrome or Edge. The game starts automatically. The first visit downloads about 30 MB from the [same source as OpenLF2’s browser player](https://github.com/OpenLF2/OpenLF2/blob/v1.2.1/dist/web/installer-store.js). The game checks the size and SHA-256 digest before reading the data and saving it locally in IndexedDB. Later visits reuse the verified copy when browser storage is available. There is no file selection, upload or Windows installation.

[JJ](https://jpdieffe.github.io/zelda_tab/lf2/?role=jj) and [Michelle](https://jpdieffe.github.io/zelda_tab/lf2/?role=michelle) can open their own links and enter Dad’s two-letter code. Everyone can also use the [player selection page](https://jpdieffe.github.io/zelda_tab/lf2/). Each child receives a live view of just the game. Sound is optional. Keep the host tab open. The room codes are separate from Turtles.

Dad uses the arrow keys to move, A to attack or confirm, S to jump or go back, D to defend and F1 to pause during a match. For co-op, press A on **Stage Mode**. Each player presses Attack to join, picks a fighter with left and right, then presses Attack to confirm. Once everyone is ready, choose zero computer teammates and **Fight!**.

**Press F1 in a match** to see each player's five special moves and the shared Mirror Ball. Press F1 again to resume. All 24 playable forms have their own set, including hidden characters when available. Enter the keys in order with quick taps. On touch screens, use Super for E, Attack for A, Defend for D and Copy for W.

| Input | Move | Mana |
| --- | --- | --- |
| E | Signature move | 12% |
| E, left or right, A | Horizontal special aimed that way | 18% |
| E, up, A | Up special | 20% |
| E, down, A | Down special | 16% |
| Hold A, then release | A normal attack followed by a charged move once “Release” appears. Fill the gold bar for full power. | No extra mana |
| Hold D | A blue aura appears after a short delay and restores mana until full. | Regenerates |
| W | Fire Mirror Ball toward the first nearby fighter in your lane. | Free |
| Hold D and tap W | Return to the fighter you started with. | Free |

Mirror Ball copies an ally or enemy and their moves without hurting them. Your health, mana, team and controls stay yours. You can copy several fighters in a row and still return to your original form. On a touch screen, tap **Copy** in the middle of the arrow pad to fire. Hold **Defend** and tap **Copy** to return.

For example, Davis fires Meteor Fists with E, right, A. Hold A for his Dragon Wake beam. John can heal nearby teammates with E, down, A. The original Defend combos remain available.

**Playing Deep**

Tap E to charge Titan Blade. His sword grows to three times its usual length, extending normal swings and doubling their damage for 60 seconds. The gold countdown stops during pause. A fresh cast resets the timer. Changing forms ends the boost.

| Keys | Deep's move |
| --- | --- |
| E, down, A | Earthsplitter drives the blade into the ground. Everyone nearby gets knocked back. Only enemies take damage. |
| E, left or right, A | Flashpoint shoots the blade across the lane and snaps it back. |
| E, up, A | Sky Arsenal raises the blade overhead and sends 27 smaller swords flying up through the ground. |
| Hold A and release | Horizon Split sends a cutting wave forward. |

The unmodified [OpenLF2 Web 1.2.1 player](https://github.com/OpenLF2/OpenLF2/releases/tag/v1.2.1) and its notices live in `dist/lf2/player/`. See the [player source and build instructions](https://github.com/OpenLF2/OpenLF2/tree/v1.2.1) and [third-party notices](dist/lf2/player/licenses/THIRD-PARTY-NOTICES.md). The family mod in `dist/lf2/family/` sets the three seats, adds the moves, selects co-op by default, replaces sharp-hit blood with normal flashes and suppresses the low-health face mark. The fighter list in `moves.js` supplies both the guide and the combat scripts. The game renders the new sprite sheet from `atlas.js` at startup. The new controls apply to live family play. OpenLF2’s original replay format has no Super key.

Run `node scripts/lf2-supers.mjs` with Chrome and the local game file to check all 120 techniques, enemy and teammate collision, keyboard timing, charging, mana recovery, pause and a classic combo.

Run `npm test` for the input and player checks. The three-browser test `node scripts/lf2-browser.mjs --online` checks the automatic download, cached replay, display filter, touch controllers and a co-op match. Omit `--online` to use the local copy at `../Little Fighter 2/LF2_v2.0a.exe` as the test download. Both modes use Chrome and the PeerJS pairing service.

## Original Turtles in Time, family edition

**Play Turtles in Time** on the home screen opens `turtles/`, running the supplied original USA SNES game through EmulatorJS/SNES9x. Dad hosts as Raphael (red) and JJ joins as Leonardo (blue), the game's two native players. Michelle joins as Donatello (purple), a companion drawn from original sprites whose staff hits enter the original enemy collision/damage routines. The original backgrounds, levels, enemies, music, camera and progression run in the emulator. This is a family companion adaptation, not a three-player ROM patch.

All three devices see the same composited video. Everyone moves with arrow buttons and has Attack and Jump. Dad can use WASD/arrows, Space to attack and J to jump. JJ's Attack briefly moves toward the closest enemy before sending the native attack input; Michelle lunges then swings her staff. Dad starts with **25 lives**. JJ and Michelle have infinite lives.

Dad can tap **Autopilot** in the top bar to turn it on or off. It starts off each session. Only Dad's phone shows the switch and its status. It moves the team forward, lines up attacks, breaks grabs, and tries to dodge or shield against incoming attacks. If Dad has selected a boss, it aims that boss's ranged attacks and uses the missile storm. Dad can’t lose health while Autopilot is driving. Healing still works.

Use the arrows, Attack, Jump, Shield, or a boss attack to take over immediately. Dad takes damage normally during manual control. Autopilot resumes about a second and a half after you let go. Tap **Autopilot** again for full manual control. Pauses, questions and cutscenes suspend play. Dad still handles questions and menus.

Each child gets **up to five reward wheel spins per question round**, including the first spin. Tap **Keep it!** to take the current prize or **Spin again** to give it up for a new one. On spin five, only **Keep it!** remains. The next child starts with all five spins.

During boss fights, including Bad Pretzel, Michelle can hold her position or move away while Dad walks or uses Autopilot. The usual catch-up help returns when the fight ends.

JJ’s number choices shuffle between number questions and on retries. The correct number moves to a different button, and every device shows the same order.

JJ's arrow pad is centered with Jump and Attack immediately to its right. On narrow screens the whole control cluster stays together.

In turtle form, everyone has a **Shield** button (keyboard **K**). It tucks the turtle into the original game's curled-up shell sprite for **3 seconds**, blocking damage including boss explosions and missiles. Movement, Attack and Jump stop while inside the shell. Each player's shield is ready again **10 seconds after activation**; the button shows protection time and recharge progress. Giant ninja turtles can shield too; animal forms cannot. Pauses and scripted scenes freeze the timers. Saving preserves recharge time, but loading never restores an active shield. The sprite comes directly from the original spin-jump graphics and uses Raphael, Leonardo or Donatello's native palette.

Dad's **Questions** button pauses the original game and opens a two-question round. JJ practices letters/numbers; Michelle practices addition and subtraction with answers from 11 through 20 and no zero operands. Sight words are paused, with the full list preserved. Both can answer on JJ's tablet; Michelle can also answer her turn on her phone, and Dad has a fallback copy. Question speech plays on JJ's tablet, independently of streamed game music. Joining as JJ enables the voice; turning Sound on or tapping **Hear again** retries it. All current letter, number and math prompts, plus Turtles instructions, retries and reward announcements, use bundled spoken recordings. These play through regular media audio even if Android text-to-speech is unavailable. Other prompts fall back to native Android speech or an English browser voice, with recovery for delayed voice loading or a stalled request. **Hear again** repeats the spoken prompt. Wrong answers allow retries and still earn the reward. Dad can cancel a round without granting powers.

When everyone has answered, each child spins the **42-prize wheel**. After everyone keeps a prize, transformations last for **45 seconds of active gameplay**. Pauses, questions and cutscenes stop the countdown. The timer appears on the game screen and the child's controls. A new round can replace an active prize, and cancelling a round leaves existing powers alone. Temporary powers end on reload.

The seven household heroes use the same controls as the 28 animal forms. Tap or hold yellow for a five-hit combo. Face an enemy and tap blue for a special, which recharges in seven seconds.

| Household hero | Yellow attack | Blue special |
| --- | --- | --- |
| Pop-up Toaster | Crust Crush | Toast Storm launches buttered toast. |
| Washing Machine | Spin Slam | Sock Cyclone whirls loose socks down the lane. |
| Vacuum Cleaner | Hose Bop | Dust Bunnies sends a line of hopping dust bunnies. |
| Toilet Roll | Roll Over | TP Tornado unfurls a waving sheet. |
| Rubber Duck | Bill Bash | Quack Attack sends ducklings through rings of water. |
| Desk Fan | Fan Slap | Paper Gale sends paper airplanes flying. |
| Alarm Clock | Bell Bonk | Wake Up! fires ringing bells. |

Each form has six walking poses, six melee poses and six special poses. The giant ninja turtle uses the original moves described below. Michelle’s regular movement, jumps and staff attacks remain available outside transformations.

**Giant ninja turtle** keeps JJ?s original Leonardo sprites and sword combos or Michelle?s Donatello sprites and staff attack, at twice the size and damage. Move, Jump and Attack keep their ordinary behavior; there is no extra special button or contact kill. Native sword collision damage is doubled only for JJ while this form is active, and Michelle?s ordinary staff hit deals 8 instead of 4.

**King cobra** is a small, quick snake. **Zip Bite** follows a curved dash to the closest available enemy; holding Attack repeats bites. **Chain Dash** visits up to six different nearby enemies, leaving an emerald motion trail. Damage happens when the snake arrives. Future wave arrivals, offscreen targets and unreachable airborne enemies are skipped. Pausing freezes the dash; expiry, disconnect, restore and level changes cancel it.

Bosses have **one-sixth of the previous family health boost** (Baxter starts at **800 HP**), and animal attacks deal bounded damage to every boss. At half health, each boss calls a **60-second stream of 150 enemies from both sides**. Every 30 seconds of active combat, the boss grows to fill the screen, holds still, then releases an expanding explosion and three missile volleys. Jump to dodge; these attacks can hurt animal forms. Boss health, timers and reinforcements survive saving and loading without multiplying health again. Older boosted saves migrate once to the reduced health while keeping the percentage of damage already dealt.

Dad's **Level select** opens all ten original stages, saves the current adventure first, and starts the whole team at the selected stage without changing the room code. Cancel returns to the current game.

Dad's device stores an exact native save plus companion data in a separate Turtles IndexedDB, preserving the previous save as a backup. Saving is allowed during active play with Dad alive; it runs every 30 seconds and on Save, Leave or backgrounding. Load save restores it; Start / Continue sends the original Start input. Dad?s **Reset Game** button asks for confirmation, starts a fresh level-one game, clears temporary powers, and saves the new start. JJ and Michelle stay connected to the same code. Backgrounding Dad pauses the game; tap Resume to continue. Zelda, Mario and the earlier custom game's saves are separate.

Turtles has the same **Update game** behavior as Mario: Dad?s current adventure is saved before refreshing, and a failed save cancels the update. The button is available on every device, including the home and join screens. Updates keep the save database. After Dad updates, start the host again and join the new code on the other devices. The visible build label helps confirm that everyone has the same release. Opening the game checks the latest release automatically; an open game checks every minute and offers **Update available** without interrupting play.

Source lives in `dist/turtles/`. Edit `shell.html` for page markup, then run `node scripts/build-turtles.mjs`. It generates `index.html`, `release.json`, and an immutable release containing the complete JavaScript dependency graph, CSS, and emulator wrapper. The deployment workflow runs this automatically. Older release folders remain available to already-open games. The original ROM is verified with SHA-256 before attaching the family layer. The in-memory player drawing routine and two boss-health display submissions are suppressed, so exact native player sprites or disguises can be composited consistently; the supplied ROM file is unchanged. `assets/family-start.bin` is a fresh level-one state with Raphael and Leonardo selected, not a user save. Pairing uses PeerJS and requires internet and WebRTC connectivity; the emulator initially downloads from the existing EmulatorJS CDN.

`node scripts/turtles-levels-bosses-browser.mjs` checks all ten level transitions, retained multiplayer connections, reduced native boss HP, damage, reinforcements, giant attacks and save/load. `node --test tests/turtles-bosses.test.mjs` checks every boss ID against the original ROM, health scaling, damage limits, wave timing, missiles and persistence.

`node scripts/turtles-autopilot-browser.mjs` checks the switch, automatic play, manual takeover, questions, and phone layouts with three connected browsers. `node --test tests/turtles-autopilot.test.mjs` checks targeting, defenses, boss controls and handoff.

`node scripts/turtles-shield-browser.mjs` checks all three connected controllers, original shell sprites, boss damage protection and expiry, real-time recharge, animal restrictions and phone layouts. `node --test tests/turtles-shield.test.mjs` covers shield rules, native protection, sprite decoding, pause, disconnect and save behavior.

`node --test tests/turtles.test.mjs` checks memory guards, native collision requests, controls, lives, state validation and sprite decoding. `node scripts/turtles-original-browser.mjs` checks the original game with three real Chrome/PeerJS clients, native attacks, abilities, layouts and save reloads. Set `TURTLES_TEST_URL` to the site root to check a deployment.

## Switch to Mario

During a level, Dad can tap **Monsters** to pause and send in one of eight monsters or a swarm. **Stampede** sends 12, **Air Raid** sends 16, **Monster Rain** drops 18, and **Total Chaos** mixes all eight types in a wave of 32. Jump on them or have JJ and Michelle shoot them. Jelly King takes three hits. **Clear all** removes only Dad's monsters, including any still on the way. They disappear on leaving the room, dying, or reloading a save.

Mario's **Jet** button starts a six-question challenge: three letters for JJ, then three alternating math/word questions for Michelle. Retries count toward completion. The earned jet is invincible for the rest of the level, persists through rooms and saves, and ends at the goal/map. Dad flies with his joystick. Both kids aim continuous lasers with their joysticks and hold **Missiles** to shoot homing missiles: blue for JJ, pink for Michelle. JJ's joystick returns during jet mode, and ordinary controls return afterward.

Across Zelda, Mario, and Turtles, Michelle gets only addition and subtraction with answers from 11 through 20. Both operands are positive; subtraction takes away 1-10, so its starting number can reach 30. Her answer keypad shows 11-20. Sight-word practice is paused, and all 23 words remain saved for later. JJ’s letter and number practice is unchanged.

Both kids' Mario shots pass through walls, pipes and platforms. Defeating an enemy produces an orange explosion and a cannon boom through the game audio. These explosions do not damage Mario or the scenery.

Mario levels have **no time limit**. The game disables the original countdown and time-up death, including after loading older saves. Normal hazards and the children's power/recharge timers remain active.

Michelle's **HELP DAD** gift now randomly transforms Mario into one of all 120 Copy Kingdom forms, even when Mario is small. Forms shuffle without immediate repeats and retain their sprites, movement and attacks. Use Run / Power (X) for abilities and open the current form's controls for instructions. Saves preserve the form. Gifts recharge after five seconds of active play and wait for pending transformations. Both children's attacks still aim at eligible visible enemies.

**Play Mario & the Magic Crew** on the home screen, or **Play Mario instead** on JJ's and Michelle's setup screens, opens the three-player Mario game at https://jpdieffe.github.io/zelda_tab/mario/. Dad is Mario, JJ flies a segmented dragon with trailing fireballs, and Michelle controls a unicorn that gains height with each jump tap and falls slowly. Only Dad can die. The game includes the same letter, number and math question flow and surprise powers.

The existing **Fairy Link Tablet APK** opens Mario inside the same app; no separate APK or reinstall is needed. Turn sound on, tap **Kid lock**, accept Android's pinning prompt, and wait for **Android buttons locked**. Back/Home/Recents are then restricted as in Zelda. Hold the parent button for three seconds, or tap **Unlock JJ's tablet** on Dad's Mario controls. If Android pinning was cancelled, **Lock Android buttons** retries. Mario's parent unlock remains accessible during question rounds and without a network connection. Ordinary Android unpin gestures still work; enable a device PIN for unpinning if needed.

Choose Mario on all three devices and join Dad's new code. **Play Zelda instead** returns from Mario's setup screen. Save and leave before switching games. Zelda and Mario saves and pairing codes remain separate. Only Dad handles Mario's bosses with the original mechanics; companion attacks target ordinary enemies.

Mario's deployed files are tracked in `dist/mario/`; `node scripts/sync-mario.mjs` refreshes them from the sibling `mario3-family/site/` working project. The shared deployment tests cover both games. `node scripts/mario-switch-test.mjs` checks setup navigation, and `node scripts/android-mario-test.mjs` checks the existing native app against an isolated Android emulator, including video/audio, pinning, gameplay, question delivery, short/cancelled holds, parent unlock and remote unlock.

## Play

1. Open https://jpdieffe.github.io/zelda_tab/ in Chrome on both Android devices, on the same Wi-Fi.
2. On the phone, choose **I'm Dad → Take the controls**. The included Zelda game starts automatically; there is no ZIP or ROM picker.
3. On the tablet, choose **I'm JJ → Let's fly**, and enter the two-letter code on the phone. You can also tap the code on the phone to copy a direct pairing link.
4. Turn both devices sideways. Tap the full-screen button. Press **START** on the phone once Zelda's title animation finishes, and create/select an ordinary game file.
5. JJ taps or drags on the game picture to fly. The fairy follows Link until JJ chooses a destination, follows scrolling, and returns beside Link when the room changes. A faint ring shows its range. When an enemy is close, the fire button lights up and sparks home toward it. With no target, sparks fire in the fairy's last flight direction (up before its first move), burst against walls, and can be fired just for fun.
6. Tap **Sound on** on the tablet to move game sound there. Leave both browser tabs open and the phone unlocked. The app requests a screen wake lock where supported.

JJ's **5 ARROWS** button fires five straight arrows in a fan, aimed toward a nearby enemy or his last flight direction. Recharge: 1.2 seconds, separate from Fairy Shot. Arrows stop at walls and damage enemy bodies.

No computer or home server is required after deployment. An internet connection is needed to load the app/emulator and reach PeerJS's public pairing service. After pairing, WebRTC streams game video/audio and control messages directly between devices. No TURN relay is configured. Guest Wi-Fi client isolation, VPNs, or networks that block direct peer connections can prevent pairing.

## Michelle's unicorn

Open the same game URL on Michelle's phone, choose **I'm Michelle**, and enter the same pairing code shown on Dad's phone. Turn it sideways. Her phone is a controller; everyone watches JJ's shared tablet. Michelle does not need an APK, ROM or download. The existing tablet APK loads the updated web game when reopened.

- Drag the joystick to gallop. Walls block the unicorn; the character slides along them. It joins beside Link and follows him until Michelle starts steering, and returns beside him in a new room.
- **Attack** fires magic toward the closest vulnerable enemy within 54 game pixels. Without a target it shoots in the last movement direction and bursts against walls. Recharge: 450 ms.
- **Bomb** launches a bomb toward a nearby enemy or the unicorn's last movement direction. It explodes on enemy contact or after 0.8 seconds, damaging enemies within its blast with an explosion sound. Walls stop its flight. Recharge: two seconds, separate from Attack. Companion bombs and arrows have unlimited ammunition, leave Link's inventory unchanged, and cannot hurt the players.
- Enemy contact knocks the unicorn back, followed by one second of recovery. It has no health to lose and cannot die. Enemies and bosses can bounce it; NPCs cannot. Both companions can damage enemy bodies, including jumping statues, armored enemies and bosses. Their attacks share the game's native damage and defeat handling.
- The small **heart button** sends a visible heart toward Link. On arrival it queues one heart through Zelda's original refill animation and sound, clamped to his heart capacity. Recharge: five seconds. It cannot revive Link after death. Room changes and dialogue discard hearts in flight.
- Pausing or losing the connection stops movement. The host expires movement input after 350 ms without a refresh. Each player has a separate connection; Michelle joining/leaving does not replace JJ or his video stream. Only JJ receives video, keeping Michelle's connection lightweight.

The host accepts one JJ and one Michelle per code. A duplicate role receives an occupied-player message instead of displacing the connected player. Only Dad's phone runs and saves Zelda. Refresh Dad's page and reopen JJ's app for a new version before adding Michelle.

## Learning magic

Dad taps **Questions** on his controls during play to pause Zelda at **Get ready for questions** on the big tablet. Questions only start when Dad requests them; there is no timer, including during combat. Tap **We’re ready!** to start. JJ answers first: listen to a letter name and tap it from three choices. Michelle answers next, also on the tablet: addition/subtraction with an answer from 0 through 10 and a full ordered keypad (0-9 plus 10), alternating with a spoken sight word to find among three choices. **Hear again** repeats the prompt. A wrong answer prompts **Try again** until the child finds the answer; only a correct first attempt earns a bonus. Tap the next-turn button between children, then release the magic to resume.

Each round randomly selects a surprise power from a shuffled set of four, with no immediate repeats. A correct first attempt earns that power for the child. Both correct first attempts give both children the stronger team version. The tablet announces the reward before **Release the magic!** resumes play.

- **Lasers:** 20 seconds of steerable beams through walls. JJ drags on the tablet to aim; Michelle aims with her joystick. The team version gives two giant beams.
- **Lock-on missiles:** five seconds of automatic homing volleys that fly through walls and hit enemy bodies. The team version fires more missiles with stronger explosions.
- **Dinosaur rampage:** 20 seconds as a big dinosaur. JJ drags to move; Michelle uses her joystick. Both can walk through walls and crush enemies on contact. Team dinosaurs are larger and stronger. When Michelle changes back, she returns to clear ground beside Link so she cannot get trapped inside scenery.
- **Meteor smash:** a giant meteor lands at the child's location after a short warning, damaging nearby enemies through walls. The team version drops a larger, stronger meteor at each child's location. Moving after the warning does not move the impact point.

The powers use Zelda's native damage, boss reactions, defeat and drops. NPCs and scenery remain protected, and the powers cannot hurt the players. Firing and meteor impacts use the game audio. Timed powers freeze during questions, pauses and dialogue. Room transitions clear projectiles and pending meteor impacts. A new earned power replaces that child's previous power; a wrong answer or skipped round preserves any existing time remaining. Normal movement returns after lasers, and ordinary collision returns after dinosaur form.

The Questions button is available during active play with JJ's tablet connected. It is disabled during dialogue, Zelda menus, manual pauses, and an existing question round. Reconnecting the tablet restores the same pending question. Dad can use **Skip this round** to resume without a reward. Both children answer each round even if Michelle temporarily disconnects her phone; reconnect her phone to use her character's power.

Michelle's deck uses the 23 current words in `edu_games/weekly_agendas/heart-words.js`, introduced through October 26, 2026: a, by, I, as, is, he, be, here, she, the, what, and, love, my, pretty, says, little, new, come, make, baby, father, mother. Words and letters shuffle without repeats until their deck is exhausted. All 132 addition/subtraction facts use operands and answers from 0 through 10.

Tablet APK 1.2 adds native English speech for these prompts; Chrome uses its speech engine. Question audio is separate from the game-sound toggle. If speech is unavailable, **Grown-up prompt** reveals the text to read aloud. No microphone or AI service is used.

## Team tank challenge

Dad's separate **Tank challenge** button starts four questions on the tablet: two letters for JJ, then one math question and one sight word for Michelle. Completing all four questions earns the tank. Wrong answers prompt another try, and retries never take away the tank reward. Both children's controllers must be paired to begin. The ordinary **Questions** button keeps its two-question surprise rewards.

After **Build the tank!**, Link, the fairy and the unicorn combine into one invulnerable tank. Outdoors, Dad's joystick drives the tank across walls, water and pits; the camera follows across outdoor area boundaries, and its tracks crush ordinary scenery. Indoors, dungeon walls, room boundaries, stairs, chests, switches and other puzzle objects remain intact and stop the tank. Release the tank and use doors or stairs as Link. Bypassing a dungeon doorway could leave the room graphics and collision map out of sync; indoor wall bypass is now disabled. The tank can still damage enemy bodies. Doors and entrances block the tank's whole body and are never destroyed. Puzzle objects and NPCs are protected.

- JJ taps or drags on the game to launch three missiles along weaving paths toward that point. Recharge: 0.35 seconds.
- Michelle holds her joystick to fire and aim a rainbow laser; releasing it stops firing. Her separate **HEART MISSILES** button launches three hearts toward a nearby enemy, or the laser's direction when no enemy is available. Recharge: 0.8 seconds.
- Dad taps **Release tank power** to separate the characters and resume normal movement. There is no countdown. Release before using a doorway. If the tank is over water or another unsafe tile, Link returns to nearby clear ground.

Pausing freezes tank movement and projectiles. Losing joystick input stops the rainbow beam. Saves and exported backups contain a normal, visible, vulnerable Link on safe ground, rather than an immobilized tank pilot. Rubble lasts for the current room visit; reloading a room or save restores its terrain. Tank powers do not persist across reloads.

## Phone controls

Dad's phone shows the live game, including both companions, between the joystick and action buttons in landscape. In portrait the game sits above the controls. **Enlarge game** opens a bigger preview; close it to return to the controls.

The large left joystick has a floating thumb origin: touch anywhere inside the circle, then drag to walk in any of eight directions. Lift your thumb to stop. The deadzone ignores small thumb movements. B is now 112 pixels across in a normal landscape view (96 on short screens), with A, X and Y spaced around it. Steering and sword presses work simultaneously.

## Android tablet app

For Android's bottom Back, Home and Recents buttons, install [Fairy Link Tablet](https://jpdieffe.github.io/zelda_tab/downloads/fairy-link-tablet.apk) on JJ's tablet (Android 8+). Open the APK and allow installation from your browser if Android asks, then open **Fairy Link Tablet**, pair with Dad's phone, enable sound and tap **Kid lock**. Accept Android's **Pin / Start** confirmation. The lock bar must say **Android buttons locked** before handing over the tablet. If the prompt is cancelled, **Lock Android buttons** retries it.

The APK uses a WebView with immersive system bars, suppresses Back while locked, and requests Android screen pinning to block Home and Recents. A deliberate Android unpin gesture can still exit screen pinning; enable a PIN/password for unpinning in Android Settings if needed. This is ordinary Android screen pinning, not device-owner kiosk provisioning. No reset, root, device administrator or computer during play is required. Dad's **More > Unlock JJ's tablet** or the tablet's three-second parent hold releases both the game lock and Android pinning. Outside kid lock, Back asks before closing.

The app loads this same GitHub Pages game and receives WebRTC video and audio. It requires internet and an up-to-date Android System WebView. No camera, microphone, storage or accessibility permission is requested. Existing phone saves stay in Chrome on Dad's phone. Android WebView does not share Chrome's storage.

Tablet app 1.1 fetches fresh game files and refreshes the idle pairing screen when reopened from Home, so web updates do not leave it using an old room-code format. Returning to a connected game preserves the session.

Build with `node scripts/build-android.mjs` using Android SDK platform/build-tools 35 and Android Studio's JDK. Override `ANDROID_HOME` and `FAIRY_JAVA_HOME` if needed. The signing key is stored outside the repository in `../.tools/fairy-android-signing`; back it up to preserve APK upgrade compatibility. The release APK disables WebView debugging. `--debug` builds a separate ignored test APK. Source is in `android/` and build output is ignored.

## Kid lock and Android setup

On JJ's tablet, turn sound on, then tap **Kid lock**. It requests fullscreen and hides the normal toolbar, including Leave, Sound and Fullscreen. Long-press/right-click menus, selection, drag menus and page zoom/scroll gestures are suppressed on the play screen. Moving the fairy and firing still work. A same-page history guard catches ordinary Back navigation while locked. If Android exits browser fullscreen, **Restore fullscreen** brings the game back.

Hold **Hold 3 sec to unlock** continuously to restore the parent controls; releasing, moving off the button, cancelling a touch, or switching apps cancels the hold. Dad can also use **More > Unlock JJ's tablet** on his paired phone.

For the address bar and Android buttons:

1. Open the game in Android Chrome, choose **Chrome menu > Add to Home screen > Install**, and launch the **Fairy Link** icon. The supplied app manifest requests fullscreen app display, with no address bar. The installed shortcut opens JJ's pairing screen. If Chrome only offers a browser shortcut, that shortcut may still show browser controls; use fullscreen plus the in-game lock.
2. In Android Settings, search for **App pinning**, **Screen pinning** or **Pin app**. Enable it and require the device PIN/password when unpinning.
3. Open Fairy Link, open Android's Recent apps/Overview, tap its app icon, and choose **Pin**. Exact names and gestures vary by tablet.

Kid lock prevents accidents; a webpage cannot disable Android system navigation or guarantee that browser Back never leaves. App pinning supplies the system restriction. Parent hold/remote unlock only unlocks the game UI; Android's own unpin gesture and device PIN still apply. Installation does not make this game offline: internet is still required to load and pair. [Android's pinning instructions](https://support.google.com/android/answer/9455138?hl=en), [web app display modes](https://web.dev/articles/add-manifest).

Run `node scripts/kid-lock-test.mjs` to verify lock controls, cancelled/short holds, Back navigation, fullscreen recovery, continued play, manifest parsing and icon loading. The three-device browser test also verifies unlocking from Dad's phone, simultaneous pairing, unicorn movement, native enemy damage and heart healing, knockback, pause handling, and independent reconnection.

## Story compass

A small gold arrow beside Link points toward the next story destination outdoors. The objective appears above the game picture and on Dad's controller. It updates from the current save's inventory, pendants, crystals and story flags; reloading a save does not reset its progress. Turn it off in **More > Story compass**.

Outdoors the compass points to the story destination. Inside dungeons it reads the currently loaded collision plane and draws a gold walking path with repeated direction arrows to a nearby chest, passage, stairs or puzzle object. Dad's **Step-by-step guide** expands the route into short instructions such as 'go up about four floor tiles, then left five; walk left through the doorway.' It explains keys, chest interaction, switches, movable blocks, torches and room enemy requirements. **Guide to another nearby target** cycles the reachable targets. Arrival doors are deprioritized so the guide does not immediately send you back. Desert Palace guidance uses the saved Big Key and Power Glove and points outside to the rear entrance once the glove is collected.

Routes cover the current room and floor; they update after room transitions, opened doors and changed tile collision. They avoid walls and pits instead of drawing a straight arrow through scenery. This is room navigation and puzzle assistance, not a complete scripted solution to every dungeon. Use the original X map for the broader layout. Release the tank before following the walking route.

**Unstuck** on Dad's controls uses the game's native entrance reload sequence to rebuild the room, camera and collision layers together. Collected inventory, keys, health and story rewards are preserved. Before recovery, a separate original snapshot is stored on the device. A completed repair becomes the new normal save. Autosave refuses active dungeon states whose coordinates are outside the loaded room, so those cannot replace a good save. Recovery is available during living indoor gameplay, including a stuck room transition; it does not revive Link. The original pre-recovery state can be downloaded from More. Personal saves and test screenshots are never deployed.

## Saving

The latest save state is stored in IndexedDB on the phone, under the site's origin. The game saves every 30 seconds while running, on **Save & keep playing**, and when the phone tab is hidden. The last state is restored automatically when starting the game. **More → Download save backup** exports a portable state file; **Restore backup** loads it. Closing Android Chrome abruptly can lose changes since the most recent completed save. Clearing browser/site data removes local saves.

The supplied USA ROM is bundled at `dist/assets/alttp-usa.sfc` and is published with the app. It is publicly downloadable from this repository and GitHub Pages. The phone loads it automatically; JJ's tablet only receives the game picture, audio and session-status messages. PeerJS handles connection metadata; the ROM is not sent to it. Personal saves and test screenshots are not published.

Saves belong to the website address where they were created. If you previously played at another address, download a save backup there and restore it here. Existing saves on this GitHub Pages address continue to work.

## GitHub Pages deployment

Push to `main` to run `.github/workflows/pages.yml`. The workflow runs the game-rule and bundled-ROM integrity tests and publishes only `dist/`. Configure the repository's **Settings → Pages → Source** as **GitHub Actions**. The repository and app, including the bundled game, are public. Save states, test screenshots, local dependencies and hosting credentials are excluded.

All app assets use relative URLs so they work at the `/zelda_tab/` project path. Pairing still uses PeerJS and WebRTC; GitHub Pages serves the app files and does not run the game or relay video.

## Fairy rules and scope

- Range: **54 SNES pixels**; movement: **125 pixels/second**; cooldown: **650 ms**.
- Each spark queues **1 damage unit** through the original game's pending-damage and recoil timers. Zelda itself handles health reduction, defeat, drops and room progression.
- Targets cover the game's hostile creature and boss types, including Armos statues/Knights, high-HP enemies and armored enemies. Magic bypasses ordinary weapon immunity. NPCs, tutorial guards, switches, items, scenery, duplicate boss images and scripted defeat sequences remain excluded. Blind counts native recoil hits; Trinexx side heads and yellow Stalfos first react to stun hits, and Ganon's final phase first becomes vulnerable before taking damage. Trinexx's side heads still unlock its final body phase.
- Sprite state, health, invulnerability flags, floor, screen position, type, scene and distance are checked. A target is revalidated on impact. Dialogues, pause menus and room transitions disable shooting.
- The fairy is an overlay tied to the emulator's live RAM, not a ROM patch. It is not persisted inside Zelda save states. Projectiles read live dungeon tile attributes and decode overworld collision through the bundled ROM's tile tables. They sweep in small steps to stop at walls and closed doors, while flying over pits and water. Sparks at the screen boundary burst and disappear. They do not activate switches or damage scenery.
- The included USA ROM is verified against SHA-256 `66871d66be19ad2c34c927d6b14cd8eb6fc3181965b6e517cb361f7316009cfb` before starting. Randomizers, ROM hacks and other regions need separate memory profiles.

## Development

Requires Node.js 24+ and Chrome for browser tests.

```sh
npm ci
npm test
npm run dev
```

Local preview: `http://localhost:4173`. HTTPS is required on real phones/tablets for WebRTC canvas capture, Web Crypto and wake lock. `localhost` is considered secure for desktop testing.

```sh
npm run test:browser
```

With the opening-game fixture at `test-results/active-game.state`, run `node scripts/tank-scroll-browser-test.mjs` to check native tank scrolling, outdoor crossings in all four directions, indoor wall and room-boundary protection, and visible release from the tank.

The browser integration test starts the bundled game without selecting any file and uses the installed Windows Chrome executable. Set `CHROME_PATH` for another installation. Test screenshots and local save states go in ignored `test-results/`. They are never included in `dist/`. The Node tests cover bundled-ROM integrity, memory location, target filtering, native damage queuing, coordinate transforms, cooldown, free shots, wall sweeps, target loss, scrolling, dungeon floors, ROM collision decoding, story progression, compass coordinates, and invalid inputs. The browser test verifies an empty-room shot hitting a real house wall, compass text/toggle relaying to the tablet, and native enemy damage through the emulator.

## Implementation and references

- `dist/app.js`: UI, automatic bundled-game loading, ROM validation, controller input, save states, audio routing and canvas streaming.
- `dist/network.js`: one host with independent JJ and Michelle connections, role validation, targeted/broadcast messages, WebRTC video to JJ, heartbeat and reconnection.
- `dist/zelda.js`: verified USA RAM map and native damage adapter. It locates the 128 KiB live WRAM by matching a Snes9x save snapshot, excluding serialized copies, checking the live frame counter, then verifying a second snapshot. It never writes to an unverified memory address.
- `dist/fairy.js`: shared companion movement hooks, auto-targeting, free shots, projectile sweeps, bursts and fairy drawing.
- `dist/enemies.js`: hostile sprite classification and boss body/phase guards.
- `dist/unicorn.js`: joystick movement, wall sliding, enemy knockback, unicorn drawing, and healing projectiles.
- Healing uses `link_hearts_filler` at WRAM `0xF372`, verified against [the original HUD refill path](https://github.com/snesrev/zelda3/blob/master/src/hud.c); one heart is eight units. Link's current health is never directly overwritten by companion healing.
- `dist/tank.js`, `dist/tank-terrain.js`: shared tank controls, native Link protection, door guards, terrain crushing, safe release and save cleanup.
- `dist/powers.js`, `dist/reward-types.js`, `dist/dinosaur.js`: surprise reward selection, homing missiles, meteor impacts, dinosaur form and shared reward labels.
- `dist/collision.js`: live dungeon and overworld wall detection.
- `dist/guidance.js`: story milestones, ROM entrance coordinates, objective hints and compass drawing.
- [EmulatorJS 4.2.3](https://github.com/EmulatorJS/EmulatorJS/tree/v4.2.3) is loaded from its versioned CDN. [GameManager source](https://github.com/EmulatorJS/EmulatorJS/blob/v4.2.3/data/src/GameManager.js) documents the actual input and state interfaces used here.
- [snesrev/zelda3 variables](https://github.com/snesrev/zelda3/blob/master/src/variables.h), [sprite damage handling](https://github.com/snesrev/zelda3/blob/master/src/sprite.c), and [sprite dispatch table](https://github.com/snesrev/zelda3/blob/master/src/sprite_main.c) were consulted to verify RAM addresses and target types.
- Collision and guidance also use the original [tile detection](https://github.com/snesrev/zelda3/blob/master/src/tile_detect.c), [map progress masks](https://github.com/snesrev/zelda3/blob/master/src/messaging.c), and [ROM entrance/table layout](https://github.com/snesrev/zelda3/blob/master/assets/extract_resources.py).
- [PeerJS](https://peerjs.com/client/getting-started) 1.5.5 is vendored with its license in `dist/vendor/`. EmulatorJS is GPL-3.0; Snes9x uses its own license and is fetched by EmulatorJS from its CDN. The Google Fonts stylesheet is optional; system font fallbacks are provided.

Real Android performance, Wi-Fi latency, heat and audio behavior depend on the devices. Desktop browser integration testing cannot replace a session on the physical phone and tablet.

Combat verification: `node scripts/combat-browser-test.mjs` uses the ignored `test-results/active-game.state` (or `TEST_SAVE`) in an isolated emulator. It checks real enemy HP loss, special boss reactions, both players' normal/giant laser damage, native firing sounds, and the Armos boss defeat/drop sequence.

Question recordings are generated locally with `powershell -File scripts/build-question-recordings.ps1` using the installed Microsoft Zira Desktop voice. The finite curriculum contains no student data. The WAV clips live in `dist/question-recordings/` and load only when needed; releases share the same recordings. After changing question text, regenerate the manifest and recordings, then build Turtles.

The 50-enemy reward schedules one Foot Soldier roughly every 0.61 seconds, from the right, with the final arrival at 30 active seconds. Pauses freeze the schedule, screen attacks cannot damage waiting arrivals, and the reward ends after all 50 have been defeated.

Animal artwork and prompts are listed in `docs/animal-art-prompts.json`. Run `node scripts/draw-household-sprites.mjs` to preview the seven original household fighters in `test-results/household-poses.png`. Add `--write` to build their transparent WebP sheets and update `dist/turtles/sprite-assets.js`. Both types of artwork live in `dist/turtles/assets/animals-illustrated/`. Run `node scripts/turtles-wheel-multiplayer.mjs --household` to check the wheel and controllers with three connected browsers.
