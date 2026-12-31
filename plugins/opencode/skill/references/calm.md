# CALM files as the source of a diagram

Read this when the user has an architecture in CALM, the Common Architecture Language Model of FINOS (<https://calm.finos.org/reference/>), or asks for one. A CALM file says what the architecture is. ArchTeller plays its flows as stories.

## Writing the CALM file

FINOS has a skill for that, and this document does not repeat it. ArchTeller reads the result.

- **By hand or with the user:** `calm init-ai -p claude`, from FINOS's command line tool (the package `@finos/calm-cli`), puts FINOS's `calm` skill into the repository (`-p` also takes `copilot`, `kiro`, `codex`, `bob` and `opencode`). It guides nodes, relationships, interfaces, controls, flows, patterns and timelines.
- **From code:** FINOS's architecture-discovery skill reads a repository and writes a first draft: <https://calm.finos.org/tutorials/build-a-calm-architecture/architecture-discovery-skill-tutorial>. It is a draft; go through it with someone who knows the system.
- Some of FINOS's guides still show the schema of release 1.3 and `protocol` on a relationship. In 1.4 the protocol is a field of the destination's interface. ArchTeller reads both.
- For the picture, two things matter beyond the rules of CALM: at least one flow, and `wire-type` in the metadata of the relationships (see "Types of wires").

## From a CALM file alone

`validate`, `build`, `export`, `verify` and `diff` take the CALM file where they take a spec (`fmt` does not: it would rewrite the file):

```bash
archteller validate shop.architecture.json
archteller build shop.architecture.json out/
```

| CALM | Diagram |
|---|---|
| node: `name`, `node-type`, `description` | card: title, line under it, text of its panel |
| `node-type` | icon and colour of the card, as in FINOS's CALM Hub; a database is a cylinder, data a document. An unknown type is grey, without an icon |
| `composed-of`, `deployed-in` | boundary around its parts |
| `connects`, `interacts` | wire; all relationships between two parts are one wire. The `description` is its label when it fits, and always its text |
| flow | story; a single flow becomes the steps of the diagram |
| transition | step; the description is its caption, and an answer right after its request joins it |
| `options` (a decision) | story with one step for each option (see below) |
| a node's `details.detailed-architecture` | page of its own, opened from the card (see below) |
| `interfaces`, `controls`, `adrs`, a flow's `requirement-url` | text and links beside the picture (see below) |

The build places the cards. Nothing else is needed.

- **A file without a flow or a decision is a picture at rest.** The page shows every part and its wires and has no player. **Details** lists the parts with their descriptions, and a click on a part opens its own text. Parts that no wire connects are drawn too. To get something that plays, put flow documents beside the file (see "Flows kept in files of their own"), add a flow to it, or write steps in a second file.
- Parts the flows do not use are drawn and dimmed. With several flows the page draws the wires of the chosen one; **None (all wires)** in the menu shows every part and wire at once, also the wires no flow uses.
- With more than 24 cards, or more than 8 that no flow uses, only the used parts are drawn, and a warning says how many are left out.
- **Give each connection a type** in its metadata, and the wires differ by type (see below).
- Schema versions 1.0 to 1.4 work; another release in `$schema` gets a warning, and the address is not opened.
- To edit the result by hand, `archteller export shop.architecture.json out/ --spec` writes the spec made from the file, and from a second file, as `out/spec.json`. It is a copy: a later change of the CALM file does not reach it, so prefer a second file. The pages of detailed architectures are not in it, and a different `spec.json` already in the folder is never overwritten.
- **Nothing is left out without a word.** A field of CALM that ArchTeller does not draw or show gets one warning, which names the field and its places. Keys that CALM does not define, and `metadata`, belong to the owner of the file and get none.
- Patterns and flow files are refused by name when they are passed alone: pass the architecture. For a history of versions, pass the timeline file (see below).

## Texts beside the picture

A click on a card opens its panel, with what the CALM file says about the part and what each of its connections is for. A click on a connection opens its own text. The **Details** button (key `d`) shows the rest: this step, this story, the whole architecture and its boundaries. A dot on the button means that the shown step has a text of its own.

| CALM | Where it shows |
|---|---|
| `description` of a relationship | label of the wire (up to 220 px) and its text; `label` under `links` in a second file wins |
| `interfaces` of a node | its panel, section Interfaces |
| `interfaces` that a `connects` names, `protocol` of CALM 1.3 | the wire: `Asks for a page (HTTPS :443)`; the destination's interface comes first |
| `controls` of the architecture, a node, a relationship or a flow | section Controls: the name and `description`, and each `requirement-url` as text |
| `requirement-url` of a flow | section Requirement, as text |
| `adrs` of the architecture | Details, section Decision records. An `http` or `https` address is a link that opens in a new tab; anything else is text |

- The build opens no address, and neither does the page on its own. `config`, `config-url` and `definition-url` stay in the CALM file, with a warning where they are left out.
- The picture runs from top to bottom, or from left to right when that gives clearer wires on one screen. `direction` in a second file fixes it.
- A label that finds no room is left off its wire, with a warning, and its text stays in the panels. For more labels write short ones in a second file.

**Interfaces hide the host.** `interfaces` in a second file decides how much of them a page shows:

| `"interfaces"` | Shows |
|---|---|
| `"ports"` (default) | protocol and port, such as `HTTPS :443`. Without the field in the second file, a warning names what is hidden |
| `"none"` | nothing |
| `"all"` | every field, the host too, but no user, password, query or fragment of an address |

A field whose name or value looks like a password, secret, token, key, user or credential never reaches the page, also with `"all"`. The warning names the field, not its value. Do not rely on it: keep secrets out of the CALM file.

**Read what the build lists.** A page is made to be shared, so the build ends with a line `On the page from the CALM file`, which names the interfaces, controls, records and facts it shows. Read it with the user before the page leaves the company.

## Decisions

A relationship of type `options` is a decision. It plays as a story after the flows, with one step for each option: its wires play in the order listed, and the parts that only the other options use are ghosted. A flow is not needed.

- The story's id is the `unique-id` of the relationship, its title the `description`. In a second file, name that id under `stories` to place it or give it a title. Its `steps` go by place, one for each option: `{ "title": "By post", "caption": "..." }`, or `{}` to keep the texts of the option.
- A sequence diagram and a timeline do not play decisions; a warning names them.
- For FINOS's tools the options in an architecture are the answers to a decision of its pattern: one when the pattern says `oneOf`. A file that lists more keeps the alternatives in sight, and CALM 1.4 allows it. `calm validate` 1.78.1 stops with an error of its own on an architecture with a decision unless it gets the pattern too (`-p`).

## The inside of a part

When a node has `details.detailed-architecture` with the path of another CALM architecture (from the folder of the file that names it), the build makes a page of it at `details/<id>/index.html` beside the main page, and the panel of the card links to it. That page links back.

- **Share the folder, not only `index.html`**, or the link has no page behind it.
- One without a flow is a picture at rest here as well. The `interfaces` setting of the second file holds for these pages too. Up to four pages go below each other.
- A web address is not opened. That, a missing file or a broken one is a warning; the picture is built without the link.
- `details.required-pattern` is named in the panel, as text.

## Metadata keys

ArchTeller reads these keys and no others. Any other key is left alone.

| Key in `metadata` of a node | On the page |
|---|---|
| `owner` | the panel, section Facts |
| `business-criticality` | the panel, section Facts |
| `data-classification` | the panel, section Facts |
| `technology` | under the title of the card, in place of the node type, which moves to the panel |
| `tier` | the floor of the part in the 3D view (see below) |

`wire-type` in the metadata of a relationship is the sixth (next section). The value is a text; `technology` and the first three may be a list of texts. A value of another type gets a warning and is left out.

**`tier` makes the floors.** When every part drawn has a `tier`, each tier is one floor, in the order the CALM file first names them, at most eight. When some have none, a warning says so and the build picks the floors. `floors` in a second file then only orders and titles them:

```json
"floors": [ { "tier": "channel", "title": "What people use" }, { "tier": "data", "title": "Stores" } ]
```

A part listed under `nodes` of another floor than that of its tier is an error: change the metadata, since the tier is a fact about the architecture.

## Types of wires

`wire-type` in the `metadata` of a relationship says what kind of connection it is. The wire takes the look of its type, and the legend names it:

```json
{ "unique-id": "orders-mail-queue", "metadata": { "wire-type": "event" },
  "relationship-type": { "connects": { "source": { "node": "orders" }, "destination": { "node": "mail-queue" } } } }
```

| `wire-type` | Use it for | Look |
|---|---|---|
| `sync` | a call that waits for its answer | grey, a thicker line |
| `async` | a call that does not wait | purple, dashes |
| `event` | a message through a queue or topic | amber, dots |
| `stream` | a continuous flow of data | teal, dash and dot |
| `data` | reading and writing a store | blue, a thick line |
| `batch` | a job on a schedule | pink, long dashes |

- Any other name works too, such as `"partner call"`: it gets a colour and a dash of its own. `edgeKinds` in a second file changes the look of any type, under its name.
- Metadata may also be a list of objects, as CALM allows; the first `wire-type` counts. A relationship without one is drawn as the plain grey wire.
- All relationships between two parts are one wire. When their types differ, the first one gives the look, and a note says so.
- Set `wire-type` on every `connects` whose kind you know. Take it from the code or the user; do not guess it from the names.
- The legend holds six entries. With more, write `legend` in a second file.

## A timeline: how a system changes

A CALM timeline lists versions of one architecture, its moments, in order. Pass the timeline file itself, as the architecture:

```bash
archteller build calm.timeline.json out/
```

`examples/46-calm-history` in the repository is a worked timeline. Each moment is one step. Every part of every moment is drawn in its place, so the eye finds what changed:

| In this moment | On the picture |
|---|---|
| A part that was not in the moment before | Appears, with the badge NEW (not in the first step) |
| A part whose name, type, description or boundary changed | Badge CHANGED |
| A part that is no longer there | Dimmed, with the badge GONE, in its step only |
| A part with another interface, control or detail | Badge CHANGED |
| A new wire between parts that were there | Badge NEW on the wire; CHANGED when what it says is new |
| A boundary that comes or goes | Fades in, or is not shown |
| A flow the moment adds or changes | One step after the moment's own, with all its moves |

- A moment's `details.detailed-architecture` is the path of a complete CALM architecture, from the timeline's folder. A web address is refused. A moment that names only a pattern is refused, since a pattern is not an architecture.
- The step's title is the moment's name. Its caption is the description, after `Now, since 2026-11-10.`, `From 2025-09-30.`, `Planned.` or `Planned, from 2027-01-01.`, as `current-moment` and `valid-from` say. A date that does not exist is left out, with a warning. Without `current-moment` nothing is called now or planned.
- **Alternatives.** In CALM 1.4 a moment names the one it follows as `predecessor`. Each moment is then compared with that one. What was not taken is told first, and the way to `current-moment` last. `decision-status` `proposed` and `rejected` say so in the caption and on the parts, with the badge PROPOSED or REJECTED, so nobody takes a proposal for what is there. `decision-reason` ends the caption, after `Why:`.
- A timeline needs no flow and no second file. Each moment keeps five seconds of tail after its last event.
- For your own titles, captions and colours, write a second file over the timeline (see below).
- It is not `"diagram": "timeline"`, which draws task bars on a time axis.

Limits:

- A card has one name, one type and one place on the page. The latest moment's name, type and description are shown in every step, and a part that moved stands in its latest boundary. Each kind of change gets one warning that names every part: those that were renamed, retyped or moved (a boundary that moved counts too).
- A boundary whose parts all stand in another boundary in the latest moment is not drawn. A warning says so.
- A badge on a wire that finds no room is left out, with a warning.
- A wire drawn in two directions is drawn in its latest direction, with a warning.
- A flow plays once, in the moment that adds or changes it. `"flows": []` in a second file plays none.
- Every part is drawn. A picture that is too large needs fewer moments.

## A second file for the presentation

Write one when the user wants shorter titles, a failure story, other colours or more than the CALM file says. It is a spec with `calm` in it, the path of the CALM file from its own folder, with `/` between folders:

```json
{
  "version": 1,
  "calm": "shop.architecture.json",
  "title": "An online shop",
  "kinds": { "queue": { "color": "#c084fc", "shape": "queue" } },
  "nodes": [ { "id": "payments", "watch": "Waits for another company." } ],
  "stories": [
    { "id": "place-an-order", "title": "An order", "steps": [
      { "transitions": [1, 2, 3], "title": "The order comes in" },
      { "transitions": [4, 5], "title": "The goods are kept",
        "chips": [ { "node": "stock", "text": "for 15 min", "at": "t4.end", "dur": 2 } ] },
      { "transitions": [6, 7, 8], "title": "The card is charged" },
      { "transitions": [9, 10], "title": "Written down, mail waiting" } ] },
    { "id": "provider-down", "title": "The card provider is down", "steps": [
      { "title": "No answer", "caption": "Payments waits and then stops.",
        "badges": { "card-provider": "failed" },
        "journeys": [ { "id": "ask", "kind": "request", "at": 0.3, "route": ["orders", "payments", "card-provider"], "fizzle": true } ] } ] }
  ]
}
```

Start from this one with `init calm my-shop.json`, which writes both files.

- **Structure stays in CALM.** `nodes`, `links` and `groups` here only touch entries the CALM file has, by their id, and never `group`, `ports`, `parent`, `from` or `to`. A new part or link belongs in the CALM file.
- **`stories`** names the flows to play, in this order. Without it all flows play. A story whose id is not a flow brings its own `steps`: CALM cannot say that something fails or happens only sometimes. One story alone is played as the steps of the diagram, without a menu, so its title is not shown.
- **`transitions`** in a step of a flow's story names moves by their `sequence-number`. The step takes their moves and descriptions; `title`, `caption`, chips and badges are yours. Their journeys are called `t1`, `t2` and so on, so a chip can start `"at": "t4.end"`. They play in the order written.
- **`steps`** in place of `stories` tells one story, for a CALM file without a flow. With exactly one flow they may name its `transitions` too.
- **`parts`**: `"all"` draws every part of a large architecture, `"used"` only those the stories use, also in a small one.
- **Kinds** have the name of the `node-type`; other characters than letters, digits, `-` and `_` become `-`, so `ai:agent` is `ai-agent`. The same holds for ids.
- Traffic is `request` and `answer`. Add kinds of your own under `traffic`.

### As a CALM decorator

The second file may also be a CALM decorator, for a team that keeps everything in CALM documents. `target` names the CALM file and `data` holds the rest, without `calm`:

```json
{
  "$schema": "https://calm.finos.org/release/1.4/meta/decorators.json",
  "unique-id": "shop-picture",
  "type": "archteller",
  "target": ["shop.architecture.json"],
  "applies-to": ["orders"],
  "data": { "version": 1, "title": "An online shop", "parts": "used" }
}
```

The page is the same from both forms. The form above this one is the main one: use a decorator only when the user asks for it. `applies-to` is optional in CALM 1.4 (required before) and has no effect here. `assets/archteller.decorator.schema.json` in the package describes it. `calm validate -p assets/archteller.decorator.schema.json -a <file>` checks `data` with it, but always ends with two errors of its own (`architecture-has-nodes-relationships` and `pattern-has-no-empty-properties`), because it takes the file for an architecture; use `archteller validate` for a yes or no.

### Over a timeline

`calm` may name a timeline too. The second file then gives the picture your own looks, and a moment its own title and caption:

```json
{
  "version": 1,
  "calm": "calm.timeline.json",
  "title": "How the shop grew",
  "kinds": { "service": { "color": "#22c55e" } },
  "nodes": [ { "id": "payments", "title": "Card payments" } ],
  "steps": [
    { "moment": "v2", "title": "Payments move out", "caption": "Cards are now charged by a service of their own." }
  ]
}
```

- **`steps`** changes the text of the moments it names, by their `unique-id`, and accepts only `moment`, `flow`, `title` and `caption`. With `flow`, the `unique-id` of a flow, it is the step that plays this flow after the moment. The other moments keep theirs. It cannot leave a moment out or change the order: that belongs in the timeline file.
- A caption you write replaces the whole caption, also its start, such as `Now, since 2026-11-10.`
- `title`, `kinds`, `edgeKinds`, `nodes`, `links`, `groups`, `pacing` and page settings such as `features` work as over an architecture. Name a wire by the id of any relationship that draws it, in any moment.
- **What comes, changes and goes stays in the CALM files.** Fields that show, hide or mark something in a step are refused here (`from`, `hidden`, `closed`, `ghost`, `badges` and the like), and so are `stories`, a list of flow files under `flows`, `parts`, `decorators`, `c4` and `"diagram": "sequence"`.

## Flows kept in files of their own

Some projects keep each flow in its own file, a document with `transitions` at the top. In CALM 1.4 such a document can name its architecture: `"architecture-url": "shop.architecture.json"`. **A flow document that lies in the folder of the architecture and names it is found and played**, without a second file, in the order of the file names. The build says which it found.

To choose and order them, or for documents without `architecture-url` or in another folder, list them in the second file by their path from its folder. Then only those play; nothing is copied:

```json
{
  "version": 1,
  "calm": "shop.architecture.json",
  "flows": ["place-an-order.flow.json", "refund.flow.json"]
}
```

- They play after the flows of the architecture, in this order, and work like any other flow: in `stories`, in `transitions` and as a sequence diagram.
- A web address in `architecture-url` is not opened. A listed document that names another file on this disk gets a warning. In one that names none, the relationship ids in its transitions tell: an `unknown relationship` error often means that the flow was listed beside the wrong architecture.
- A flow that is also written inside the architecture is refused as a duplicate. Keep it in one place.

## Flows as sequence diagrams

`examples/47-calm-sequence` in the repository is a worked one, with two flows in files of their own.

When the question is who calls whom and in what order, set `diagram` in the second file. The parts of a flow stand side by side, and each transition is a message:

```json
{
  "version": 1,
  "calm": "shop.architecture.json",
  "diagram": "sequence",
  "stories": [ { "id": "place-an-order", "steps": [
    { "transitions": [1, 2, 3], "title": "The order comes in" },
    { "transitions": [4, 5], "title": "The goods are kept" } ] } ],
  "links": [ { "id": "t4", "label": "keep the goods" }, { "id": "t5", "label": "kept" } ]
}
```

- **`stories`** names the flows to draw, by their ids; leave it out for all of them. Without `steps` a flow plays its own steps. **With several, the page has a story menu**, shows the messages of the chosen flow only, and all share the participants.
- **`links`** here name messages, not wires: `t4` is transition 4, and a second message with the same number is `t4-2`. With several flows on the page the id starts with that of the flow: `place-an-order-t4`. An answer is a message of its own, so `t4.end` is the moment the request has arrived.
- **Write short labels.** A description that is too long for its arrow is replaced by the number of the transition, and `validate` lists those messages. Two to four words are enough; the caption keeps the full text.
- Only messages that a step uses are drawn, so leave transitions out to shorten a long flow. `order` under `nodes` moves a participant.
- `frames`, `phases` and `activate` work as in any sequence diagram (`references/spec-schema.md`) and take the same ids, when the page draws one flow.
- Boundaries are not drawn; `parts` and `groups` are refused, and so is an entry, chip or badge for a part that no message reaches.

## What decorators say

A CALM decorator is a file of its own that says something about an architecture, such as that it was deployed. List those to show under `decorators` in the second file; none is searched for:

```json
{ "version": 1, "calm": "shop.architecture.json", "decorators": ["release.decorator.json", "tls-check.decorator.json"] }
```

| Decorator | On the page |
|---|---|
| `deployment` (FINOS's deployment standard) | badge on the parts it applies to: PENDING, IN PROGRESS, DEPLOYED, FAILED or ROLLED BACK, with the times and notes in the panel; the latest one wins |
| `control-evaluation` (FINOS's standard) | MET, NOT MET or N/A beside the control, when it was checked, and the findings when it is not met |
| any other type | its type and id in the panel of what it applies to |
| an evidence document | its id and the number of its files, never their paths |

A decorator that belongs to another architecture, or names a part that is not there, gets a warning. Addresses in it are not opened, and the address of a deployment is not shown.

## C4 levels

`"c4": true` in the second file draws the architecture as C4 levels: the system context, then the containers of each system, then the components of each container, and then each flow in one step. FINOS's C4 mapping standard decides what a part is, from its `node-type` and from what holds it.

- For other types, write a mapping file of that standard and name it: `"c4": "acme.c4-mapping.json"`. It may extend the default mapping or a file beside it; another address is refused.
- Containers that no system holds get one, named after the title. A part with no place on a level, such as a network, is not drawn, and a warning names it.
- The levels choose the steps and the parts, so `steps`, `stories` and `parts` are refused. The texts and looks of `nodes`, `links`, `groups` and `kinds` work.

## Patterns

A pattern says what an architecture must look like. ArchTeller never draws one: it is for checking. When the user has a pattern, or one is in the repository, check the architecture against it before you build, and stop when it fails:

```bash
calm validate -p <pattern> -a <architecture>
archteller build <architecture> out/
```

To start an architecture from a pattern, run `calm generate -p <pattern>`.

## What to check with whom

- `calm validate` checks the rules of CALM, and rules of an organisation belong in a CALM standard or pattern. Suggest running it first; ArchTeller does not replace it.
- `archteller validate` checks what is drawn. A problem in the CALM file is reported with that file's name and path; later messages name parts by their id, `$.nodes["payments"].title`.
- Names, descriptions, ports, controls, decision records and the documented metadata go into the page. Hosts do only with `"interfaces": "all"`. Read them, and the list the build prints, before the page is shared.
