# Build Review 36 · Flaw generation and design

**MUTTS Crawl 0.8.23 · Designer review · Proposed guide for the next generator**

Give each Flaw a job in the same combat plan as the Skills it funds. A player should be able to discover a useful response by watching what happens. A full Flaw Point budget proves the arithmetic. The next check is whether the weakness can actually cost its owner something.

**My recommendation** is to keep the current budgets and rules and replace the way weaknesses are chosen. Start with Basic Foes and the two personal Consequence problems below. Keep the standard, situational and Independent generators separate where their decisions differ. All examples here are isolated studies. The release and its saves are unchanged.

## 1. Where the live generator falls short

| Source | What the current playtest generates | Design consequence |
| --- | --- | --- |
| Starting player | Six 100 BP purchases, separate Universal pool, no personal Flaws | Keep this. The chosen character model never determines a weakness. |
| Standard Basic Foe | Seven patterns across 64 archetypes. One, two or three Flaws spending 100 FP. | The same pattern can land on a guard, healer or ambusher. No standard Flaw refers to a move the creature uses. |
| Standard higher tiers | One more typed Fracture per budget step, plus one remaining weakness. Every Fracture starts at 5 and grows from **any** successful incoming Damage. | A specific Damage type still has to land to exploit its accumulated Magnitude. Most of the budget buys broader coverage of one mechanic. |
| Situational Enemies | Ten role and tier combinations. Examples include Steam Crab’s environmental weakness and the two Puppeteers’ Summon and inheritance links. | Keep the causal links. Check the payoff separately. Summoning Gull can grow an Electric weakness against a party that has no Electric Damage. |
| Starting Independents | Eight partner archetypes. All 64 sampled bodies bought one 100 FP typed Amplify at Magnitude 19. | Different support roles share one weakness model. A companion the Enemy never attacks may receive its whole purchase for free in practice. |
| Reward Independents | In 768 controlled offers, 489 had one typed Amplify and 279 had two. Magnitudes ranged from 9 to 59. The generator avoids the owner's Attack types when it can. | The owner's Damage types are a poor predictor of what **enemies** will use against the companion. Test targeting and role before assigning FP. |
| Personal Consequences | Rattled spends 55 FP on Hinder for one lasting Action or Reaction. Initiative is the fallback. No BP are granted. | There is no link to the defeat. A named penalty can be ineffective or overlap another. See section 4. |

The older Bellwater generator has other weaknesses in its source. The current Journey builds standard Enemies through `src/rules/enemy.ts`. Counting sandbox logic would overstate live variety.

### How much of the system is used?

Crawl’s tests exercise all 22 Flaw modifiers. The current standard Enemy paths use four. Situational Enemies add four more. Across the reviewed paths, **8 of 22 modifiers and 5 of 34 Bane definitions** appear. The denominator includes reference and excluded definitions. This is a coverage measure, never a quota.

- **Standard modifiers** include [If Wounded], [Permanent], [N On Bane] and [N On Damage].
- **Situational additions** include [N When Summon], [N When Summon X], [Inherited] and [Inherited Only].
- **Banes observed** were [Amplify X], [Amplify Bane], [Hinder Initiative], [Amplify Environmental Bane] and the named-Skill form of [Hinder X].
- **Most promising omissions** are the difference between using a Skill and succeeding with it, positive and negative condition gates, specific incoming effects, and wound thresholds. Link these to different payoffs such as reduced healing, exposed defenses and weaker protection for an applied Boon.

## 2. What changed in combat?

I matched all **64 starting archetypes × 64 standard Basic Foe archetypes**. Each matchup used one seeded pair, rotating eight generated variants of each archetype. I simulated each fight twice with the same initial seed and decision policy. The control kept the same Skills and removed only the Enemy’s Flaws. That control is deliberately overfunded and exists only to measure the contribution of its Flaws.

