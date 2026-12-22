# Skill & Build Design Guide

**MUTTS Crawl · Revision 6 · Starting characters, Enemies and Independent Skills**

## Scope and authority

Use this guide for all new Build designs, generators and reviews. It supersedes the earlier Crawl design filters and fixed allocations. Keep the [designer-approved budgets](../src/rules/creation.ts), the [MUTTS rules baseline](../SOURCES.md), and the separate funding of each Independent. Exclude Expertise and Stunting. The rulings on legal combinations, costs, targeting and rolls still apply.

- A starting player spends six purchases of 100 BP, plus 100 BP split across Health and Stamina. No personal Flaws. Budget an Independent separately as described below. Enemies spend the full Flaw budget for their package. Judge each as a complete Build, including the AP payer.
- Make an effective plan available from every deployment distance. It may require movement. There is no compulsory second Attack, fixed Defend slot, mandatory [Any] Tag or minimum unmodified Total. Evaluate realized performance, dependencies and counterplay. Check that the acting policy can actually reach the required Zone.
- The [shared Damage check](../src/rules/buildPolicy.ts) tests a repeatable Action with two AP in four owner and target wound combinations at a reachable distance. The [full review](#hard-checks-before-a-build-can-be-offered) also needs opening, recovery, distance and failure tests. Passing the code check alone cannot establish quality.
- Historical audits, examples, proposed frequencies and thresholds below are evidence for design decisions. They do not grant approval for a recipe or establish a quota. Keep existing seeded Journeys reproducible while new recipes are under review. The old Bellwater format has its own serialized fields and cannot represent every legal Build.


A beekeeper seals a little wax into the comb after a thorn lands and the hive answers. With four Wax and a wound, the keeper could use all four to heal. Saving one would keep the hive quiet, preserve its protection and pay for a guard. Taking the hit might be the better choice.

That is the pitch for **The Last Hive**. It needs one directly damaging Action. The other five purchases determine what that Action makes possible and what it costs to give up the last Wax.

> **Start with something the character does unusually well.** Find every roll that makes it possible, including the roll that prepares it and the one that gets them out alive. Put the BP where the plan is most likely to fail.

## Design priorities

- **A second Attack has to earn its place.** Combine alternative Damage types when only the type changes. Require a mechanical difference, a reason to choose differently and a story that explains both.
- **Passives support the whole Build.** Price narrow and broad Boons against setup, protection, movement, recovery, Universal Skills and the actual event that connects them. Check the state after a resource runs out.
- [Hinder] and [Misfortune] are eligible for both Attack Tag rewards and upgrades at 40 BP each. Offer [Unlucky] as an optional Tag Reward or Upgrade on eligible Skills, including Fusion. In starting and Enemy Builds, use it only for thematic designs with a reliable alternative. Keep [Control] and [Versatile] out of playable Crawl.
- **Resolve each effect.** [Remove X] automatically selects the named condition when eligible. Other Remove Tags allow zero picks even when a match exists. With a mixed purchase, skipping the optional part keeps the named removal and all other effects. Explicit prerequisites remain binding.
- **Reactions spend real opportunities.** Compare a paid Oppose with acting again or keeping an AP. Verify whose event opens the window and whether the Enemy policy actually responds.

## Check what each Tag changes

**Designer clarification for Review 14.** An ordinary [Reactive] [Self Only] Reaction already requires its user to be targeted. The user cannot be the initiator and the only legal recipient is the user. Leave [If Targeted] off that purchase. Show an event that would stop working when a Restriction is added before counting its BP credit. Follow the actual [trigger and recipient rules](../src/rules/events.ts) for [Dynamic] or [Target Self].

- On a [Reactive] [Source Only] counterattack, [If Targeted] can be essential. An enemy attacking somebody else must not trigger a personal riposte.
- On a [Self-Active] response to the user's own Attack, [If Not Targeted] can prevent a self-trigger. Include an example with the initiator among multiple recipients.
- Check the full list of Range Tags after growth. [Any] already covers the numerical distances. Check a direct Attack before offering [Unopposable]. [Oppose] cannot answer an Attack in the first place. [Undefendable] has a different, costly effect.

### High-BP review

Price the whole turn. Record purchased BP, Tag cost, printed Skill Total, active Boons, first-use cost and the next legal use. Show what happens against an opponent who moves first and against one that can keep answering. Repeat the check for each Independent Skill with the right AP payer.

1. **Follow the second Attack.** A guard that costs 0 AP can still be unavailable due to Cooldown, wounds, range, a spent resource or a missed trigger. Price [Innate] in place of [1 Free] and check whether the resulting roll can oppose enough Degrees. The exchange costs another 25 BP before other changes. Removing a credited restriction also reduces the Total.
2. **Give protection a second job when it fits.** A moving guard can leave the attacker's reach. [Hidden] reduces incoming effects from other users. A typed [Reduce X] covers a narrower threat. Price the effect on every Boon sharing the Passive. [Boost Defend] and [Fortune Defend] can strengthen the same guard in different ways.
3. **Test the attacker's answer.** Try narrowing reach, freeing BP from an incidental effect, paying for [Undefendable] on a particular strike, or supporting a signature when its trigger occurs. Show the cost of losing the old effect. Check a target with no Defend as well as one with a strong repeatable guard.
4. **Check the opening AP grant.** A large Stamina Support and a large Attack Support can concentrate the entire plan in the first turn. Test whether a real wound condition creates a second phase. Keep ordinary AP, Initiative and all legal player decisions intact.
5. **Offer choices during growth.** Compare keeping the BP, removing a Tag and adding or exchanging a Tag. Expose the full cost and any remaining restriction. Preserve three distinct legal choices when available. Never assume the player will automatically rebuild a starting purchase.

**[Innate] is available at every BP where the Skill can legally afford it.** Favor it progressively, including on Independent Skills. The [approved Review 14 implementation](BUILD-REVIEW-14.md#approved-follow-up) favors a repeatable route on 10% of eligible draws at 100 BP, 35% at 125 BP and 60% at 150 BP. These are design weights. Never impose a minimum BP, reserve it for a particular tier or require it on every Build. Use an explicit exchange for [N Free]. A remaining Cooldown or resource cost still matters.

Keep a clear reason for the alternative. A limited guard may have a stronger roll or deliver a second effect. Repeated uses can be worth the cost on a supported moving guard. Check both against real opening sequences. Preserve the ordinary option to keep BP or remove a Tag before committing to a different plan.

## Reading order

Page numbers refer to the original Revision 5 study. Its measurements describe the generator pinned in Evidence and limits.

**2–4** examine the current draft and prices. **5–9** cover decisions, AP, effects and support. **10–14** draw lessons from games, fiction and the 19 supplied designs. **15–19** build and test a complete concept. **20–25** cover Enemy behavior, variety, validation and progression. **26–29** cover Flaws, Independents, Reaction windows and the Restriction library.

**Page 30 asks which Skills deserve a starting slot.** Build Review 04 applies that test to the Walking Lighthouse and replaces its starting sheet in Review 03. The other eleven Builds are unchanged. These remain proposals for review.

---

# What the current draft repeats

The original audit sampled 2,048 sets of three starting choices. Each set used one shared seed. It also constructed 2,048 solo encounters for each Basic Enemy rank. It compared Skill names, concrete Tags, effective roll previews and recurring combinations separately.

| Observation | Count | Meaning |
|---|---:|---|
| Two Attack purchases and a Defend | 6,144 / 6,144 PCs | Every draft starts from a similar allocation. |
| Same Reed Guard and Spring Tide names | 2,048 / 2,048 pairs | Builds 2 and 3 always repeat those names. |
| At least three shared Skill names | 1,998 / 2,048 pairs | Almost the entire screen repeats at a glance. |
| An identical ordered Tag list in the pair | 1,186 / 2,048 pairs | Even the concrete labels overlap on 57.9% of screens. |
| Ordinary Total 50 on the first Attack | 2,720 / 4,096 Builds 2–3 | 66.4% have no initial roll help on their all-range action. |
| Both choices have that ordinary 50 | 908 / 2,048 pairs | The weak first impression often comes in pairs. |
| Ordinary Total ≤30 on the second Attack | 514 / 4,096 Builds 2–3 | Even at distance 1 with a wound supplied if required, 12.5% have ≤20% raw odds of 10 DoS there. |

## Why it happens

Build 1 uses the Bellwater generator. Its first Attack covers 0–1 or 0–2. The second reaches farther, typically carrying a Bane. Builds 2 and 3 share a recipe. Each starts with an unrestricted [Any] attack, a guard, and a short-range Damage and Bane attack. Recover is guaranteed. Movement, a Passive, a resource and a rare Independent account for much of the remaining variation.

In **919** of those 4,096 Builds the all-range roll started at ordinary 50 *and* the other Attack required the user to be wounded. That can be a good story. The generator owes the player something worth doing before injury. These figures describe the owner's purchases. Independent Skills can provide additional actions.

## How the pattern carries over to Enemies

Every sampled Basic Foe had the same four functions in play. Attack from anywhere, Defend, use a close Attack with a Bane, receive a Passive. Elite and Boss purchases extend that foundation. Basic Foe Flaws narrow to Blind, Hinder on the main Attack or Misfortune on it, with Damage increasing the weakness. More names alone leave the same encounter.

---

# A real draft, read as a player

**Seed 7** illustrates the problem even when the dice produce real differences. These are the six purchased Skill names in each option. Health and Stamina are separate.

| Build 1 | Build 2 | Build 3 |
|---|---|---|
| Reverie Cry | Cinder Burst | Vitriol Spray |
| Hollow Stagger | Reed Guard | Reed Guard |
| Twilight Bulwark | Mirage Echo | Thorn Lance |
| Defend | Halo | Halo |
| Candle Rebuttal | Spring Tide | Spring Tide |
| Candle Vanishing | Cloud Step | Cloud Step |

**Build 1** has an intelligible starting idea. It can Hinder Attack, Boost Defend, Defend and Oppose a Defend. The last purchase needs scrutiny. Compare the amount a paid Oppose could recover with another Attack and with keeping the AP to Defend. A guard being available is insufficient reason to answer it.

**Build 2** has an ordinary Fire shot at 50, a Lucky guard at 65 and a Psychic attack at 50 with Hinder Action, range 0–1 and If Wounded. Hidden helps it avoid injury. Its most distinctive attack needs injury. Recovery can also close that window. That tension becomes interesting if the player gets a meaningful choice on either side of zero Damage.

**Build 3** also starts with an ordinary shot at 50 and Hidden. Its guard is Innate at 30. Its close attack includes Delayed 2 Blind, Delay and Cooldown 2. The timed Bane and the option to delay a whole Skill are separate. An enemy dying before Blind matters makes a complicated purchase feel like an ordinary stab.

## How I would evaluate the screen

A Lucky guard that costs AP and an Innate guard that can respond without AP are materially different. The shared name hides this. Conversely, Cinder Burst and Vitriol Spray read differently but usually present the same opening question. Both observations matter.

> Hide the names. Ask what each player hopes the enemy does next. Then hide the Tags. Ask what story the six names tell. A strong draft survives both readings.

**Repair order.** Change the competing decisions first. Let protection, recovery and movement earn places by helping a plan. Then name the actual differences. Defend can stay Defend when it is an ordinary guard. Save a distinctive title for a guard whose timing or consequence deserves one.

---

# What 100 BP actually buys

An unrestricted [Action] [Attack] [Fire] [Any] spends 10 + 5 + 10 + 25 BP. That leaves a Skill Total of **50**. On a normal D100, 50 succeeds, but 50 − 50 yields zero. Only 49 results deal positive unopposed Damage before Critical choices. Forty reach 10 Degrees of Success.

| Same Fire action, different context | Roll | Success | ≥10 DoS | Mean output¹ | ≥10 vs guard² |
|---|---:|---:|---:|---:|---:|
| Alone | 50 | 50% | 40% | 12.25 | 26.20% |
| [Cooldown 1] | 60 | 60% | 50% | 17.70 | 35.25% |
| [Cooldown 2] | 70 | 70% | 60% | 24.15 | 45.15% |
| Passive [Boost Attack] | 66 | 66% | 56% | 21.45 | 41.15% |
| Passive [Boost Fire] | 67 | 67% | 57% | 22.11 | 42.15% |
| Passive [Fortune Fire] | 50 A | 74% | 63% | 19.80 | 42.12% |
| Passive [Boost Attack] [Fortune Fire] | 65 A | 83% | 75% | 31.60 | 58.00% |
| [Boost Fire] [Fortune Fire] | 66 A | 84% | 77% | 32.43 | 59.65% |
| Attack/Fire pair + [Cooldown 1] | 75 A | 90% | 83% | 40.41 | 68.70% |

**A** means Advantage. **¹** Mean of max(0, DoS) over *all* rolls, including misses. **²** One ordinary Total 55 Defend, as on a common [1 Free] guard. Enumerated 100 attack dice and all 10,000 opposed pairs. No optional Critical doubling, other modifiers, subsequent Reactions or cap on remaining Damage capacity. Each row covers one eligible attempt.

## Why the Passive matters

A separate 100 BP [Passive] costs 10 before Boons. [Boost Attack] costs 10, leaving 80 for Static Magnitude 16. [Boost Fire] costs 5, yielding 17. Taking [Boost Attack] and [Fortune Fire] together leaves 75 for Magnitude 15 on each. Two Fire Boons instead yield M16. Spend more on Attack coverage only when an important non-Fire roll benefits.

Fortune grants Advantage while active and loses Magnitude when it provides it. Compare the die with its reversed digits and keep the lower result. The two numbers come from one die. A 91 becomes 19. A 55 stays 55. A 100 stays 100. Multiple sources of Advantage do not multiply. Advantage and Disadvantage cancel. Matching Boost modifiers use the highest applicable value.

---

# When does a second Attack belong?

Begin with the fewest purchases that achieve the concept. Count Attack Tags, Actions with direct Damage, Reaction attacks and ways of applying Banes separately. Eric Wood has pressure without a directly damaging Action. A counter can add another Attack without adding another button on your turn.

## Three questions for every additional Attack

| Test | Evidence worth keeping | Reason to merge or replace |
|---|---|---|
| Mechanical | A different trigger, cost, timing, target or consequence changes resolution. | Both do the same job at different colors or with different names. |
| Strategic | Give one ordinary state favoring each purchase. Include the AP, odds and response. | The second line is dominated, or its only advantage depends on an absent ally. |
| Thematic | Explain why this person uses both techniques and how each changes the scene. | The story would fit any spare spell or weapon. |

**All three must hold.** A bruiser swings on their turn and can riposte only after being hurt. The same Bludgeoning Boon supports both. A printer can strike now or commit a scarce print to arrive with Blind next turn. The choice reverses when the target is almost defeated. Test whether the stronger paid option crowds out the other.

## A different Damage type is one choice

The first Damage Tag costs 10 BP. Each additional one costs 5. Declare one type per use. Compute the Boost, Fortune, trigger and target interactions again for that declaration. Do not give the Cold roll a Fire bonus just because both appear on the sheet.

In **The Two Lanterns**, one Action declares Fire to open a recovery response or Cold to open concealment. A single pair of Attack Boons supports both. The initial shot can succeed while the follow-up fails. Both rolls deserve attention.

**Prefer a specialty when it covers the plan.** One element can connect a strike, a response and a vulnerability for less BP. A Bane named Recurring Piercing does not by itself give a Skill the Piercing Damage Tag. Check the actual declaration. At the other extreme, a control-only Attack can be the best reason to buy Boost Attack.

> Remove the extra purchase and give its BP slot to the weakest link. Keep both Attacks only if the original has a better decision to offer.

---

# Spend AP on a plan

## Compare the next two actions

Two ordinary Total 50 Fire attacks deliver **24.50** expected positive DoS before opposition. A single [Exhausting 2] version at Total 75 costs both AP and delivers **27.75**. Its chance of reaching 10 is 65%. The two cheaper attempts reach 10 on at least one roll 64% of the time, assuming independent rolls, no carryover effects and no Critical choices. The comparison changes if a guard can stop one hit, a counter can punish both attempts, or extra Damage would be wasted.

Now add a Passive. Two Total 65 attacks with Advantage deliver **63.20** expected positive DoS. Giving up one for a setup that improves only the next shot is expensive. A [Cooldown 1] version at 75 A improves a single attempt, but locks out a second use that round. Name the action that fills the gap.

## Price the entire setup

A 100 BP [Action] [Bolster] [Boost Attack] [Self] has Total 75. Its expected new Magnitude from zero is just **5.85** before Critical choices. An ordinary roll of 35 gives 40 DoS, hence Magnitude 8. One later Fire shot at 58 returns 16.53 expected positive DoS. Compared with 12.25, that is 4.28 gained per future shot. Even this favorable setup needs **three** further shots to recover the sacrificed attack on that metric.

Better candidates include an opening use during Deployment, a boost that assists several relevant Skills, or a setup that also advances the fight. Verify their separate prices and timing. A second contributor can matter more than extra points on the same effect.

## Ask the right probability question

- **Finishing** requires Damage equal to the remaining gap to Defeat. **Blinding** may only need one point to change a close roll. **Paying 5 Magnitude** requires at least 21 final DoS on a fresh source. **Moving two Zones** needs 26 final DoS. Use the correct threshold for the purpose.
- **Opposition matters.** The 65 A Fire shot drops from 75% for 10 DoS to 37.35% against a Lucky 65 guard. A guard that has run out of free uses is a different problem. Count the defender's AP too.
- **A weak roll can earn a place.** A free probe, a long-range emergency option and a primary paid attack have different jobs. Test whether the probe costs a scarce resource or opens an enemy Reaction before calling it free.

---

# Should I Oppose their Defend?

A guard can only give back as much of the original hit as it prevented. Opposing that guard can return even less. The guard may have stopped far more than the strike could deliver. Then the first several points of Oppose change nothing.

## Look at the actual numbers

Suppose a single positive Damage result is awaiting one guard. No other adjustments, optional Critical choices or damage caps apply. The first two columns are known DoS. The last column averages an ordinary Oppose at Skill Total 85 over all 100 dice.

| Hit | Guard | Damage if you pass | Maximum restored | Mean restored |
|---:|---:|---:|---:|---:|
| 40 | 10 | 30 | 10 | 7.95 |
| 40 | 40 | 0 | 40 | 25.80 |
| 10 | 40 | 0 | 10 | 4.95 |

For each roll, subtract positive Oppose DoS from the guard down to zero. Subtract the remaining guard from the hit down to zero. Compare that with the pass result. In the last row an Oppose of 30 still restores nothing.

A fresh Total 65 Attack with Advantage averages **31.60** unopposed or **21.61** into an ordinary 55 guard. Saving an AP for an ordinary Total 80 Defend against an incoming 40 prevents **23.80** on average. These choices buy different things. Compare the actual available alternatives at that moment.

## When the answer can change

- **Free response.** Check remaining free uses, triggers, costs and whether saving the use for a larger guard is better.
- **High effective Total.** Enumerate the actual roll against this guard. A high Total alone cannot enlarge the original hit.
- **A decisive threshold.** Restoring two points may end combat, establish the Bane needed for a follow-up or preserve the last available charge. Measure that specific outcome.
- **Scarce time.** If there is no next attack, the value of the next AP changes. If the opponent never Defends, the entire purchase may do nothing.

**Default for generation.** Leave out paid guard opposition unless a common state demonstrates its value. Never require an opponent to provide the only way a starting Build works.

---

# Reading the MUTTS rules together

**Creation.** Keep six 100 BP purchases plus a separate 100 Universal BP split, 20–80 in each of Health and Stamina. No starting personal Flaws. Use the approved Crawl budgets where the published packages contain placeholders. Never redirect dedicated Expertise points. Keep Stunting and Expertise outside generation.

**Survival and time.** Effective Health × 3 sets the Defeat Threshold. A positive Damage Value counts as wounded. Stamina affects Initiative, turn AP and the AP retained at turn end, capped there at the rounded-up effective Stamina divided by ten. A normal failed Stamina roll grants 2 AP. Success grants 2 plus rounded-up Final DoS/25, or 3 plus that amount on Critical Success. Test a two-AP turn, an AP-starved response and a rich turn. Taking more Health can make a reactive strategy harder to fund.

**Damage and range.** Range Tags are exact distances. [0] includes the same Zone, [Self] targets the user, and [1] [3] skips distance 2. Count how many actions it takes to get there. A normal adjacent move costs 1 AP and needs no roll. Multiple Damage Tags allow a choice of type. They do not automatically multiply Damage. The first costs 10, later ones 5 each. Type becomes strategically distinctive through explicit interactions.

**Triggers and timing.** Check the event, its initiator, recipients, actor, target, range, availability and AP. A Reaction normally targets the initiator or a recipient. One declaration with many effects creates one event. A Reaction can fire once per event and cannot trigger itself. Resolve nested declarations last in, first out. A response to the resolved event cannot retroactively defend it.

| Intention | Correct question |
|---|---|
| Defend | Is the incoming effect Damage, a Bane or an Attack, and is this the before window? |
| Oppose | Is this another kind of event, such as their Defend? Can I reach its user? |
| Support | Can I help the correct effect before it resolves, and does my AP buy more than acting? |
| Counterattack | Can I legally target the attacker? The counter alone does not subtract incoming DoS. |
| Delay | Am I scheduling the entire Skill or only a condition? Does a legal target still exist when due? |

**Costs and Criticals.** Establish affordability before rolling. Pay after Critical decisions even on a miss unless a rule changes the cost. Doubles and 100 are Critical. Separate doubling Degrees, waiving AP and gaining next-roll Advantage in tests. A paid cost, a lost AP or Disadvantage on the next roll can break a planned sequence.

---

# Banes and Boons as relationships

Rolled conditions usually receive **ceil(Final DoS / 5)** after applicable effects. Zero applies no new Magnitude. A Passive uses **floor(remaining BP / 5)** with a minimum Static Magnitude of one. Check which actor actually holds the condition.

| Interaction | A good reason to buy it | A common mistake |
|---|---|---|
| Boost / Hinder | Change the roll on closely related Actions, Reactions or Universal Skills. | Adding overlapping modifiers at full strength. Check the highest applicable modifier and penalty separately. |
| Fortune / Misfortune | Change the die on a decisive family of rolls. | Doubling up with Lucky, ignoring cancellation or assuming permanent uses. |
| Amplify / Reduce | Change the final value of a specific matching effect. | Treating Amplify Fire as accuracy on every Attack, or relying on an effect to improve its own simultaneous application. |
| Blind / Hidden | Weaken outward rolls, or reduce incoming final effects from others. | Confusing Blind with a lost turn, or treating Hidden as untargetable. |
| Recurring / Regenerate | Create an immediate application and pressure at the start of affected turns. | Counting pulses after a likely kill, removal or scene end. |
| Immobile / Move | Protect a useful distance or force a move that costs AP to answer. | Rooting an Enemy whose preferred action works here already. Immobile is consumed by movement prevented. |
| Remove / Inactivate / Erase | Answer a specific live threat or reopen a window. | Treating an empty Remove as a ban on the whole Skill. Resolve the other effects. Check explicit conditions separately. |
| Compel X / Control / Disable | Use [Compel X] at 20 BP for a narrative command. All active Compels cost 1 AP together each affected turn, regardless of wording. | Treating them as interchangeable stuns. Check the exact source, legal bindings and duration. |
| Custom Z | Make a named quantity or state that two Skills understand. | Giving the name an unstated effect. [If Target X] checks a target. [Use N X] spends the user's Boon. |

**Reapplication.** For ordinary repeated non-static applications of the same condition, a higher Magnitude replaces the old one, otherwise a positive application increases it by one. Separate active copies normally contribute the highest plus one per extra copy. Check Cumulative and Stackable separately. Reducing a condition can affect every applicable copy. Review Static reset, removal, Activation and scene boundaries.

**Control test.** A chain that repeatedly denies the only legal response can be valid and still be a poor solo encounter. Require a realistic escape or change the proposed combination. Preserve the rules.

---

# What games teach about synergy

The useful thing to borrow is the relationship between decisions. Each translation below is a Crawl design exercise. The referenced games' systems stay in their own games.

**Final Fantasy XIV · Red Mage.** Dualcast changes what should follow a cast. The Balance Gauge gives spells a second purpose beyond their immediate result. A sequence has a rhythm a player can feel. In Crawl, a ringing shot might inflict a Bane now and give a reason to save AP for the guard that comes next. Never assume a successful roll automatically grants another action. [Job guide](https://na.finalfantasyxiv.com/jobguide/redmage/)

**Monster Hunter · Charge Blade.** Energy gathered in one mode supports offensive discharge and stronger defense. That choice is much richer than filling a meter to press its one button. Give a Chime Boon two real consumers. At seven Chimes the wounded player must choose between five for an echo and four for healing. At nine, order and AP still matter. [Capcom manual](https://game.capcom.com/manual/MH_Gen/en/page-112.html)

**Guild Wars 2 and Divinity · A shared language.** A blast in smoke gives different results from a blast in fire. Divinity's oil and water make the next spell situational. The transferable idea is that context changes what a familiar verb accomplishes. Use an explicit Amplify, condition, removal or combat Environmental Zone. Never assume water conducts Electric Damage by default. [Smoke](https://wiki.guildwars2.com/wiki/Smoke_field) · [Fire](https://wiki.guildwars2.com/wiki/Fire_field) · [Larian](https://larian.com/support/faqs/what-is-environment-interaction_35)

**Magic and Hades · Strong pairs with room to grow.** Narrow interactions make a Build legible. Broad interactions let the next reward belong. A custom Boon can tightly link two purchases. A more general Boost Attack beside them keeps future acquisitions useful. Duo Boons illustrate how a bridge can make two existing themes feel like a discovery. Never make winning depend on a future drop. [Living Synergy](https://magic.wizards.com/en/news/making-magic/living-synergy-2013-02-25) · [Supergiant](https://www.supergiantgames.com/blog/hades-the-blood-price-update-patch-notes/)

**Dungeons & Dragons · Concentration.** Maintaining one spell can rule out another. In Crawl, a reserved AP or the last few points of a Boon can create this tension without inventing a concentration limit. Ask what must be forgone to keep a defense available. [Rules glossary](https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary)

**Into the Breach and Slay the Spire · Legibility and testing.** One makes enemy intent actionable. The other offers a case study in metrics-driven iteration. Preserve Crawl's hidden Enemy sheets. Let repeated behavior, public results and position teach the response. Count the choices players actually make and inspect the reasons behind outliers in offline tests. [Subset](https://subsetgames.com/itb.html) · [GDC](https://www.gdcvault.com/play/1025731)

---

# How fiction makes a power memorable

## One image, several verbs

**Animation.** Violet in *The Incredibles* has abilities that express both retreat and protection. The emotional connection makes two effects feel related. A Bellwater umbrella can hide its owner, turn aside a blow and catch the wind for movement. A useful review question is whether someone could guess the missing third Skill from the other two. [Pixar](https://www.pixar.com/the-incredibles)

**Myth.** The Sirens episode of *The Odyssey* is memorable because the crew solve different parts of one danger. Wax, rope and an order given in advance do different work. In Crawl, a rare Independent might carry a pressure tool while the owner protects it. Check the AP payer, whose condition is spent, and who can act when separated. [Book XII](https://www.theoi.com/Text/HomerOdyssey12.html)

## Let a limitation change the scene

**Science fiction.** The shields in *Dune* make attack speed matter. That one constraint changes how a duel looks. For Crawl, an ordinary guard with one free use creates a similar timing problem. A light attack may draw it before the decisive hit. A defender can decline. The feint also risks a counterattack. [Film discussion](https://www.vanityfair.com/hollywood/2021/09/dune-clip-timothee-chalamet-josh-brolin)

**Manga and anime.** The vows surrounding Kurapika's abilities in *Hunter × Hunter* connect unusual strength to a personally consequential limit. A Crawl equivalent is a flawless mirror whose strongest attack disappears at the first wound. The player must care about prevention even at one Damage. A restriction checked only in the story earns zero BP. [Restraint × and × Vow](https://www.crunchyroll.com/watch/GY759N7M6/restraint-x-and-x-vow)

**Fantasy craft.** Sanderson's second and third laws emphasize limits and developing an existing idea. A bell can ring, echo, crack or fall silent. Those are four ways to develop one power. Choose the two that create the best tactical relationship. Extra nouns often make the character less specific. [Author's notes](https://faq.brandonsanderson.com/knowledge-base/what-are-sandersons-laws-of-magic/)

## Give the world a mundane use for magic

A ferryman counts passengers by tying knots in sunlight. A kiln inspector listens for a hairline crack. A courier's undelivered letter always finds its way back. These are starting images. What can each do twice, what goes wrong, and how does a foe interfere? If neither behavior nor choice changes, keep the image as flavor and count the result as the same mechanical design.

---

# What the 19 designs actually do

The five supplied Awakened and Entities sheets show how one idea can run through an entire character. Exclude all [Expertise] lines. Keep the relationships. Reprice each adaptation under Crawl rules and check it in a one-on-one fight.

Of 19 Builds, 18 have at least one Passive. The sheets contain 35 Actions, 33 Reactions and 26 Passives. Of 17 Defend Skills, 11 also Move. Fifteen Reactions are Innate and four have 1 Free. No listed Skill uses Oppose or Fortune. Treat these as observations, never quotas.

Counting direct Damage Tags separately from Banes and Reactions, 14 Builds have exactly one directly damaging Action. Four have two. Eric Wood has none, though Mark Prey applies Recurring Piercing. The number of Attack Tags alone tells us little about how many different ways a character fights.

## The five Awakened

**Josh Brandam — the same edge cuts two things.** Keen Edge strengthens Cut through Slashing and Sever through Remove. This is a particularly good model for a simple starting character. Quick Draw improves Stamina and Initiative. The Initiative-specific increase applies on top of the Stamina modifier for that roll. It does not grant the same extra increase to ordinary AP generation. Double-Edged makes failures increase his exposure to the same Damage he inflicts.

**Todd Meyers — read past the first Effect.** Vermin improves his two Universal Skills, Initiative, the bite and both Reactions. Scurry rolls once to Defend and Move. Swarm of Rats rolls once to Move and Support. Boost Move therefore improves their defensive and supportive results too. It does not require a separate Boost for every Effect. The panic threshold also belongs to an evasive creature.

**Nathan Stone — choose what to spend and what to keep.** Submerge both moves Nathan and supplies Mud. Mud powers two Bludgeoning attacks, sustains Hidden and strengthens the attacks through Muddy. Mudbound exposes him to Immobile in that same state. Spending the last Mud changes several things at once. In solo Crawl, Mudslide needs a credible second target for its distinction from Mud Pit to matter.

**Claire Fields — the resource comes before the attack.** Jump Start costs three AP. Boost Stamina helps Claire afford it. Hinder Initiative pulls in the other direction on turn order, leaving her ability to act early distinct from her ability to do a lot. Static pays for attack, recovery, defense and support. Check who has Static and who spends it. Live Wire needs a qualifying outside source. A solo version cannot count on a cooperating ally.

**Eric Wood — a mark can organize an entire encounter.** Mark Prey places Bloody and applies recurring pressure at a personal cost. Bloody Instinct, Protect the Hounds and Release the Hounds read different events involving the marked combatant. Blood Pack provides a second dependency. The owner, source and recipient matter. Trace them explicitly before adapting the design. A lone Enemy needs actual events that satisfy the pack Reactions.

---

# What the creatures teach

## F Rank  ·  Eight ways to express a creature

**Froglodyte — alternatives can be priced in AP.** Slippery offers a low-Total Innate defense with movement. Dodge is a stronger paid defense. Both answer an Attack, but a player deciding how much AP to retain would value them differently. Check whether both can be used in the same window before treating them as mutually exclusive.

**Giant Rat — behavior can link relatives.** Compare Scurry and Skittish with Todd's versions. The recurring movement and panic make the relationship recognizable. Swarm Tactics depends on somebody else being attacked. Keep that distinction when designing lone variants.

**Onzari — support the route to the attack.** Spirit Bones buys Boost Move and Amplify Hidden. Boost Move raises the roll on Slink Away and Feline Grace. Amplify Hidden then improves only the Hidden effect. On an unopposed 29, Slink Away at 55 has 26 DoS, enough for up to two Zones. Hidden receives 41 adjusted DoS, yielding Magnitude 9. At the printed 40 without either benefit, that same roll would allow one Zone and Hidden 3. The attack benefits indirectly.

**Pepperhog — use one material in several ways.** Pepper Hide benefits both a normal Fire attack and an automatic close retaliation. It also reduces incoming Fire. Fired Up connects an incoming Fire event to worse defense. Judge the retaliation by how often a free response can inflict Blind or finish a wounded attacker.

**Shroomling — split a compound idea when timing matters.** Bash can lead to Mycotoxin when its trigger and success conditions are met. The follow-up has its own roll and Bane, with no second Damage type. Use [Compel X] at 20 BP. A phrase such as [Compel Sneeze] describes the single AP spent before acting. Multiple Compels share that payment. Never assume the phrase moves a target or makes it use a Skill.

**Shrubling — decide how to spend a full turn.** Thorn Barrage asks for two AP. Dense Foliage gives an alternative way to reduce pressure. Desperate Escape offers a defensive move without requiring another paid action that round. Value the last two purchases against a two-AP turn.

**Trunkling — a stance can change the body.** Take Root links Health, Regenerate and the Rooted Boon to an activation cost. The matching Flaw binds the creature in place. That creates an advantage and a visible vulnerability together. The supplied Grasping Roots line does not list a Trigger. Preserve the idea and verify the intended event before any translation.

**Zap Mite — one broad Boon can be economical.** Conductive Body improves Health, Stamina, the movement roll, the reaction that generates Static and the discharge. Static Zip creates a chance to recharge while moving. Static Exhaustion gives the last two points of Static a defensive and economic value too. A broad Boost is especially attractive when few of those rolls share a narrower Tag.

---

# When several techniques belong

## E Rank  ·  Five tests of a complete plan

**Bog Snake — broad support can be precise.** Boost Attack benefits Virulent Bite, the Blind-only Swampy Mists, and Recoiling Tail. The tail's roll also Defends, so Boost Attack helps protect the snake. Shed Skin lacks Attack and does not get that bonus. The distinction between a combined counter and an evasive alternative is worth preserving.

**Onzari Chief — deepen the original relationship.** The Chief retains the movement and Hidden interaction, adds Health and Piercing support, and gains another Piercing window. Exploit Opening is Reactive. Do not assume the Chief can trigger it from its own Ambushing Strike. Check whether another source is plausible.

**Tyrant Flytrap — several Attacks earn their places.** Enticing Nectar is control. Ravenous Jaws can establish Immobile. Digestive Secretions requires that condition and creates Acid pressure. Digest Nutrients can turn successful Acid use into recovery. Different types mark different steps in feeding. Crawl's Compel currently consumes AP. It will not automatically bring prey within biting distance.

**Warwolf — count participants.** Bite pins prey. Reposition protects the wolf. Regroup, Pack Tactics and Defend the Pack all care about attacks directed elsewhere. In a solo fight test which events remain plausible without a pack. A legal but practically absent trigger should carry little weight.

**Werewolf — let one blow sustain the creature.** Feral Assault and Feral Consumption connect a successful bite to healing. The howl is a limited opening control tool. Wounding the creature closes that option, while heavy wounds increase its vulnerability to Banes. A single directly damaging Action supports several different decisions.

## D Rank  ·  Does the player have an answer?

**Minotaur — the opponent's movement is part of the design.** Horned Slam and Defensive Knockback change position. Inescapable Labyrinth and Terror of the Labyrinth respond to movement. Blood-Fueled Rampage changes the available Attack, its reliability and the cost of pursuit through linked Flaws. In a solo adaptation, test whether a displaced player has a safe alternative to triggering another punishing response. Check forced movement and voluntary movement separately.

**Translation rule.** For every outside trigger, supply the actual source in a solo encounter. For every crowd effect, name a second reachable body, or justify the price with one. Never give an Enemy a free helper to make a tabletop idea work.

---

# From a premise to six purchases

**Before filling the last slot**, name an ordinary turn it improves. Keep a rare answer when its payoff or the danger it covers justifies the slot. See page 30.

**Write one sentence first.** “I can ___ because ___, but when ___ I must choose between ___ and ___.” This is a private design tool. A simple fighter can answer it as clearly as a summoner. The finished draft can show the ordinary Skill names and Tags.

## Build the smallest working interaction

1. **Choose the situation.** Long approach, AP reserved for a counter, a concealed guard, a fresh wound, a removable condition or a limited supply. Draw only situations the Build can reasonably encounter or produce.
2. **Choose a consequence.** What changes after the first successful action? Identify the affected entity, time, distance and condition. If the only result is extra Damage, decide what makes its timing meaningful.
3. **Choose the fork.** Give two sensible ways to respond to that change. The best choice should reverse in a second common state. Avoid requiring a scripted sequence every turn.
4. **Protect the bad roll.** Walk through a miss, a defended hit, a spent resource and a target moving away. Someone with a ruined opening still needs a useful turn.
5. **Spend the remaining purchases.** Improve the plan's reach, survivability, economy or ability to answer a counter. One purchase can do several jobs. A Build can spend three Skills on one idea or make a single modest Reaction its most important decision.

## Trace the connections

Draw an arrow only if removing the first purchase changes the second in a legal encounter. Label the arrow with the change. Boost Move improves both setup and a moving guard. A first hit enables a wounded-target follow-up. A gate makes healing switch tactics. A move saves an AP that can now pay for a Reaction. These are different relationships.

**Test the reverse direction.** Does the attack ever justify buying that Passive? Is the move still valuable after the close technique goes on cooldown? Would the player ever heal if it closed their strongest option? A relationship can be compelling precisely because helping one thing hurts another.

**The last purchase.** Remove each purchase in turn. If the same decisions and outcomes remain attractive everywhere, replace that purchase. Keep a general safety option if it prevents a real failure. Do not force every Skill into the same chain.

**Naming comes last.** Preserve separate RNG streams for combat facts and text. Use local materials, sounds and actions. Reserve special words for real behavior. An Echo should recur, return or be delayed. A Snare needs a credible restraint. Check Title Case, length, collisions, log clarity and tooltips. Appearance never grants mechanics.

---

# Which rolls deserve support?

**List the rolls in the order a character needs them.** Include Initiative, Stamina to afford the turn, a source of Magnitude, a spender, the response and recovery. Record the natural Total, required outcome, frequency, effective Total and what fails if the roll misses. Look for a single Boon that matters in several columns.

| Price this first | What to trace | Example |
|---|---|---|
| A move, trigger or effect | Every declared Skill containing it, even if it is the second Effect. | Boost Move raises Scurry’s guard and Swarm of Rats’ Support. |
| A Damage, Bane or Boon | Which uses actually declare it, who receives it and whether it changes a roll or an effect. | Boost Chime helps create Chime. A [Use 5 Chime] payment alone gains nothing. |
| A Universal Skill | Initiative, AP, retention and the live Defeat Threshold. | Claire must afford Jump Start before its later benefits count. |
| A broad Boon | Heterogeneous rolls sharing no cheaper useful Tag. | Zap Mite’s body, movement, charge and discharge all matter. |
| A conditional Passive | State before and after payment, loss, removal and refresh. | Nathan loses protections when he loses the last Mud. |

## Price a second version on the same budget

At 100 BP a Passive starts with 90 BP after its Function. A 5 BP Boon alone gets M17. Two 5 BP Boons get M16 each. With 40 BP of Boons, each gets M10. A 40 BP broad Boost alone also gets M10. Spending the entire budget on breadth can lower the strength of the most important benefit.

**Count the union of covered rolls.** Two matching Boosts on the same roll use the stronger one. Buying both Boost Move and Boost Defend solely for a moving guard wastes BP. A separate stationary guard can change that conclusion. Initiative has its own adjustment in addition to Stamina.

**Recheck the target.** Boost changes a roll. Amplify changes the matching effect on its bearer. Spirit Bones is a model for using both. Fortune spends Magnitude when it supplies Advantage. Test ordinary rolls after depletion and ask whether an unconditional support purchase would serve more turns.

---

# Borrowed Hours  ·  One strike, two ways to spend

Bellwater’s night watch stores hours in a bell. Five Chimes reinforce a strike in progress. Four recover time lost to injury. Keeping enough to do both depends on the roll that winds the bell.

**Flexible Basic**  ·  Health 60 / Stamina 40  ·  Six purchases of 100 BP  ·  No personal Flaws

| Purchase | Ordered Tags | Base |
|---|---|---:|
| Strike the Hour | [Action] [Attack] [Psychic] [Any] | 50 |
| Wind the Bell | [Action] [Bolster] [Chime Boon] [Deployment] [Self] | 70 |
| Echo Toll | [Reaction] [On Attack] [Support] [1 Free] [Use 5 Chime] [Self-Active] [Self] | 70 |
| Borrow Tomorrow | [Action] [Recover] [Use 4 Chime] [Self] | 80 |
| Keep Time | [Passive] [Boost Psychic] [Fortune Psychic] [Boost Chime] [Fortune Chime] [Boost On Attack] [Boost Recover] | M10 |
| Catch the Clapper | [Reaction] [On Attack] [Defend] [1 Free] [Reactive] [Self Only] | 55 |

## Play out the decision

**Setup.** Wind during Deployment when eligible. With the targeted Passive, a die of 45 stays 45 under Advantage. Total 80 gives 35 DoS, hence seven Chimes. With zero supply the bearer can still strike, guard or wind again. Reapplication follows the normal rules.

**Pressure.** Strike at 60 with Advantage while Fortune lasts. After seeing the initial roll, decide whether the current hit justifies a separate Support roll at 80 before resolution. Echo Toll targets its own initiator. It cannot repair an attack after the event closes. The free use waives AP only. Paying five leaves two.

**Safety.** If already wounded, spending four on Recover at 90 leaves three. Catch the Clapper works on an incoming Attack even at zero Chime. The two Reactions share a Trigger and opposite initiator requirements. Their shared Boost pays for both sides of the exchange.

> If a wound makes recovery urgent and a weak hit needs help, seven Chimes force a choice. An abundant supply may undo the very tension the Passive was meant to create.

---

# What Keep Time buys

Change only the Passive. These are fresh previews, with any required trigger and supply present. **A** denotes Advantage. The first comparison spends its 100 BP on [Passive] [Boost Psychic] [Fortune Psychic].

| Roll | Strike only M16 | Targeted M10 | Broad M8 |
|---|---:|---:|---:|
| Strike the Hour | 66 A | 60 A | 58 A |
| Wind the Bell | 70 | 80 A | 78 A |
| Echo Toll | 70 | 80 | 78 |
| Borrow Tomorrow | 80 | 90 | 88 |
| Catch the Clapper | 55 | 65 | 63 |
| Health | 60 | 60 | 68 |
| Stamina | 40 | 40 | 48 |

**Targeted.** [Passive] [Boost Psychic] [Fortune Psychic] [Boost Chime] [Fortune Chime] [Boost On Attack] [Boost Recover]. The Function costs 10. Four narrow Boons cost 5 each. Two category or Trigger Boons cost 10 each. The remaining 50 BP buy Magnitude 10 on every Boon. The two Reactions share On Attack. Chime support matches the Skill that creates the Boon. Merely spending Chimes does not qualify.

**Broad.** [Passive] [Boost] [Fortune Psychic] [Fortune Chime]. Spend 10 + 40 + 5 + 5 and put 40 into Magnitude 8. The boosted Health raises the Defeat Threshold from 180 to 204 while it applies. The AP retention cap rises from four to five. This is the simpler comparison case for a character with varied functions.

**The design decision.** On a fresh source, five Chimes require 21 final DoS. Nine require 41. The strike-only, targeted and broad versions reach five on 49%, 83% and 79% of initial rolls. They reach nine on 29%, 63% and 59%. The targeted version makes both purchases affordable from one roll much more often. If the point is choosing between pressure and healing, test how often the player still has to choose.

**Editorial choice.** Start with targeted support to test the strongest resource loop. Compare the broad version in longer fights. If Chimes seldom constrain the decision, remove Fortune Chime and reprice before adding any more options. Keep the variant that makes the player weigh the next guard, heal and attack most often.

The percentages enumerate a fresh roll from 1 to 100 without opposition or optional Critical doubling. All three versions compile, spend the same BP and pass the current default starter check.

---

# What if Remove finds nothing?

**A missing Bane or Boon does not cancel the Skill.** Check whether the actor can use the Skill and whether it has a legal target. Then resolve the effects that have something to do. An unsuccessful search contributes no removal. It does not create a condition or waive the Skill’s other costs.

## Worked example  ·  Cut the Snag

[Action] [Move] [Remove Bane] [1 Free] [Self] costs 50 BP in Tags. At 100 BP the printed Total is 50. Follow the Wind adds 14 through Move. Assume an unopposed 35, no other modifiers and a destination within reach. That leaves 29 DoS.

| Situation | Expected result |
|---|---|
| No eligible Bane | Declare against self. Move can cover up to two Zones. Nothing is removed. |
| A removable Bane is present | Select it. The same roll can move the actor and reduce the Bane by up to 6 before other adjustments. Check movement constraints independently. |
| Only an unrelated Boon is present | Remove Bane has no eligible selection. The Boon stays. Move still resolves normally. |
| Move and Remove Boon aimed at a legal target with no Boon | Same principle. The absence of a Boon leaves the movement available. |
| An explicit [If X] or [If Target X] fails | The actual Restriction can bar the declaration. Never infer such a Restriction from Remove alone. |
| No legal target, or no way to pay | Ordinary targeting and cost rules still govern the use. |

**Design consequence.** One purchase can be a dependable way to reposition and a situational answer to pressure. Test its ordinary value with an empty selection, then measure how much better it becomes with a real condition. A turn spent solely on empty removal offers no tactical benefit. Do not have the AI farm it.

**Crawl implementation.** [The Remove fix](https://github.com/Chad-Bearsmith/MUTTS-Crawl/commit/fbc2f1f49138ca3014596c76cf4d4538d8cc43fe) permits an empty match for immediate and delayed uses. Keep testing delayed targeting and changes in conditions between declaration and delivery. An explicit prerequisite still matters.

---

# Make Enemy identity observable

**A recognizable Enemy has a preferred state, a way to reach it, a payoff, a weakness that matters and a credible response when denied.** Give the opponent a reason to change action, position or timing. An internal penalty that never affects play contributes little identity.

## Rank changes how much fits

| Basic rank | General + earned | Limit per purchase | Proposed design emphasis |
|---|---:|---:|---|
| Foe | 300 + 100 | 100 | One behavior the player can learn and exploit. |
| Elite | 500 + 250 | 125 | One way to re-establish its preferred state after disruption. |
| Boss | 750 + 450 | 150 | Two connected plans with a readable change of priority. |

One Flaw may take the entire FP budget. Use more when the concept benefits. Vary the count and spend all earned BP. The separate Universal pool equals the rank's limit. Keep one opponent for solo testing. These are creation packages. A more difficult encounter does not need unseen reinforcements or an invented objective.

**Example progression in complexity.** A Foe fires while it can still aim. An Elite might be able to close after the player creates distance. A Boss might switch to a close, wounded counterplan when sustaining the barrage becomes untenable. Use real ranges, wound conditions and cooldowns. Never silently reset AP or clear a weakness to force a phase.

## Check the opponent can actually do it

The current action selector tends to favor Attacks, a useful Bane, and certain healing and removal cases. At distance it can step closer before a plain all-range shot. The Reaction selector strongly prefers a timely Defend. It does not generally plan to Bolster a resource now to buy an attack later. A complicated Enemy can own six legal Skills and use only two.

For every signature, supply an observed sequence of public state, legal choice, payment, result and opportunity for the player to answer. Replay with the intended action unavailable. If the policy never sets up, simplify the plan or require a separately reviewed decision change. Grant no free Boon or private peek at the player's Build.

**Flaw test.** Every rank ordinarily begins with its own Skills fully functional. Hinder Initiative is valid for any Enemy. It changes turn order. Start growing Flaws at Magnitude 0–5 by default, including conditional ones. Compare the opening, a missed turn and a long exchange. See page 26.

---

# A library of ideas with room to vary

The phrases below are **concept studies**. Each needs exact binding, pricing, support checks and a test encounter. Their purpose is to demonstrate how far one setting can go with established rules. Neither name nor appearance selects a fixed kit.

| Premise | Relationship worth building | How the choice changes |
|---|---|---|
| A ferryman knots sunlight into mooring lines | Immobile protects a distance 2–3 attack. A move restores the gap. | Once the opponent is close, spend AP to escape or use a short tool. |
| A storm tailor catches lightning in a seam | A Boon on the user can fund an Electric attack or a recovery seam. | Repair for safety or spend the last stitch to finish. |
| A debt collector keeps carbon copies | Attach a delayed Bane to a useful opening attack. Bring a faster follow-up. | Wait for the debt to mature or press a wounded target now. |
| A miller's sails run backward | A moving guard changes the next strike’s range. | Slip inside or spend distance to avoid a reply. |
| A bell diver keeps one last breath | A limited high-value defense protects an unwounded action. | Use it against a small hit that would close the window, or save it for a serious blow. |
| A courier delivers a letter twice | Recurring Damage and immediate Damage compete for tempo. | Send the long route early. Deliver directly near Defeat. |
| A moth sews up lanterns | Combine a shove with Remove Boon. | A bare target can still be pushed out of reach. |
| A shrine cat steals applause | A limited free Oppose can protect a decisive hit. | Save the free use when a small guard changes nothing. |
| A reed flute teaches fog to march | Combine Hidden with a close, limited attack and movement. | Position while covered or spend the window striking. |
| A salt baker mixes a drop of blood into each loaf | Pair a meaningful paid cost with recovery and an If Wounded branch. | Damage from Draining can change state. It opens no trigger event. |
| A lantern carries its keeper | A stationary Independent can Support a shot into its light. | Deploy in the path of an approach or guard a safer position. Decide when to spend a repair charge. |
| A lock turns only at low tide | A status-inflicting opener enables [If Target X]. The opener also works on a second try. | Use the key while the state exists or defend against removal. |

**Variation rule.** Let one motif recur with a different mechanical question. A bell can store time, shatter a defense or threaten a delayed echo. Conversely, one tactical relationship can support several stories. Only count the variant as a different strategy when its behavior changes.

---

# How to generate the three choices

## 1  Decide what can change

Use independently seeded streams for the encounter, candidate Builds and names. Record a local design description with the actor, target, event, state before and after, AP payer, intended benefit, duration, fallback, weakness and compatible motifs. These fields are generation inputs and test evidence, with no permanent run tracking.

**Compose relationships, then fill purchases.** Sample a situation such as protecting a clean opening, keeping one point of a resource, living on a finite supply, maintaining a distance, exploiting a repeated effect or choosing which actor spends AP. Choose one or more connected relationships. Bind them to concrete Tags. Merge type-only variants and apply all three tests to every additional Attack. Let one Skill fulfill several needs. Do not allocate a compulsory slot to each role.

## 2  Solve for a legal, enjoyable whole

- Work backwards from a desirable payoff to an available source. Attach timing, target and a counter. Make a cheap everyday action complement the feature. Check survival, bad AP rolls, misses, removal, cooldowns and range gaps.
- Compare focused and broad Passive coverage, including recovery and setup. Price the complete Tags. Cap combined Trigger cost at 60 BP, bind X and Z to exact legal references, check duplicate and compatibility rules, and withhold credit for Restrictions that do not actually constrain play. Keep total Tag costs nonnegative under Crawl's normal policy.
- Preview the plan against representative opposing tactics. Reject dead purchases or a collapse when a premise fails. Repair the broken relationship before replacing the entire idea. Bound retries and use only previously reviewed fallbacks when necessary.

## 3  Select a set, then write the names

For a first experiment, retain 24 viable candidates, enumerate their **2,024 possible trios**, and favor the trio whose most similar pair is still meaningfully different. Test the cost of this offline first. Shuffle the chosen positions deterministically. Every option must meet viability requirements independently.

Compare what each Build wants on turn one, how it survives, which AP it saves, the preferred distance, how it changes when wounded, and what the enemy can do about it. If all three open identically, change the closest pair. Let familiar basics recur when they do different work.

For Enemies and Independents, consider several legal ways to spend the FP. Include a single Flaw when it suits the creature. Favor meaningful differences across the roster, with no fixed count or quota.

Tie the validated actions back to one or two local images. Keep appearance cosmetic and name generation independent. Bind final Skill references consistently in triggers and Flaws, then revalidate. Preserve seed reproducibility and saved Journeys if a future generator revision is approved.

---

# How many ways will they play?

## Why a previous stress test overcounts variety

I held names, elements, Health, Stamina and a Passive granting Boost Attack and Fortune Fire constant. I also fixed a Boost Initiative Passive. Then I varied six features of a deliberately repetitive six-purchase Build. None of the count comes from cosmetic names, different element words or shuffled slots.

| Moving part | Alternatives |
|---|---|
| 4 versions of an [Any] Fire attack | Plain, Recurring Fire, Misfortune Defend, Immobile |
| 6 Banes on a Bludgeoning attack | Amplify Fire, Blind, Hinder Attack, Misfortune Attack, Hinder Defend, Recurring Bludgeoning |
| 3 timing conditions | Cooldown 1, If Wounded, If Target Wounded |
| 4 second-attack distances | 0, 0–1, 1–2, 2–4 |
| 5 ways to survive | Ordinary, free-use or Lucky guard, Passive Regenerate, or Recover on Cooldown 2 |
| 4 other purchases | Free movement, limited Oppose against Defend, Remove Bane, or a close counterattack |

**4 × 6 × 3 × 4 × 5 × 4 = 5,760** distinct Tag configurations. All passed compilation, funding and the default starter check. I tested initial attack availability and roll previews at all five distances for four combinations of the two combatants being wounded or unwounded. That gives 115,200 states. This deliberately repeats two Attacks and supports only one type with Fortune. It is a diagnostic control. Reject such pairs in production unless each earns a place.

## How much variety does that buy?

Across distance 0 through 4, take whichever legal Attack has higher raw odds of 10 DoS and preserve ties. On a fresh opening, there were **eight patterns**. In 4,660 configurations the all-range Attack strictly led at all five distances. Across both actors' wound states combined there were **16** distinct patterns. A Bane, defense, AP cost or preference for a specific target can justify another action. This test intentionally ignores them. It exposes similarity along one important axis.

## A production target worth measuring

Count valid Tag sets, then count distinct tactical relationships, then compare observed decisions. Publish those three counts separately in the review. I would aim to demonstrate at least **2,000 strategically distinguishable candidates** under the richer tests on the next page before describing the system as delivering thousands. That target remains unverified.

Expand through independent concepts, interacting limitations, different sources and spenders, spatial choices, counterplay and failure recovery. Avoid multiplying the same six slots. If a new family changes no common decision, it earns no additional strategic count. Track Enemy diversity separately so extra player combinations cannot mask repetitive opponents.

---

# Acceptance tests for the generator

**Build design checks.** These are filters on what to offer. They do not change a MUTTS roll, Tag cost, player choice or the game rules.

## Hard checks before a Build can be offered

- **Legal.** All concrete purchases, Flaws, ranges, ownership, caps, variables and combinations pass both construction and runtime checks. Every credited Restriction visibly removes or changes a useful opportunity. Each resource has a reachable source and use.
- **Functional.** Demonstrate a route to meaningful Damage and survival with two AP. Show a live line from every deployment distance, including the cost to close. Repeat after a failed first roll and after losing the key benefit. No required future loot, starting wound or enemy cooperation.
- **Connected.** Explain what each purchase actually contributes, with and without a condition to remove. Show two situations where the player should prefer different actions. For an Enemy, demonstrate its distinguishing choice using the real policy and give an observable answer that ordinary starters can attempt.
- **Distinct.** Group identical mechanics after normalizing purchase order, names and interchangeable elements. Preserve meaningful type matches, timing and multiplicity. Compare every pair within each draft. Never hide a near-duplicate under a different title.

**Flaw review.** Flag opening interference with the user’s own Skills or a growing Flaw above starting Magnitude 5. Review the reason before making an exception. Keep Hinder Initiative available at every rank.

**Starting value.** Test each purchase in ordinary encounters. A narrow trigger needs independent utility, a major payoff or an answer to a serious weakness. Compare the full Build with a credible replacement. Reserve specialist options for later when the starter rarely benefits.

## Soft checks and failure evidence

Use 10 DoS as a reference for a paid, repeatable Damage action. As a first review flag, inspect any starter lacking a routine path to about **60% raw odds of 10 DoS** in its intended state. Check 1, 10 and 25 DoS, effective output per AP, time to first payoff, recovery, remaining AP and the frequency of unusable turns. Measure a setup by supply created and a moving guard by both protection and position. Include opposing guards.

Contrast five distances, both actors' wounds, low and high AP, a spent guard, absent or exhausted Boons, no Enemy Defend, anti-healing, mobility, early pressure and a long fight. Repeat from both sides with matched initial seeds. The same dice stream may diverge after different choices. Test plausible human policies as well as the current automation.

**Measure variety by behavior.** Record the best supported opening, defensive response, choice after a miss, likely resource spend and response to displacement. Group near-identical decisions, inspect how often the largest groups recur, and remove one Skill at a time to measure its contribution. Use several opponent types and compare actual resulting play. Keep these records in offline QA only.

**Human review.** Hand someone the three choices without pitches. Can they explain what they will try, what could go wrong, and why they would pick one today? After fighting an Enemy, can they describe what to do differently next time? If the answer is only a color or a name, revise the design.

---

# Keep the concept alive across a Journey

**Independent Skills.** A rare starting Independent uses one of six purchases. Its own 100 Flaw Points fund its own 100 BP Skill. There is no credit to the owner. Show who pays each AP and who owns every Boon. Respect deployment and the timing of Autonomous AP. Test loss of the other actor. The owner still needs a playable line. Check its only purchase after three hits. Reject a Flaw that steadily takes away its job.

**[Build Review 40](BUILD-REVIEW-40.md).** Identify the specific action, trigger, intended target and legal time to react. Check the owner's actual Damage choice, [Unreactable], both actors' positions, Shared ownership and whose AP pays for repeats. For a recipient-targeted Support, verify every distance the owner's Attack can reach from a common Zone. For a source-targeted rescue, measure the distance to the initiator. Compare the same fight with the signature withheld. Give the owner a useful line after the Independent falls.

Choose one to three weaknesses at 100 BP and up to four for larger budgets. Fund the Independent's own Skill exactly. Use the material or role to guide the first typed weakness. Additional weaknesses may vary in type, onset and severity. Only price reduced Recovery when the owner can actually treat the Independent. An escalating weakness starts at Magnitude 5 and can reference the Independent’s own Skill. Check its effect after three hits, three uses and a scene reset. Keep the attack, protection and recovery rolls usable. Offer distinct jobs on a pair of new Independent Reward cards.

**[Build Review 41](BUILD-REVIEW-41.md).** Test an Independent’s own Action against the same Action paid from the owner’s AP and against saving that AP. Check the cost in Defeat Threshold. A second autonomous AP needs a credible second use. A partner that restores a named reserve needs a real spender. A follow-up Attack needs a particular opening, such as a failed shot, a chance to pin the target or a matching weakness the owner can exploit. Verify that a dedicated Shared Boon still has a user when the partner changes jobs. Count these decisions separately from range, cadence, names and numerical variation.

**[Build Review 42](BUILD-REVIEW-42.md).** Choose a weakness the player can recognize from the partner’s material or job. A narrow vulnerability can be enough. Vary onset, recurrence and breadth. An owner who can help creates additional possibilities. Check the actual recipient and range before penalizing treatment, dispelling or incoming Boons. Reserve environmental weaknesses for effects that really change inside a Zone. Test each Wounded gate on both sides. A larger Independent may spread its own funding across four weaknesses. Allow at most one to escalate, starting at Magnitude 5. Keep progression and owner FP separate.

For a new role, demonstrate an actual decision. Spend the resource an ally supplied. Compare two different positions for a stationary defender. Trigger a follow-up off a real Defend or Recover. Interpose, then compare withdrawal, deployment and scene-end repair. Summon creates no trigger event. When protection draws fire, compare covering the owner with covering both and record who survives.

**Recovery.** A repeatable recovery purchase can be worth far more outside battle than its attack comparison suggests. Dungeons have three Downtime Scenes, with a choice for each eligible actor. Check limited costs, including [Use N X], on each actual use. Do not manufacture a trigger, supply or wounded target. Recheck Passive Regenerate at scene end. Town Rest remains free. No starting Build should require a recovery purchase merely to function.

**Training and Improvement.** Evaluate the starting idea before any advancement. When eligible after a clear and safe return, growth can sharpen a weakness or make an existing choice newly attractive. Passives have their own marking rules. Re-test the interactions at higher Totals. A chance to grow should never be the justification for a dead starting purchase.

**Rewards and Fusion.** A rare Reward should sometimes connect to the current Build and sometimes invite a new approach. Keep broad links available. Avoid offering only exact pieces of a narrow chain. Test the loss of a resource source, a named trigger or an Independent's matching purchase before describing a Fusion as an improvement. Respect player choice and the existing Reward restrictions.

### Growth belongs to the player

The starting plan answers a creation problem. Never store it as a class that determines later eligibility. Check the recipient's current Skills, including Shared support. Offer a way to develop those links and a way to play differently. A new direction needs a usable first step even if its future partners never drop.

- A short-range attacker might choose a tether at uncovered distances or learn to deploy Regenerate. A counterattack with its own trigger, purpose and AP economy can earn its place. An extra Damage type alone belongs on the existing Attack. Test each chosen type with only its applicable modifiers.
- An Independent may become a rescuer even if its first job was guarding. Compare its benefit to the owner's best use of the same AP. Conserve free Reactions for triggers the party can actually produce.
- Every Improvement and Fusion Upgrade offers three distinct legal Tag choices if possible. If only one or two are legal, offer those. Start with recommendations and fill remaining slots from the supported Crawl library. Let players judge expensive tradeoffs. Never count **No Addition** as one of the three.
- Keep the BP gain available without a Tag. Show costs, exchanges and lost Threshold or Magnitude before commitment. Check whether the recipient can still use the result. Give players options beyond the strongest predicted roll.
- Design equipment as a way to try a tactic, lend it to another owner or switch roles. A shop can offer regional specialties and unfamiliar tools. Test the item without a matching accessory, with the player's kit, after transfer and after selling it.

The [approved Review 10](BUILD-REVIEW-10.md) records the weights, eligibility checks and limitations for the next playtest.

## Before a generator change

1. **Review the companion drafts.** Test the ideas on their own merits. A deliberately rare Independent takes one slot in this study. That fraction is no recommendation about production frequency.
2. **Define practical reach.** Test practical movement and AP costs, including a failed approach. A range limit can make the next choice interesting. The older all-range checks cannot establish viability.
3. **Retain Remove coverage.** Check immediate and delayed targeting, mixed effects, multiple removals, missing matches and invalid selections. Preserve all explicit restrictions and costs.
4. **Retest representative matchups.** Compare ordinary opponents to starters and use progressed characters for Elite and Boss tuning. Review comparative drafts and approve a generation policy before changing live recipes.

> Give each design a bad opening. If the next two AP still offer a meaningful decision, the concept has room to grow.

---

# How strong should a Flaw start?

**[Build Review 39](BUILD-REVIEW-39.md) sets the generation standard.** Mix flavorful, situational and pronounced weaknesses. A Flaw can decide a well-matched fight. For standard Enemies, preserve the tier budget and a viable plan. For personal Consequences, choose the effect, conditions and Magnitude first. Calculate the price from the complete Tag cost plus five FP per point of Magnitude. Never award BP for accepting a Consequence.

**Default for every rank.** Let a combatant use its own Skills at their supported Totals on the opening turn. Give the opponent a weakness they can exploit. Check the same principle for an Independent’s only purchase.

## Separate turn order from Skill effectiveness

**Hinder Initiative is valid for any Enemy.** The Ram spends 50 FP on Hinder Initiative 9 and 50 FP on Amplify Piercing 9. The first changes its Initiative Total from 52 to 43. Ordinary Stamina remains 52. Break the Gate stays at 80 and Kickback at 65. A slower Ram can still punish a careless charge.

| Kind of Flaw | Starting guideline |
|---|---|
| Fixed vulnerability | Price by matchup and severity. A static Magnitude above 5 can be appropriate. |
| Grows during play | Aim for 0–5, even when its first activation comes later. Five applies to the starting value. Growth can take it higher. |
| Weakens an owned Skill | Prefer zero initial impact. For a growing penalty, identify its trigger and show that the creature can still act after several triggers. Avoid compounding a miss. |

## How to spend the points

The [Crawl Flaw calculation](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/fbc2f1f/src/rules/flaws.ts) requires a qualifying growth value of at least 5 to buy a starting Magnitude below 5. With a small increase such as [1 On Damage], a starting Magnitude of 5 can be a good fit. Check both the printed value and the first occasion when the Flaw applies.

**Example.** Spend 5 FP on Hinder for a named Skill and 50 FP on [5 When Pull the Thread]. At 55 FP, Unravelling starts at zero. Each Pull costs the Spider five points of future defense. Its pin and follow-up remain accurate.

**Flaw count is a design choice.** One well-chosen Flaw can take the full budget. Two, three or more can make sense too. Vary the count and how the weaknesses come into play. See page 19 of Build Review 03 for three ways to spend 100 FP.

> **Design judgment.** These are defaults for creating Crawl Builds. Document any exception and the decision it gives the opponent. Keep the underlying MUTTS rules intact.

---

# Two actors, one AP budget

A second body can change where a Skill originates, which recipient is in range, who takes the risk and how an enemy can break the plan. Show that value in a specific turn.

## Audit the actual copies

| Walking Lighthouse | Keeper | Cinder Beacon |
|---|---|---|
| Twin Flames [Shared] | Boost 5 and Fortune Fire | Own copy of both Boons |
| Storm Shutters [Shared] | Defend 35 + 5 on self | Defend 35 + 5 on self |
| Watch Bell [Shared] | Fortune on Storm Shutters | Fortune on Storm Shutters and Leading Light |
| Distinct contribution | Fire from any distance at 55 with Advantage while available | Support at 75 when the original target is at distance 0–1 from the beacon |
| Cost and exposure | Pays for Signal Flare. Can reposition and repair. | Stationary. One free Support use per round. Bludgeoning and Piercing exploit the casing. |

[Shared] gives each its own copy. Check matching Tags and remaining Magnitude on each body. [On Fire] is a trigger. The beacon’s Support gets the general Boost but does not roll as a Fire attack. Watch Bell grants Fortune Support, so Leading Light now rolls with Advantage while that source lasts.

## Would you spend the next AP on it?

Compare the best owner action against the companion action, including any effect that makes the next action better. At one AP, a setup may arrive too late. With two AP, an opening hit that exposes the victim to Fire may pay off. Check any free response separately and account for Critical Failure consequences.

Watch Bell helps the keeper guard even after the beacon falls. While the beacon stands, its copy improves both a guard and a shot into its light. Haul the Net remains a possible later purchase for a player who wants to manipulate positioning.

## Apply the small Build rule again

Keep the Independent’s own FP ledger separate. In this starter, 50 + 50 FP buy one 100 BP purchase on the beacon. Take three hits. Does it still have something worth doing? Then defeat it. Does the owner still have a plan? Repeat if the owner falls first and apply the actual ownership rules.

> A companion can risk being broken. Its purpose should remain recognizable right up to that moment.

---

# Who did what to whom?

For each Reaction write a sentence with two verbs. **The keeper hits somebody else with a thorn. The keeper seals Wax in the comb.** The second verb can target the keeper even though the first one must exclude them.

| Question | Relevant Tags | What to check |
|---|---|---|
| Who started the event? | [Self-Active] or [Reactive] | The reacting user initiated it, or someone else did. These Tags do not specify sides. |
| Was the user a target? | [If Targeted] or [If Not Targeted] | Look at the triggering event’s target list, including every area target. Each costs −10 BP. |
| Who gets the response? | [Self Only], [Source Only], [Recipient Only] | The reacting user, the original initiator or a recipient of the original event. Verify range separately. |
| Did a roll qualify? | [If Initial Success] or [If Initial Failure] | Check initial degrees before resolution. Each costs −5 BP. Support has to arrive in time. |
| Did an effect resolve? | [If Success] or [If Failure] | Test the actual outcomes. At least one applicable effect must qualify. Zero DoS can succeed. A success need not deal positive Damage. |

## Three useful patterns

**Seal the Comb.** [Self-Active] [If Success] [If Not Targeted] [Self Only]. A successful attack on someone else can grant a separate Wax roll. Hitting yourself or including yourself in an area cannot earn it. This leaves the original Attack rules intact. It does not forbid a friendly target.

**Kickback.** [Reactive] [If Targeted] [Source Only]. Another actor attacks the Ram. It can answer the attacker, even if the attack misses. When an attack passes the Ram and hits an ally, the Ram cannot claim a personal counter.

**Leading Light.** [Reactive] [If Not Targeted] [Recipient Only]. The beacon can Support a Fire event affecting a nearby recipient. The keeper may be far away. Check the initiator before accepting the prompt because [Reactive] also permits another side’s event.

> The supplied Werewolf and Tyrant Flytrap show the first pattern. The Bog Snake and Pepperhog show the second. Shroomling demonstrates how a follow-up can instead return to the recipient.

---

# Choose a real limitation

The original Review 03 exercised **23 of 38** Skill Restriction definitions, up from **18**. Count concrete variants of one parameterized Tag once. Flaw Tags have their own rules. The broader selection comes from designing the decision that a condition changes.

## The other fifteen worth testing

| Restriction | Use when the lost opportunity matters |
|---|---|
| [Draining N] | Paying Damage buys a burst. Compare against a low-health turn and a healing loop. The cost cannot itself trigger a response. |
| [If Defeated] · [If Not Defeated] | A last service or a sustaining aura can make the boundary meaningful. Verify persistence, removal and the legal Function. |
| [If Target Defeated] · [If Target Not Defeated] | Check that the intended recipient is still present and that the effect works in that state. Reject a permanent dead end. |
| [If Target Wounded] · [If Target Not Wounded] | Make a finisher or a first-contact trick. Check the opening action and what remains useful after a single point of Damage. |
| [If Recipient X] · [If Source X] | Recognize a marked victim or a marked aggressor. Demonstrate who can supply the Bane or Boon and how long it stays. |
| [If Initial Success] · [If Failure] | Press an early lead or react to a resolved setback. A response after resolution cannot rescue the original roll. |
| [Self-Destructive] | A blast can catch its own user. Test the actual Explosive area and both distances. |
| [Minimal] · [Unlucky] | One final degree might be enough for a utility effect. Compare Disadvantage against the real benefit of the higher Total before taking Unlucky. |
| [X Activation] | Charge a real cost to enable an Activated Passive. Check whether the character can afford setup and the first payoff. |

## Also revisit the familiar choices

Price charges, cooldown, delay, wounds, AP, resource use and position together. On the optional Haul the Net, [Others] buys ten points and gives up self-movement. [If Initial Failure] gives First Edition five more points but loses chances to improve a successful Stamina roll. Neither trade is automatically right.

> Apply a Restriction where you can describe a turn it changes. Avoid a quota. Recompile and play both versions.

---

# Does it earn a starting slot?

**A starting Skill should contribute reliably in ordinary encounters.** A conditional Skill can be an excellent starting choice. The question is how often this Build creates the condition, what the choice changes and what the character gives up to carry it.

## When a narrow Skill belongs

| Reason to keep it | Test the claim |
|---|---|
| Another everyday use | Remove the special circumstance. Cut the Snag still gets the Tailor out of the same Zone when there is no Bane to clear. |
| An exceptional payoff | Show what happens when it works, how often the opportunity occurs and how many AP it costs to arrange. Include misses on every required roll. |
| Protection against a serious weakness | Show a credible encounter that can defeat or stall the Build without it. Check whether the answer is affordable when that danger arises. |

## Check what actually happens

1. **Name the ordinary job.** Try the opening, a bad first roll and a fight where the preferred setup never arrives. Include range, targeting, charges and competing AP.
2. **Follow the whole sequence.** Count legal opportunities, choices, effects that actually land and decisions they change. For a Passive, compare the same die with and without its effect. For a chain, follow the last roll.
3. **Compare another purchase at the same cost.** Keep the other five Skills, opponents and starting conditions fixed. Check what the Build loses as well as what it gains.

## A lighthouse example

A keeper with Haul the Net can reposition a target. The scripted keeper tried the net only when an enemy was outside the light and within reach. Eight casts in 72 fights enabled six immediate Support rolls. Two contributed positive degrees. Moving a threat out of melee can still matter independently.

Watch Bell can help either body defend, including when the target is outside the light. It also helps the beacon Support a shot when the target is close. The starter loses forced movement. A player specializing in control may value the net later.

> **Keep the test qualitative.** A rare rescue may justify the purchase. A frequently selected button may contribute little. The examples illustrate a decision, with no minimum use count or prescribed mix of Skill types.

---

# Evidence and limits

## What was verified

- **Code baseline.** [MUTTS Crawl v0.8.6](https://github.com/Chad-Bearsmith/MUTTS-Crawl/tree/f58bff9deb44df90c3f8a486c22eca9854bb7a3f). Read the local release code and executed its generators, compilers, roll calculations and decision flow in isolated analysis. There was no live deployment, save modification, player telemetry or browser playtest.
- **Draft sample.** For integers 1–2,048, take the unsigned low 32 bits of the index times 0x9e3779b9. Call expedition for Skirmish choices 0, 1 and 2. Compare the owner's six Skills. Exact overlap means one complete ordered printed Tag list matches, including bound labels, ignoring names. Preview a fresh actor with three AP and an adjacent foe. For a wound-gated second action, set the actor's Damage to one and refresh. For solo Elite and Boss tests, pass the existing player. The rank samples share seeds.
- **Roll analysis.** Use the release's resolveRoll over dice 1–100 and degrees for opposing pairs. Critical flags are preserved without optional doubling. Initial and final results are distinguished. No claim of exact battle win rates follows.
- **Revision 2.** Five designer-supplied files cover F and E Rank Awakened and F, E and D Rank Entities. All 19 designs informed the review. Expertise was excluded. The empty Remove ruling comes directly from the designer. The printed tags for the three Keep Time alternatives were compiled and funded separately. Build Review 01 documents its own test setup and limits.

- **Revisions 3–4.** [Crawl fbc2f1f](https://github.com/Chad-Bearsmith/MUTTS-Crawl/tree/fbc2f1f/src/rules) underlies Build Review 03. The designer’s guidance on opening penalties, Initiative and growth appears on page 26. The review separates authored combat tests from sampling the existing generator.

- **Revision 5.** The starting-slot test and updated Lighthouse study use the same Crawl revision. Build Review 04 documents the alternative purchases, the combat sample and the distinction between a better roll and a better outcome.

## Rules and implementation references

[SRD 35 release](https://github.com/Chad-Bearsmith/MUTTS-Companion/blob/20940721ed334145e467c201f1e524a335205665/packages/data/releases/srd.json) · [Rulebook](https://github.com/Chad-Bearsmith/MUTTS-Companion/blob/20940721ed334145e467c201f1e524a335205665/docs/RULES.md) · [Tag Library](https://github.com/Chad-Bearsmith/MUTTS-Companion/blob/20940721ed334145e467c201f1e524a335205665/docs/TAG_LIBRARY.md) · [Rulings](https://github.com/Chad-Bearsmith/MUTTS-Companion/blob/20940721ed334145e467c201f1e524a335205665/docs/RULES_REVIEW.md) · [Crawl decisions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/f58bff9/AGENTS.md) · [Generation and naming](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/f58bff9/docs/GENERATION.md)

[Draft dispatch](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/f58bff9/src/encounters/generate.ts) · [Build recipes](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/f58bff9/src/rules/build.ts) · [Enemy Flaws](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/f58bff9/src/rules/enemyFlaws.ts) · [Package checks](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/f58bff9/src/rules/packages.ts) · [Resolution](https://github.com/Chad-Bearsmith/MUTTS-Crawl/tree/f58bff9/src/rules) · [Decisions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/f58bff9/src/encounters/decisions.ts) · [Action selection](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/f58bff9/src/rules/simulation.ts)

Each combination still needs runtime validation. Defer unresolved rules to the designer. Examples and cross-media translations are proposals. Sources for the design comparisons are linked in those sections.

MUTTS rules and Tag data by Chad Bearsmith. Adapted explanations, examples and calculations shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Edition 35, content 1.1.35. External works belong to their respective owners.

## Situational mechanics

Exclude Fatigue entirely in Crawl. Players may take [Unlucky] during progression. Reserve it for thematic choices when generating Builds. A new Reaction needs an identifiable event, the right participant and recipient, enough AP in that window and a worthwhile alternative if the event never happens. A triggered declaration and a successful effect are different checks. A pure Remove can be used without a match. A follow-up requiring success still needs an actual successful effect.

Use the [Build Review 07 examples](BUILD-REVIEW-07.md) to test event chains and opposition. An Enemy may respond from outside the target list when eligible. Apply the same declaration rules to both sides. Use the party's capabilities to select a possible encounter, then evaluate choices from battlefield information. Test companion Builds both together and one Zone apart. Preserve a way to inflict Damage and a way to survive when their conditional benefit is absent.

## Reviewing additional archetypes

The [Review 16.5 roster](BUILD-REVIEW-16.5.md) is approved. Keep all 64 starter plans and all 64 standard Enemy plans eligible. [Review 17](BUILD-REVIEW-17.md) examines the guardian draw and first-turn behavior separately. Preserve the generator recorded by each existing Journey. Give each proposed archetype an opening, an answer to pressure and a reason to change tactics. Show the player decision or counterplay those purchases create. Compare Tag structures after stripping away names, element, reach and rolled values. Test whether each paid Boon can affect a real roll and whether each signature Action and Reaction gets used in a legal encounter. Count fresh matchups separately from earned-party tests. Compare the same draft seeds and keep earlier earned parties fixed when measuring changes to Enemy generation.
