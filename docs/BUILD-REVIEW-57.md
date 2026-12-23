# Build Review 57 · Combat and Recovery decisions

**Approved for 0.8.34** · Reviewed against MUTTS Crawl 0.8.33. This update keeps the existing encounter rules, AP costs and Tags. The main behavior change is that every Activated Boon allowed to start on is preselected.

## What the player sees

| Decision | Interaction |
| --- | --- |
| Deployment | Choose the player Zone. Set each Detached Independent’s Zone or withdrawal separately. Eligible Boons have a checked row. Clear All and Select All affect the units being deployed. |
| Summon | Choose among legal Zones and starting Boons. Restrictions that require a Boon to start off still apply. A forced Summon starts off the field. |
| Activated Boons during a turn | Open More, choose the Skill and direction, then check the Boons to change. Confirm one activation cost for the selected group. Enabling and disabling are distinct actions. |
| Actions and Reactions | Select a Skill once per actor. Choose only the details that vary, including timing, targets, Damage, Ignore, Interpose, and payment. Pass remains separate. |
| Delayed Skills | Lock the targets and selections at declaration or defer both when permitted. The later selection uses the current battlefield. It retains the rolled result. |
| Remove | Select conditions on the actual recipients or skip. A single slot replaces the prior selection on that recipient. Named [Remove X] matches and [Automatic] keep their rules. |
| Movement and Equipment | Move contains movement only. More contains available special actions, including Give Equipment. Select the item, eligible recipient and payer. A sole recipient is visible in the confirmation. |
| Downtime | One Recovery control per Skill. The picker shows wounded recipients with Damage Value and Defeat Threshold. A limited roll requires confirmation. Unlimited Recovery keeps its existing coverage. |

**Interface convention.** Settings displays On or Off. Training and Remove use the ✓ character. Deployment, Summoning, Activated Boons and other multiple selections use the same ✓ when checked and the same – as Remove when clear. Targeting uses highlighted rows and selection text. The new controls use full clickable rows with native checkbox semantics for independent choices and radio semantics for exclusive choices. Long lists of mutually exclusive entries use a selector. Selection remains local until confirmation. Back from Remove retains the prior payment and timing choices.

## What changed in the 200 BP examples

| Case | Previously | Current review |
| --- | --- | --- |
| Split Coin Diver | 64 Boon combinations per Zone, 320 entries overall | Five player Zones and six independently checked Boons |
| Echo | 25 position pairs | Five player Zones and a separate five-Zone control |
| Round 4 against Quill Belltower | 40 Silver Disc variants, 12 Tideglass Buckler variants, Pass | Two Reaction Skills plus Pass. Payment and optional conditions follow the Skill. |
| Equipment in handover range | 34 item and payer entries | One Give Equipment command, 17 items and two legal payers |

The starting defaults are meaningful. In the Split Coin Diver example, selecting all six Boons gives Rowan a Defeat Threshold of 345 instead of 318. Restricted starting Boons remain off without spending AP, charges or other costs. Starting a fight with more defenses can change its outcome. This review does not estimate a new survival rate.

## Checks and scope

Type checking, formatting and the production build passed. Before the text marker revision, all 438 game tests passed. The full browser run passed 96 of 98 checks. The four-enemy import and wall movement checks timed out during that run and both passed when run sequentially with the original timeouts. The build retains the existing bundle size warning.

- After switching to text checkmarks, the build, type check, five focused game tests, four browser tests and 14 desktop and emulated touch flows passed. The 26 refreshed gallery captures also passed offline checks.
- All 320 original deployment commands were recovered from the new controls. A separate test exercises a 40-Boon Skill with two Independents and hidden selections.
- All 52 Reaction variants and Pass reproduced the same immediate combat state. The comparison used the original action sequence so the same round and event were reached.
- Five earned research characters exercised 280 groups containing 1,050 command appearances. Every distinct underlying command in those groups was reachable. These are repeated decision observations across the sample.
- Independent activation with more than one legal AP split is available. Tests cover one charge for several Boons, restricted starts, withdrawing, Summoning, invalid input, and historic positional choices.
- All seven adaptive palettes were checked. The lowest nominal text contrast for the tested rows was 5.90 to 1.
- The screenshot gallery uses 1,100 × 650 desktop and 844 × 390 emulated touch viewports. Ember Tide and Silver Spring are controlled test examples. The other scenes use the earned characters. Physical phones were outside this test.
- The normal deployment path no longer builds every starting subset. Manual Remove uses a second step. Some other controls still derive their legal values from enumerated engine commands, including target sets and Downtime groups. Old positional history can still require its original ordering. Current direct saves regenerate the menu from combat state.

The designer approved the interface with the existing text checkmarks. See the [player guide](GUIDE.md) for the controls.