| Result | Observed |
| --- | ---: |
| Matched pairs / combat runs | 4,096 / 8,192 |
| Player wins with the Enemy’s Flaws | 2,634 (64.3%) |
| Player wins with the same Enemy’s Flaws removed | 2,506 (61.2%) |
| Winner changed | 246 (6.0%) |
| Player gained / lost a win | 187 / 59 |
| Round count changed | 518 (12.6%) |
| At least one recorded outcome or action summary changed | 682 (16.7%) |
| No direct match in the player's printed kit | 680 (16.6%) |
| Only part of the FP budget had a direct match | 2,065 (50.4%) |
| The whole budget had a direct match | 1,351 (33.0%) |

**What a match means**

In 504 of 512 fresh Builds, the party had exactly one direct Attack Damage type. Random Damage weaknesses therefore miss often. A direct match credits Initiative automatically, [Amplify X] when a party Attack lists that Damage type, and [Amplify Bane] when the party carries a Bane Tag. It does not require the party to use it. Growth, wound gates, range and the opponent's response can change how much that match is worth. A [1 On Bane] Flaw at Magnitude 5 can still amplify its matching Damage type even if it never grows.

| Basic pattern | Pairs | No direct match | Whole budget matched | Summary changed | Winner changed |
| --- | ---: | ---: | ---: | ---: | ---: |
| Slow to Stir | 592 | 0 | 592 | 136 | 59 |
| Exposed Core | 552 | 499 | 53 | 25 | 6 |
| Thin Skin | 624 | 105 | 519 | 92 | 33 |
| Cracked Shell + Exposed Nerves | 592 | 76 | 53 | 76 | 20 |
| Late Start + Open Seam | 536 | 0 | 61 | 101 | 35 |
| Heavy Feet + Soft Spot + Brittle Spine | 568 | 0 | 1 | 129 | 43 |
| Hesitation + Splintering | 632 | 0 | 72 | 123 | 50 |

**Exposed Core is the clearest case.** In 499 of 552 fights the player's Attacks lacked the matching type. All 499 returned the same recorded summary with and without that Flaw. When the type did match, 25 of 53 summaries changed. Against Iron Anemone, Bell Jumper’s Radiant Attack turned a four-round loss into a three-round win. Keep strong elemental identities. Avoid making a blind draw of one type the only price of a standard foe’s entire Build.

**Hinder Initiative stays.** It changed who acted first in 188 of the 2,328 pairings containing it. It left ordinary Stamina and Skill Totals intact. Moving first does not guarantee a win. A legal change to the order or to an opponent's choice can be enough.

The summary compares the first actor, winner, round count, whether the player acted, whether the foe was hurt and the ordered lists of distinct Skills each side used. It omits exact rolls, Damage totals and repeated uses. In 16 of the 680 fights without a direct match the summary still changed. Removable Banes can affect legal Remove choices and AI priorities. Do not infer the cause of every divergence or call unchanged fights mechanically identical. The comparison uses one automated policy, no equipment and no Environmental Zones. It estimates neither a human win rate nor the frequency of an encounter in the generated world.

## 3. Why higher tiers feel repetitive

I generated eight examples of every standard Enemy archetype for every package, **6,144 Builds** in total. All spent their full earned and general budgets. None bound a Flaw to an owned Skill by name. The table groups packages sharing a budget. A pattern counts different combinations of Tag IDs and the number of Flaws, ignoring their names, order, numeric parameters and Damage substitutions.

| Package | FP | Flaws per Build | Patterns | FP in growing typed Fractures |
| --- | ---: | ---: | ---: | ---: |
| Basic Foe | 100 | 1–3 | 7 | No Fractures |
| Basic Elite | 250 | 2 | 3 | 180 (72%) |
| Basic Boss / Heroic Foe | 450 | 3 | 2 | 410 (91%) |
| Heroic Elite | 700 | 4 | 2 | 640 (91%) |
| Heroic Boss / Legendary Foe | 1,000 | 5 | 2 | 970 (97%) |
| Legendary Elite | 1,350 | 6 | 2 | 1,300 (96%) |
| Legendary Boss / Mythic Foe | 1,750 | 7 | 3 | 1,680 (96%) |
| Mythic Elite | 2,200 | 8 | 2 | 2,160 (98%) |
| Mythic Boss | 2,700 | 9 | 2 | 2,640 (98%) |

