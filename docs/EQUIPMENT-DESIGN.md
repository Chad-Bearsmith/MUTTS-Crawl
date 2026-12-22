# Equipment Design & Generation Guide

**MUTTS Crawl · Build Reviews 46 and 47 · Approved for 0.8.30**

Equipment gives a player a new decision they can try without committing a permanent Skill Reward. Start with a situation, an actor and the turn on which the purchase should pay off. Follow the [Skill & Build Design Guide](BUILD-DESIGN.md) and the [rules sources](../SOURCES.md) for Wealth & Rewards, Independent Skills, Skill Costs, Trigger Events and Recovery. The designer's Review 46 rulings govern fixed Independent purchases and difficulty.

## 1 · Choose a tactical purpose

| Job | A useful purchase | What to check |
| --- | --- | --- |
| Reinforce a core move | A Cold Lens for the wielder of a Cold Attack | The wielder has that Damage option and can actually select it. Another party member's Attack does not qualify. |
| Cover a gap | A free Defend with movement, or a reaction to a failed Stamina roll | The event can occur, the responder is in range and there is a reason to use it instead of saving the AP. |
| Change the plan | A Fan to reach another target, a Bomb to hit a Zone, or a tool that strips a Boon | The secondary choice matters in a real encounter. Keep some tools independent of the owner's usual Damage type. |
| Buy time | A limited tonic that heals and cleanses, moves, hides or grants protection | It heals a wounded legal target during Downtime. The player can decline optional removal. Never count combat-only extras as additional Downtime actions. |
| Create a sequence | Tide Guard earns Undertow, then Return Tide spends it | Both halves are individually funded, the shield can respond to an incoming Attack and the return has a legal target. |
| Add a party member | An Independent that responds to the owner's school or spends its own AP | Show the exact fixed Skill and Flaws before purchase. A combat trigger or a useful independent Action must justify bringing it. |

Choose the smallest number of Skills that delivers the concept. Multiple Damage Tags can provide alternatives on a single Attack. Add a second Attack only when it changes the player's decisions. Support can improve Defend, Bolster, Recover, Remove, Stamina or another function that matters to the Build. Avoid doubling a Passive the player already maintains when a complementary effect fits.

## 2 · Construct a legal purchase

| Form | Ownership Tags | Progression and resale |
| --- | --- | --- |
| Ordinary Action, Reaction or Passive | [Transferable] and ordinary [No Improvement] | Transferable as one item. The same owner cannot hold duplicate names. |
| Limited equipment | Ordinary pair plus [N Uses] | Keep remaining Uses through transfers and saves. The final use consumes the item. |
| Linked item | Primary uses the ordinary pair. Each companion Skill uses [Attached To X] and ordinary [No Improvement]. | Purchase, transfer and sell the entire set together. Show the abilities and remaining resources separately. |
| Purchased Independent body | [Independent] and its own [No Improvement], plus any legal body Tags | Sell the whole Independent. No [Transferable] or ordinary [No Improvement] on the body. |
| Purchased Independent's own Skills | Ordinary [No Improvement] on every personal Skill | No separate sale, transfer, Shared copies, new Skills, Training, Improvement, Tag Rewards or Fusion. Its Flaws fund only its personal kit. |
| Starting or earned Independent | Normal Independent rules | Keep normal advancement, eligible Shared Skills, new Skill Rewards and transfers. |

The two [No Improvement] definitions have different library IDs. Use `reward-independent.no-improvement` on the purchased body and `reward-restriction.no-improvement` on its Skills. Check IDs when identifying the body. Preserve inherited Flaws under their usual rules.

Recompile the complete binding set at the purchase's actual BP. The ordinary pair costs 20 − 25 BP. Converting a legal ordinary Skill at the same BP therefore adds 5 to its Skill Total or 1 to its Static Magnitude. Preserve costs, ranges, conditions and the original treatment of uncredited Restrictions. A positive roll alone is insufficient. Check the chance of useful Degrees, restrictions on timing and targets, Charge count and competing actions.

A 100 BP linked tool can spend 60 on a shield and 40 on a response. A different design can spend 75 on a lance and 25 on a Passive that enhances the same school. Charge twice each part's progressive Learning Cost, then sum. These examples both cost 200 Wealth. Avoid splitting higher budgets solely to evade the increase in Learning Cost above 100 BP.

Charge once for a purchased Independent's body. Its own Flaws cover its signature Skill, up to the body's BP. No extra Wealth or owner FP is credited for those Flaws. Resale pays 25% of list value rounded up after prorating remaining Uses. A 125 BP Independent costs 450 Wealth and sells for 113.

