# MUTTS Crawl · Playable Journey

[Play on GitHub Pages](https://chad-bearsmith.github.io/MUTTS-Crawl/) or run `npm run dev` and open `/MUTTS-Crawl/` on the local Vite server.

## What’s new in 0.8.36

**Start a new Journey to encounter the updated Enemies.** Some stronger Enemies can defend repeatedly, dodge while defending, or change their defense as they become Wounded. Others rely on concealment or stronger Boons. Basic Foes and Basic Elites are unchanged. Existing Journeys keep their original Enemy generation.

If neither side can break through, **Flee** returns you to town. Leaving an unfinished dungeon forfeits its unbanked Wealth and found Equipment.

## Combat under [SRD 42](BUILD-REVIEW-58.md)

Combat begins with the Deployment Round. The first turn in Initiative order starts Round 1.

Your Defeat Threshold equals five times your current Health Skill Total. The same rule applies to Enemies and Independents. [Automatic] Reactions handle their own Critical results and move as far as the roll and battlefield allow. When a Reaction requires a successful or failed result, only matching effects count. For example, if a Bane lands but Fire fails, [On Fire] [If Success] stays unavailable.

## Getting Started

Play on your phone in landscape. The installed app requests fullscreen at launch. A mobile browser requests it when you first tap the game and tries again on interaction after a browser exit. Your browser can still refuse fullscreen or leave its controls visible. If the phone stays in portrait, the game turns the entire view sideways so you can play with the phone held horizontally. On desktop, use **Settings → Toggle Fullscreen** where supported.

The game fits the largest whole multiple of 960 × 540 physical pixels inside the stable safe area. In a phone browser tab, it reserves space for the browser bars. The installed app and mobile fullscreen keep the measured pixel scale when Android briefly reduces the app window for the status and navigation bars. These bars may temporarily cover an edge of the game. Rotation, entering or leaving fullscreen, and window resizing still adjust the frame. Fullscreen can double the game size when hiding browser controls frees enough space for 1920 × 1080. Extra space stays outside the frame.

Choose New Journey, choose a character and enter a name. Open Rolled Builds and select a Skill name to inspect its Tags. Choose one of three builds and select Begin Journey to create a separate save. Each Build starts with six 100 BP Skills plus 100 BP split between Health and Stamina. The [starting draft](BUILD-REVIEW-09.md) offers three different plans. A rare Independent takes one of the six slots. All [72 models](visual/README.md#shared-character-roster) are available immediately. Your choice stays with this Journey.

Walk with the arrow keys, WASD, the direction pad or taps on open ground. Tap a site to approach it. Movement stops quietly at obstacles. Space, E or Enter interacts nearby. A fresh Space dismisses a message. M opens the map or Journal. On the eight-region map, the minimap follows you. Open Map for the whole world and the current region’s locations. Esc opens the Journey Menu. On a touch screen, tap the small map to read the Journal even beside a door. Choose Downtime there. The landscape view needs at least 960 × 540 physical pixels after safe insets.

An Enemy count above a creature marks an optional group. Approach it to see every member’s portrait, name and tier. Choose Fight or Back. A group occupies one site and pays one victory reward. Leaving a fight after defeating only part of a group earns nothing.

Choose a Combat Zone to deploy. If you have a [Detached] Independent, choose its position separately. At deployment and when Summoning, every Activated Boon that can start active is checked by default. Tap a row to toggle ✓ or –. **Clear All** and **Select All** affect the units entering combat.

During your turn, **Move** lists destinations. Open **More** when available to change Activated Boons, Summon, withdraw or give Equipment. Select the Boons to enable or disable together, then confirm the cost once.

Choose a Skill and select a legal target. Tap a sprite, the Target strip for the full list or a Zone banner to narrow the list. Select keeps your choices. Back cancels them. Use commits the Skill. Left and right cycle Skills. Up and down cycle legal enemy selections. Move and End Turn are in the side panel. Check the Battle Log for rolls, Damage Value and ongoing effects. The Journey Menu includes the Bestiary. Each encountered form gets one headshot and name across local Journeys. There are no entry details, counts or unlocks.

Environmental Zones can give only Banes, only Boons or a mix of both. A Cinder Vent always deals Fire Damage at turn start. Check its second Bane before deciding whether to move, clear an effect or push an Enemy into it. During one dungeon visit, a familiar name always means the same effects, even if the columns change. Tap **EZ** beneath a Combat Zone banner to see which columns share an Environmental Zone, its Banes and Boons, and when they apply. Inspection costs no AP. Moving out leaves the effect behind. If the source is **[Interactable]**, select a Skill whose effects are all Remove variants, then tap **EZ** and choose the source as your target. You can remove one effect without losing the others. Town Markets sometimes carry **Unweave**, a four-charge tool for this purpose that also works on combatants.

**Confirm Each Result** is on by default. Continue, Space or Enter advances the result without spending AP. The game saves your place if you leave during an enemy turn. Turn it off in **Settings** to play through results automatically. Reactions, Critical choices and other decisions still wait for you. This preference applies to all Journeys on this device.

Choose a Reaction Skill to see any choices about timing, targets, Damage or payment. Choose **Pass** to decline. The Reaction panel shows current damage, the defeat threshold, AP, the incoming effect and the cost of each available response. Tap the Skill name for details. A Defend that can only affect an incoming roll disappears after resolution. A Reaction with another applicable effect can remain available.

Use **Turn Results** to review an enemy sequence. Open **Battle Log** to see the actions and changes to Banes and Boons. Select **Rolls** for the numbers behind an action and its Defend. Opponents face each other even when they change sides or share a Combat Zone.

To leave a fight, open **Menu → Flee** and confirm the destination. Escape opens the menu on a keyboard. Fleeing always succeeds and costs no AP. Resolve any pending Critical choice first. Once you are Defeated or combat is over, you can no longer flee.

Fleeing returns you to the nearest town, measured from your overworld position or dungeon entrance. It ends the dungeon visit, resets your victory streak and forfeits all unbanked Wealth and unsecured equipment. You keep your wounds, purchases and Improvement marks. Spent consumables stay spent. You gain no rewards or Consequence Flaw, and an overworld Enemy remains available to fight again. Rest separately in town to recover.

Choose targets and selections before rolling. If there’s nothing to Remove, you can still use the Skill. Its other effects resolve as usual. With [Delay] or [Delayed N], decide before rolling whether to choose targets and removals now or when the Skill comes due. Choosing later cannot undo a penalty or Disadvantage on that roll.

For [Multitarget], [Explosive] and [N Targets] Skills, choose the targets or Combat Zone first. If there are eligible conditions, **Use** opens the removal list. Each entry shows its recipient. Select a condition to remove or tap it again to deselect it. With one Remove Boon per target, choosing a different Boon on the same target replaces your first selection. Choices on other targets stay in place. **Skip Remove** uses the Skill without selecting any optional conditions. Closing the list spends no AP and makes no roll.

With Multiremoval, choose any number of eligible conditions on the listed targets, or skip removal. Named Remove effects apply automatically. A delayed Skill with deferred targeting offers the conditions present when you choose targets. An [Automatic] Reaction immediately selects **every eligible target and every eligible match**. Even with [Delayed N], its choices are fixed when it triggers.

During dungeon Downtime, use **Choose Targets** when a Recovery Skill can heal different groups. Check the wounded recipients and confirm with **Roll Once**. Closing the picker preserves your action and charges.

## Rewards and Upgrades

Every victory pays Wealth. If a bonus appears, compare the offered names to see their Tags and totals. You can take one or decline. For a permanent Skill, select your character or an Independent first. Each has its own choices. The Enemy tier determines the BP of a Skill Reward. A new Independent arrives with a Skill and its own Flaws. Check its range and who pays for each use. A Reaction with [1 Free] can respond once per round without spending AP. Additional uses can cost you AP.

An Independent with [Autonomous 1] or [Autonomous 2] gets that many AP at the start of your turn. Unspent AP expire at the next grant. You still choose its actions. [Self-Directed] means it can only spend its own AP. For example, Wisp can spend 1 AP on Crack the Shell to weaken an enemy before you use Sun Mark, leaving your AP available.

Open Party and select an Independent to check its Skills and Flaws. Some weaknesses grow when a Skill succeeds or fails. Others apply only above or below a Wounded threshold. A partner’s own Flaws pay for its defining Skill and stay with that partner.

Check placement before combat. [Detached] lets you deploy a partner in a different Combat Zone. [Stationary] keeps it there. For example, a Wisp with Pin to the Bank can follow a Radiant shot only if its target is within two Zones of Wisp. An Effigy can take a hit with [Interpose] and recover at scene end with [Reset]. A Firebird with [Revive] can also recover when you withdraw and redeploy it.

A Tag Reward funds every Tag shown in that choice. Check the preview for a change to future Training fees. During Improvement or Fusion, the Skill pays for the chosen Tags out of its updated BP. You get three distinct Tag options whenever three are legal. With fewer available, you see all of them. Check the resulting Total, Magnitude or Defeat Threshold before committing. **No Addition** keeps the BP gain. You can also remove a legal Tag. An arrow between two Tags means you must confirm the exchange to get that option. When an Attack gains a second Damage type, choose which one to use each time you attack.

In Journeys started in 0.8.15 or later, a **+** between Tags joins them into one choice. For example, [Attack] + [Fire] adds both Tags. A Reward includes the full 15 BP for that pair. An Upgrade can add one Tag, remove one or do both. If the result would be missing a mandatory Tag, the game can offer one [additional change](BUILD-REVIEW-26.md). Read the preview before confirming. Removing [Attack] may also remove its Damage Tag if another effect remains.

Journeys started since 0.8.14 use the [expanded Tag pool](BUILD-REVIEW-25.md) for your Skills and those owned by Independents. [2 Targets] lets you pick up to two targets across Zones. [Multitarget 1] lets you choose recipients in one Zone. [Explosive 1] affects every eligible occupant of one Zone, including allies.

[Unlucky] gives Disadvantage and reduces Tag cost by 15 BP. A funded Reward also adds 15 BP to the Skill. During Improvement or Fusion, choosing [Unlucky] raises the Skill Total by 15 compared with taking the same BP gain alone. A Skill with [Lucky] cannot take [Unlucky].

Try Equipment to change tactics without spending a permanent Skill Reward. Ordinary Equipment can transfer between your character and regular Independents. Attached Skills travel and sell together. Check remaining Uses before you sell a consumable.

**Purchasing an Independent.** Open **Fixed Skills & Flaws** before buying an Independent. It joins the party with a fixed kit. It cannot take new Skills, receive equipment, inherit Shared Skills or improve. You can sell it from the Market as one purchase. Starting and earned Independents keep their normal progression.

**Equipment Fusion.** In town, open **Fusion → Equipment** when one owner has two eligible items. Choose which one to keep. Average the two main Skills’ BP, round up and add 25. The result must increase the kept item’s BP. Its attachments stay with it. The other item and all its attachments are lost. Review the fee, losses and remaining Wealth before confirming.

Only secured, durable Equipment qualifies. Rechargeable items are eligible. Items with [N Uses], purchased Independents and their personal Skills cannot fuse. The kept item receives one optional Tag Upgrade. [Transferable], [No Improvement] and the effects required by attached pieces stay in place. The fee starts at five times the kept Skill’s Training rate. It rises if selling the fused item would otherwise earn more than selling both items separately after fees.

**Victory Wealth.** Check the amount before choosing **Fight**. Each original Enemy contributes once based on its tier. The second consecutive victory pays 1.5 times the base amount. Subsequent wins pay double until the streak resets. Summons add no Wealth. The final guardian sets the value of the dungeon objective and cash chests when you enter. See the [payout table](BUILD-REVIEW-47.md#wealth).

**Complete the dungeon objective to keep its loot.** Combat Wealth, chest coins and equipment you find stay at risk until you finish the objective. Defeating the guardian alone leaves the loot at risk. You can use or transfer equipment right away. The Journal lists outstanding treasure, and the exit shows exactly what you will lose. If you finish the objective, you secure the dungeon loot immediately. Return safely for Training and Improvement.

- **Leave early through an exit.** You lose the dungeon loot and keep Wealth earned on the overworld.
- **Flee or take a Consequence.** You also lose any unbanked overworld Wealth. A Consequence adds or worsens a personal Flaw. Rest in town before leaving again.
- **Shop in a dungeon.** Traders accept only secured Wealth. Purchases, existing equipment, permanent Skill and Tag Rewards, and Improvement marks stay with you. Spent Uses stay spent.

**[Repeated Banes](BUILD-REVIEW-53.md).** A personal Flaw can come from combat or a failed Rest. If you accept the same Bane against the same target again, the original Flaw keeps its name and Tags and gains 1 Magnitude. The offer shows the change before you decide. Each repeat adds 5 FP and raises the removal cost by 50 Wealth. After full removal, that Bane can return with different Tags.

Every **town Market** restocks once when you complete a dungeon. New stock accounts for your [existing purchases](BUILD-REVIEW-46.md). As your permanent Skills grow, Markets can offer Equipment up to 300 BP alongside lower-priced items. Dungeon merchants and treasure can also reach 300 BP. Fusion can go higher. Prices are unchanged. An existing Journey keeps its current stock until the next dungeon completion. Each town has its own stock. A victory in combat, a Rest, a Fusion or an early exit leaves the same offers and sold items in place. A dungeon merchant keeps the same stock and sales for that floor during the visit. Re-entering generates a fresh dungeon. A blocked sale or transfer names the dependency. Fusion warns you before sacrificing the last Attack in your party.

## Saves and Offline Play

**Playtest 0.8.36 saves the [current Journey state](BUILD-REVIEW-44.md) directly.** There is no lifetime limit on steps or decisions. Choose **Continue** to resume. In the Journey Menu, wait for **Saved Locally** before closing the browser.

This release keeps `journey-v20`. You can continue or import a Journey from 0.8.35. Earlier direct saves, including those from 0.8.34, remain in browser storage but cannot be resumed or imported in this release.

Use **Manage Saves** on the title screen to export, import or delete a Journey. Import creates a separate save. Keep a backup outside the browser. Clearing site data removes local saves and their recovery copies. The game normally keeps the previous save for recovery. If it restores that copy you may need to repeat your last action. If local saving fails, use **Menu → Export Journey** before leaving.

On supported browsers, open **Settings → Install Game** and accept the browser's prompt. On iPhone or iPad, open the game in Safari and choose **Share → Add to Home Screen**. Enable **Open as Web App** if offered, then tap **Add**. Installation is optional.

The first visit downloads the complete game for offline use, including music. Allow about 75 MB of free storage. Keep the page open until installation finishes. In Settings, adjust Music and Sound Effects independently from 0% to 100%. Each starts at the original mix level. Use the On/Off buttons to mute either channel without losing its setting. These preferences apply to every Journey on the device.

Updates download automatically in the browser and installed app. A complete update takes effect at the title screen or when you reopen the game. Finish your current action and return to the title when convenient. If multiple game windows are open, close the others first. A failed download leaves the previous offline copy intact. For the transition from 0.8.8, close all game tabs and windows once the update has downloaded, then reopen the game.

## Journey

The seed assigns each town a distinct Market keeper, Fusion artisan and herbalist. Read `j.residents[j.world.town]` for their model keys. Dungeon merchants receive a `model` on their site for that expedition. These assignments exclude the player, survive reloads and have no effect on stock, prices or rolls.

New Journeys use a [384 × 256 world](BUILD-REVIEW-29b.md) with eight connected regions. Each starts with two towns, a Belfry, a Kiln, four landmarks and twelve visible Enemy sites. Every dungeon completion replaces defeated overworld Enemies once. Every second completion opens one more dungeon somewhere in the world, up to 32 entrances. See the [regeneration rules](GENERATION.md#journey-generation-and-regeneration) for what persists.

- Towns offer free Rest, markets, Fusion, transfers and personal Flaw treatment. In new Journeys, personal Flaws depend on what happened in the fight or during Rest. The Tags and Magnitude determine the FP price. Spend 50 Wealth to lower Magnitude by one, down to 5. Remove a Flaw for ten times its current FP in Wealth or use a rare relief Reward. Independent funding Flaws stay with their owner.
- Leave town through `{type: "explore", native: true}`. Use `stride` outdoors and `walk` in dungeons. The older coarse paths remain available to headless tests only. Landmark visits and story reads leave no entry in saves or collections. Use `interact` nearby to read its story, enter a town or dungeon, or choose a battle. Walk between regions without a loading screen. Movement has no environmental checks or hidden battles.
- Fresh characters start against single Basic Foes. Mandatory guardians, specialists and Bosses always fight solo. As your Skills grow, stronger opponents can appear in new dungeons and at cleared overworld sites. Enemies already on the map keep their Builds. Defeat the opposition, flee or resolve Death or Consequence. A streak against single Basic Foes pays 10, 15 and then 20 Wealth per victory. A safe return banks overworld earnings. Complete the objective to secure dungeon earnings. A replacement rolls its own local [Environmental Zone](ENVIRONMENTAL-ZONES.md).

## Flooded Belfry and Sunken Kiln

The Belfry and Sunken Kiln generate fresh layouts on entry. One environmental theme spans the visit. The Sluice Wheel clears water-dependent effects on that floor. A dungeon can have no affected fights. Each floor has a flooded treasure chamber. Use the Sluice Wheel to restore the only crossing. The seed and visit determine the variant and goal. Every dungeon has a visible guardian at its final objective. Some longer visits also have a guardian at one or two stairways. Check the Journal for what blocks the current floor. Defeat each guardian on the route. In new Journeys, find the Brass Key for locked stairs and the Relic. Drain the last floor to ring the Bell. The Seal opens after its guardian falls. Some Kilns have an extra dry corridor to avoid doubling back. Earlier Journeys keep their original routes and key requirements. While you stand still, a passing Enemy will leave a nearby object selected. Tap the Enemy directly to engage it. You can avoid other encounters and return early. Return through an exit. Clearing the dungeon and returning safely grants Training followed by Improvement. Three Downtime Scenes are shared across floors. Each character and Independent Skill can Rest or use a legal Recovery Skill in each scene.

## Local Checks

Use Node.js 24 and run these commands from the repository root.

```sh
npm ci
npm run check
npm test
node scripts/journeys.mjs 12 4
node scripts/journeys.mjs 12 12 belfry
npm run build
npx playwright install chromium
npm run test:browser
npm run test:playable
npm run check:routes
```

The two Journey simulations use actual travel commands and compare replayed state. The second alternates between both dungeons. Standalone engine tests can still exercise group combat. The packaged checks use temporary Chromium profiles on ports 4173, 4179, 4199 and 4213. They exercise the entry point, reference files, landscape geometry, travel, offline play, saves, encounters and progression. The route sweep checks native footprints across 256 seeds.

GitHub Actions verifies the release on main and deploys only `dist/` to Pages. See the [rebuild plan](PLAYABLE-REBUILD.md) and [rules coverage](RULES.md).

## Rules Credit

The [MUTTS rules](https://github.com/Chad-Bearsmith/MUTTS-Companion) by Chad Bearsmith are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). This game adapts a subset of those rules for single-player combat. See [sources](../SOURCES.md).