A Mythic Boss always buys eight 330 FP Fractures. Every one grows by 6 from the same incoming Damage event. Under the current recipes that produces 131 concrete lists in 512 samples, yet only two structures. Counting a change from Fire to Cold as a whole new combat plan would hide the repetition.

**Proposed progression.** Give the Basic Foe a weakness that can matter during its normal life. Let the Elite’s extra power open another response. A Boss can change its exposure when it switches phases. Higher tiers have room for weaknesses involving several distinct systems, including protection, recovery, positioning, Summons and replenishment. Price those relationships before filling the package. Reject filler even if the ledger balances. These are structural findings. I did not run fresh characters against higher tiers to estimate balance.

## 4. Personal Flaws need their own design rules

**Consequence after defeat.** Keep 55 FP, no BP award, no starting personal Flaws, no extra punishment for Flee and the existing treatment economy. The next offer should reflect something the player experienced. If the deciding hit was Electric, a lasting sensitivity to Electric Damage has a reason to exist. If a guard broke, a lasting hesitation on that guard can have a reason too. Ordinary unavoidable setbacks should leave a way to recover. A repeat defeat should not automatically make the same loss more likely.

Across 4,096 controlled draws against the 512 fresh Builds, all 4,096 targeted a named Skill. Of those, 937 named the owner’s only Attack and 1,050 named the owner's only Defend. Those are counts of Action and Reaction labels on the owner. Other forms of protection and companion actions may still exist. These are simulated draws, not the distribution of actual defeats.

### Two concrete issues

1. **A target can be legal and immune.** I applied the existing funded [Unerring] Tag to Ink Blot on Ink Smuggler, seed 1, first draft. Consequence seed 5 still offered [Hinder Ink Blot] 10. The net roll modifier was +12 before and +12 after. Test the actual modifier before proposing a new penalty. If [Unerring] is earned later, let the player benefit from that counter. Preserve existing accepted Flaws.
2. **Two copies can obscure the value of treatment.** I drew two Consequences for each of 512 fresh Builds. Both landed on one Skill 132 times. None of those 132 first reductions changed the current combined penalty. Equal Banes use the strongest Magnitude plus one per other active copy. That rule is working. The service previews the individual source, which can mislead a player about their next roll.

| Example on Kite Courier’s Tail Fin | Combined Hinder | Total cost paid so far | Remaining full removal cost |
| --- | ---: | ---: | ---: |
| Two sources, 10 and 10 | 11 | 0 | 1,100 |
| Weaken one, 9 and 10 | 11 | 50 | 1,050 |
| Weaken the other, 9 and 9 | 10 | 100 | 1,000 |
| Remove one remaining source | 9 | 600 | 500 |

**Recommended handling.** Prefer a different meaningful weakness on a later defeat. Keep stacking legal. Show the individual change, the effective penalty before and after, and remaining treatment cost. If only the price goes down, say so before payment. Never silently spend Wealth for a hidden result. Preserve the rare removal Reward and the expensive full cure. Keep Independent funding Flaws outside treatment.

Two legal 55 FP examples passed compilation, weakening and removal checks. **Jangled Nerves** [Flaw] – Magnitude 10 [Hinder Initiative] gives a general setback. **Aftershock** [Flaw] [5 On Electric] – Magnitude 5 [Amplify Electric] fits an electrical defeat where Electric threats recur. The first successful Electric Damage faces 5 extra degrees, and the next faces 10 before other modifiers. Its components cost 25 + 5 + 25 FP. Do not offer a type-based consequence if there is no plausible future source. Both starting Magnitudes can be weakened by one with the current 5 FP treatment step.