**Durable Equipment Fusion.** Use the same owner’s secured transferable roots only. A part with [N Uses] disqualifies its whole set. Consume the sacrificed set together. Keep the primary’s support pieces unchanged. Only the primary main Skill receives the BP increase and optional Upgrade. Protect ownership Tags and the linked effects. Use the [approved Fusion fee and resale calculation](BUILD-REVIEW-47.md#fusion).

## 3 · Decide whether the Skill can travel

1. **Check scope.** Choose a legal Crawl Action, Reaction or Passive. Use the dedicated constructor for Independent bodies and Flaws. Keep Universal Skills innate to the character. Exclude Expertise, Fatigue, Stunting, Control, Versatile and legacy Compel from new stock. Use [Compel X] for new designs.
2. **Trace every dependency.** Bind a trigger to an event that can happen. Check actor, target, range, AP, opposing timing and wound gates. A named resource requires a producer. Prove that a weapon can pay its own costs or attach the producer. Never remove an inconvenient Tag to make the budget work.
3. **Check the recipient.** The same Skill may work on one holder and fail on another. Shared purchases require a regular Independent. A fixed Independent cannot fill that role. Keep owner-dependent Skills out of standalone random draws unless the requirements can be checked after transfer or sale.
4. **Respect lifetime.** Charges reset on the prescribed schedule. Uses are permanent. [No Reset] remains a distinct lifetime mechanic. Test depletion and resale before adding a design that depends on it.
5. **Name the result.** Distinguish region, role and school where helpful. A new name, budget or sprite does not establish a new tactical purpose. Use approved forms only.

The audit lists all 221 Tag IDs. A candidate classification means the Tag can be considered in its correct context. Only the observed column reports sampled generation. The starter conversion test checks the original owner context. It does not put all 376 Skills into the shop pool.

## 4 · Stock a town

Freeze the buyer's permanent Skills, owned names and BP, and personal Skill names used for collision avoidance at Journey creation and each completed dungeon. Keep town seeds distinct. Every town refreshes once per completion, including towns the player has yet to visit. Keep the wallet out of selection. Resting, shopping, moving gear, using the final dose, reloading, fighting and leaving early cannot change the shelf.

Start with the following base rolls. Above 150 BP, apply the [higher-budget draws](BUILD-REVIEW-47.md#equipment) through 300 BP. Freeze the town band at restock and the dungeon budget at entry. Continue pricing each purchase individually.

| Slot | BP | Wealth | Role |
| --- | --- | --- | --- |
| Charm | 50 / 75 / 100 | 100 / 150 / 200 | Passive reinforcement, conditional protection or a countermeasure |
| Tonic | 10 / 25 / 50 | 20 / 50 / 100 | Five Uses of Recovery with a secondary decision |
| Tool | 100 / 125 / 150 | 200 / 450 / 700 | An independent tactic, a linked pair or a purchased Independent |

Preserve the existing special Unweave draw and its 100 BP price. The Market gives charms and tonics a 42% chance to try the expanded pool. Other tool rolls reserve the first 12 percentage points for Independents and the next 16 for linked sets when the budget is 100 BP or above 150 BP. Expanded designs are considered up to the 60% mark. These are attempt weights. Eligibility, accessory fit and ownership change the final rates.

Pick the tool before finalizing the charm. Protect the elemental Signet or role-specific charm against losing its only matching Skill. Prefer an unowned option to an equal or weaker repeat, using up to eight baseline redraws and an expanded fallback. Retain a stronger familiar copy for exchange when another unowned option remains at or below its price. If every compatible option is owned, the shelf can still show a duplicate. Preserve the current dungeon trader, treasure and loot rules.

## 5 · Difficulty and verification

Use the five highest eligible BP investments. Include the owner's permanent Skills, regular Independent bodies once each, their separately owned permanent Skills, and combined Health plus Stamina as a single candidate. Ignore Flaws, Uses, every item of Equipment including attachments on any holder, purchased Independent bodies and their entire kits. Count no inherited copies. Keep the score hidden. The existing thresholds apply to future generation. Existing encounters keep their drawn budgets.

Before approving a new recipe, inspect its ordered Tags, check transfer and resale, test the intended trigger with and without prerequisites, and resume a saved purchase. Test across all 64 starters and at each intended BP. Count actual binding combinations separately from names. Review unowned affordable choices, repeated structures and idle signatures. See the [Review 46 results](BUILD-REVIEW-46.md) and [reproduction scripts](../scripts/review46/README.md).