## 5. Proposed Flaw Design & Generation Guide

### Design the weakness alongside the advantage

Write down what the owner does well, what that strains or exposes, which event reveals the weakness, who can act on it and what the owner can still do afterward. The player should be able to learn the relationship through normal combat feedback. Keep Enemy sheets, hidden budgets and unseen moves private.

The designer’s Trunkling provides a useful pattern. Putting down roots makes staying in place powerful and makes losing position costly. The Minotaur shows how several linked purchases can express a change of behavior. In Crawl, take the same approach with a named move or a condition, and verify the actual combat consequence. Leave out Expertise and any weakness that needs a GM to decide when it matters.

**Chain Hound example.** A hound that lunges back at an attacker twists its collar. Its next guard is less reliable. A ranged character can avoid the lunge. A sturdy character can deliberately invite it to create a window. Its bite still works. This is the reason to choose the trigger, the affected Skill and the name together.

### Rules that carry forward

- Every Flaw has [Flaw], its modifiers, exactly one Bane and a Static Magnitude. Pay the printed costs, then 5 FP per point of Static Magnitude. Require a legal minimum of 5 unless a qualifying growth Tag permits less and N is at least 5. A condition with a negative cost leaves more FP for Magnitude, so the active penalty can be much larger. Check the first moment it actually applies.
- Give full FP credit only for meaningful drawbacks. A setup that benefits its owner more than it costs needs a different design. Reject effects with no source, no valid recipient, no opportunity before the fight ends, or complete cancellation by the starting kit.
- Leave the owner's core Skills usable at the opening. Hinder Initiative is always a valid Enemy design option. It changes who goes first without lowering ordinary Stamina. Independents do not roll their own Initiative.
- Keep growing Flaws at starting Magnitude 0–5 by default, including gated ones. A fixed vulnerability can start higher. Check growth after one, three and many events. A penalty that feeds on a miss and makes the next attempt harder is especially dangerous.
- Use one Flaw for the full budget when it carries the concept. Use several when they create distinct opportunities. Do not require two Flaws, a counter to every party or a different Damage weakness on every purchase.
- Every Enemy spends the full approved FP budget and earned BP. Each Independent’s funding stays with that body. No credit passes to the owner. An Independent must be able to do its job after several hits. Personal Consequences grant no BP.
- Preserve the distinction between use, success, failure and receipt. A successful resolution with zero Final Degrees qualifies for applicable events. Delivery and effect can have different timing. Check which entity actually received a Bane and who used the Skill. Check a failed declaration and a declined Reaction separately.
- Keep Static and temporary sources distinct. Test reductions, [Permanent], repeated Banes, scene resets, inherited copies and cleanup. [Permanent] protects the source from reduction in combat. Apply its actual restrictions, including incompatibility with Hinder Initiative. Do not introduce [Permanent] personal Flaws without checking town treatment separately.

### A generation procedure

1. **Build the combat plan first.** Read each actor's current purchases, use limits, ranges, shared AP, Summons, removal options, wound phases and Boon sources. Identify signature actions, fallback actions and the shortest plausible route to a win or a loss.
2. **Choose a consequence of that plan.** Examples include an opening created by a counterattack, a healing loop that changes past a wound threshold, armor that exposes the wearer during a phase, or a companion's protection that makes keeping it alive harder.
3. **Bind the actual source and recipient.** Generate eligible trigger and Bane pairs from real Skills and events. A counter has to be offered and used. A healing weakness needs a heal it can affect. A typed weakness needs a credible source. A growth event alone does not prove a payoff.
4. **Find several legal ways to pay the whole FP budget.** Use the compiler for costs and variable bindings. Validate each actor separately. Reject circular activation, impossible conditions, free points, duplicate references that add no meaningful cost and growth that disables the only playable route. If the budget does not fit, revisit the plan and its alternatives.
5. **Test both sides of the decision.** Play the Build with and without the candidate on identical seeds. Include a player who exploits the opening and one who ignores it. Check typical duration, failed turns, victory before the trigger, long fights, healing, removal, ally defeat and route changes. Measure the effect on the next relevant decision.
6. **Choose among the survivors.** Vary which ability creates pressure, who is exposed, when it starts, whether it can be cleared and how the owner responds. Favor less repeated combinations within a party or region when equally suitable. Keep the draw deterministic, name the relationship, then bind references to the final names and recheck them.
7. **Preserve player freedom.** Ordinary Enemies should have a recognizable weakness of their own. Avoid tailoring every weakness to the current player's best Attack. Use context to validate a situational encounter when a specific condition matters. Once a site has been generated, do not reroll its weakness when the player changes equipment, drafts a new Skill or drains a floor. Preserve old save histories.

### What makes a family worth using?

| Family | When to use it | What should fail review |
| --- | --- | --- |
| Typed exposure | A creature’s material, fighting style or environment establishes a plausible counter. Let occasional matchups be unusually good or bad. | The only weakness of an ordinary foe repeatedly requires an unrelated type the party lacks. |
| Tempo | A heavy stance, a slow wind-up or a late responder. | Hinder Initiative that only activates after combat order has been decided, or on a body with no Initiative roll. |
| Exposed guard | A counter, burst or support move makes a different defensive option less reliable. | Hinder on a Skill that is already immune, can never be used again or is the body's only meaningful purchase. |
| Recovery | Healing struggles after a damage threshold or after repeated exertion. | The penalty begins after the last realistic heal, or grows until recovery becomes pointless. |
| Boon or stance | A stance grants a benefit while another route becomes vulnerable. Removing the Boon or changing phase alters both sides. | A nonexistent Boon, a permanent condition that makes the gate trivial, or a circular activation dependency. |
| Summon or protection | A Summon exposes its owner, or a body bears a vulnerability while protecting another. | Inherited copies on the wrong owner, only one eligible body for an inheritance requirement, or no credible way to reach the exposed body. |
| Environment | A real hazard or benefit is present or can be reached. Moving clear or draining it can be earned counterplay. | A decorative terrain reference or an effect that never exists in the encounter. |
| Use, success and failure | Choose use for exertion, success for overcommitment, failure for a different vulnerability. | The effect makes its own future failures feed back into another penalty on the same roll. |

### Tag priorities

Use the 14 omitted modifiers selectively. First test [N When X], [N When X Success], [N On X], [If X], [If Not X], and the Over and Under wound thresholds. Then test [N On Boon], [N When Success], [N When Failure], [N When X Failure] and [If Not Wounded] against their actual event rates. Reserve [If Defeated] and [If Not Defeated] for bodies where crossing Defeat changes a real opportunity. A condition that is always true while the owner can act needs scrutiny.

For Banes, begin with [Reduce Recover], specific Hinder on a **different** Skill and conditional loss of a real defensive or Boon advantage. Consider [Amplify Remove Boon], targeted Reduce effects and [Reduce Environmental Boon] where the source exists. Check [Immobile], [Blind], [Misfortune X], [Recurring X], [Compel X], [Disable X], [Inactivate X] and [Erase X] individually before wider use. A permanent denial, AP drain or self-damage loop can erase a small Build. A Tag in the library does not establish that its Static version works through every runtime path. Keep Expertise, Fatigue, Control, Versatile, unqualified Compel and unimplemented narrative effects out of generation.

## 6. Worked designs and combat checks

Each line below compares a proposed 100 FP package against the released package on 64 fresh opponents. Every line uses a common initial seed for each pair. The same archetype uses the same opponent and seed on repeated revisions. **Active** counts fights where the studied weakness had positive, active Magnitude on a living foe at a decision point. **Follow-up** counts fights with a relevant Skill declaration while the weakness was already active. **Peak** is the largest observed active Magnitude. The secondary Initiative penalty, if present, is excluded from these three measurements.

| Enemy and proposed trigger | Active | Follow-up | Peak | Player wins, current → study |
| --- | ---: | ---: | ---: | ---: |
| Chain Hound · use Backlash | 50 | 43 | 20 | 34 → 34 |
| Spindle · successful heal | 34 | 10 | 24 | 45 → 44 |
| Spindle · use heal | 41 | 9 | 18 | 45 → 44 |
| Kiln · use Boil Over | 45 | 28 | 56 | 33 → 35 |
| Kiln · successful Boil Over | 36 | 22 | 15 | 33 → 36 |
| Molting · cross 50% wounded | 55 | 43 | 22 | 43 → 43 |
| Leech · successful Feed | 49 | 20 | 63 | 38 → 38 |
| Leech · use primary Attack | 62 | 50 | 101 | 38 → 43 |
| Leech · cross 60% wounded | 49 | 22 | 24 | 38 → 41 |

Follow-up is a proxy for opportunity. It does not establish that the roll or final result changed. A use-triggered effect can apply during that declaration before resolution. The follow-up count excludes that first use. The comparisons cover 576 paired tests, including repeated baselines. These are design probes, not win-rate targets. No recipe has been approved or integrated.

### Chain Hound · keep for the next pilot

- **Heavy Links** [Flaw] – Magnitude 8 [Hinder Initiative] · 45 FP
- **Twisted Collar** [Flaw] [5 When Backlash] – Magnitude 0 [Hinder Collar Twist] · 55 FP

Backlash is a close counterattack with six Charges in the studied example. Each use weakens a different Reaction. In seed 2858865328, Collar Twist starts at 40 + 12 from Iron Ruff. The effective Total becomes **52 → 47 → 37** at zero, one and three counterattacks. Its Fortune remains. Chain Bite and Backlash keep their accuracy. Check that the counter remains worth using against both a vulnerable target and a guarded one.

### Kiln · favor the success trigger

- **Cold Start** [Flaw] – Magnitude 8 [Hinder Initiative] · 45 FP
- **Warped Valve** [Flaw] [5 When Boil Over Success] [Permanent] – Magnitude 0 [Hinder Shut the Vent] · 55 FP

The initial design spent all 100 FP on [7 When Boil Over], [Permanent] and Hinder on the guard. It reached 56. The revision spends 25 + 25 + 5 on a success-triggered cost and moves the remaining 45 to starting order. A failed burst no longer weakens the guard. The close burst is still available. [Permanent] stops Shut the Vent from simply removing its own penalty. The observed peak of 15 is **not** a hard cap. Stress long fights before adoption.

### Molting · keep the phase, check cancellation

- **Tender Shell** [Flaw] [Over 50% Wounded] – Magnitude 22 [Amplify Bane] · 100 FP

The negative 50 FP modifier and 40 FP Bane leave 110 FP for Magnitude. In seed 3598498473, Hardened Core grants Reduce Bane 12 at the same threshold. The net change for an incoming Bane is **+10**, while the defensive Fortune remains. This is a meaningful counter only if a Bane can be delivered. Variation changes the Core’s gate. Reject an accidental cancellation or a phase with no matching source. A phase that grants both sides of the same modifier just to spend FP is a poor design.

### Leech · use a reversible threshold

- **Clotted Blood** [Flaw] [Over 60% Wounded] – Magnitude 24 [Reduce Recover] · 100 FP

At or above 60% of the Defeat Threshold, healing loses 24 Final Degrees before other modifiers. Below it, the penalty switches off. The cost is −60 + 40 + 120 FP. A player can concentrate Damage to push the Leech into the vulnerable phase. A strong Feed can pull it back out. The engine check crossed the boundary in both directions. The earlier 7-per-success and 6-per-Attack designs reached 63 and 101 respectively. Reject both for this role.

### Spindle · revise again

- **Fraying Spool** [Flaw] [12 When Wind the Bobbin Success] – Magnitude 0 [Reduce Recover] · 100 FP

The first successful heal weakens future healing. The idea suits a finite spool of thread, but only 10 of 64 fights produced a later heal while the weakness was active. Moving growth to use changes the first heal and still leaves little sustained interaction. Test a different outcome, such as an opening in Cross Threads after winding, before giving this relationship the entire budget.

### Flicker · an Independent needs its own test

- **Spent Wick** [Flaw] [7 When Guide the Flame Success] – Magnitude 5 [Reduce Recover] · 100 FP

The 35 FP trigger, 40 FP Bane and 25 FP base Magnitude spend Flicker’s full allowance. On Beacon Keeper seed 1035486403, draft 2, the recovery adjustment on Flicker moved from −5 to −12 following one qualifying success. The owner stayed at zero. Guide the Flame still performs its job. It matters only if Flicker is threatened and Tend the Light can reach it. This was an ownership and event probe. Require real companion-targeting and healing trials before accepting it as a funded design.

## 7. Proposed next step

**Start with the two personal Consequence checks and a small Enemy pilot.** Prevent newly ineffective targets and preview combined treatment results. Compare Chain Hound, Kiln, Leech, Molting and a revised Spindle against the same roster with multiple decision policies. Include a plain static vulnerability and an Initiative-only control. Preserve the player’s right to change their Build. Do not expand to all 64 Enemy archetypes until the candidate families keep their identity across variations and long fights.

Then validate Independent targeting, inheritance, AP ownership and continued usefulness. Extend the successful relationships to higher packages and grouped encounters. Check the interaction of specialties with Environmental Zones and drain states. Preserve existing Journeys, accepted Flaws and treatment history when a future generator is approved.

### Evidence and reproducibility

The release under review is [0.8.23 at 588ca6d](https://github.com/Chad-Bearsmith/MUTTS-Crawl/tree/588ca6d). Reproduction scripts live under `scripts/review36/` in the review bundle. See the included instructions for replay. The first survey rotates eight generated variants per archetype. Reward and Consequence probes deliberately request those outcomes to study their content. Their counts are not drop or defeat rates. The high-tier survey is structural. The five-Enemy pilot uses the existing Review 12 decision policy. The larger matrix uses the Review 16.5 fresh-character policy. All 48 focused regression tests passed.

- [Skill & Build Design Guide, revision 6](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/588ca6d/docs/BUILD-DESIGN.md) · whole-Build checks, the designer's example analysis, Flaws and Independents.
- [Enemy construction](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/588ca6d/src/rules/enemy.ts) · [situational encounters](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/588ca6d/src/encounters/situations.ts) · [Reward Independents](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/588ca6d/src/journey/prizes.ts) · [Consequences](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/588ca6d/src/rules/combat.ts) · [condition stacking](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/588ca6d/src/rules/conditions.ts).
- [MUTTS sources and adaptations](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/588ca6d/SOURCES.md) · [SRD and rulebook](https://github.com/Chad-Bearsmith/MUTTS-Companion/blob/20940721ed334145e467c201f1e524a335205665/docs/RULES.md) · [designer rulings](https://github.com/Chad-Bearsmith/MUTTS-Companion/blob/20940721ed334145e467c201f1e524a335205665/docs/RULES_REVIEW.md), especially R18, R22 and R26–28. Flaw Rules, Flaw Tags, Banes & Boons, Independent Skills and Death & Consequences are the rules basis. Prices and acquisition rules specific to Crawl follow the designer’s decisions. MUTTS rules and Tag data by Chad Bearsmith. Rules adaptations shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
