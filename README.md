# ArchTeller

An Agent Skill that turns a data-only spec into **one self-contained, offline HTML file** that plays a diagram as a story, step by step. ELK runs at build time; the browser runtime is vanilla JS + Web Animations, with no library and no network request.

Formerly **arch-storyboard**: see [Upgrade from arch-storyboard](#upgrade-from-arch-storyboard).

- Skill entry: [`SKILL.md`](SKILL.md)
- Spec schema: [`references/spec-schema.md`](references/spec-schema.md)
- Measured results: [`docs/RESULT.md`](docs/RESULT.md)
- Provider plugin packaging: [`plugins/README.md`](plugins/README.md)
- Tests and how to run them: [`tests/README.md`](tests/README.md)
- What changed: [`CHANGELOG.md`](CHANGELOG.md); open tasks: [`TODO.md`](TODO.md); current state and working rules: [`HANDOFF.md`](HANDOFF.md)
- All forty-one examples on one page: [`docs/gallery.html`](docs/gallery.html)

## What it draws

| Diagram | What the story shows | Example |
|---|---|---|
| Architecture | A system moving from its current to its target state, with NEW, CHANGED and UNCHANGED parts | [`01`](examples/01-monolith-to-services) to [`04`](examples/04-smart-city-agent), [`08`](examples/08-release-pipeline) |
| C4 levels | One system as context, containers and components in one picture: a step opens a box and zooms into it | [`41`](examples/41-agent-c4-levels), from a CALM file [`53`](examples/53-calm-c4) |
| Several stories | One system and a menu of requests: a normal one, one that runs at night, one that fails | [`44`](examples/44-shop-stories), [`55`](examples/55-nightly-data) |
| A CALM architecture | A file in [CALM](https://calm.finos.org/), the open architecture format of FINOS: each of its flows and decisions plays as a story | [`45`](examples/45-calm-shop), [`51`](examples/51-calm-clinic) |
| A CALM timeline | The versions of one CALM architecture, one step each: what arrives, changes and goes | [`46`](examples/46-calm-history), [`52`](examples/52-calm-branches) |
| Process or activity flow | Steps, decisions and labelled branches, and how the flow changes | [`05`](examples/05-refund-process-flow) |
| State machine | States and labelled transitions, left to right or top to bottom | [`06`](examples/06-order-state-machine) |
| Entity-relationship | Entities with typed fields and crow's-foot relationships, added step by step | [`11`](examples/11-shop-data-model) |
| Class | Classes and interfaces with attribute and method blocks and UML relationships, added step by step | [`12`](examples/12-payment-classes) |
| Swimlane | A process whose steps sit in named lanes (one per actor), with hand-offs between lanes | [`13`](examples/13-support-handoff) |
| Deployment | Nested boxes (region, cluster, zone) with components inside and links between them, up to three levels | [`14`](examples/14-deployment-regions), with stories [`54`](examples/54-lost-region) |
| Tree or mind map | One root and nested children, left to right, revealed level by level | [`15`](examples/15-product-areas) |
| Mind map | A tree with branches on both sides of the root | [`16`](examples/16-mind-map) |
| Sequence diagram | Participants, lifelines and messages in order, added step by step | [`07`](examples/07-checkout-sequence), [`09`](examples/09-retry-sequence), from CALM flows [`47`](examples/47-calm-sequence) |
| Timeline (Gantt-style) | Tasks as bars on a time axis with dependencies, added step by step | [`10`](examples/10-project-timeline), an incident [`56`](examples/56-incident-review) |

### In 3D

Architecture and deployment diagrams can have a 3D view: a stack of floors with the parts standing on them. Add `"features": ["3d"]` to the spec, or `--features 3d` to a build. Four examples have it, and their pages open in it:

![The 3D view playing: a data centre empties, floor by floor, while the cloud fills](examples/48-cloud-move/animation-3d.svg)

| Example | What it shows | Watch it |
|---|---|---|
| [`48-cloud-move`](examples/48-cloud-move) | A data centre empties while the cloud fills; made for the 3D view | [3D](examples/48-cloud-move/animation-3d.svg) |
| [`04-smart-city-agent`](examples/04-smart-city-agent) | An autonomous agent joins a smart city app | [3D](examples/04-smart-city-agent/animation-3d.svg) |
| [`14-deployment-regions`](examples/14-deployment-regions) | A second region is added for failover | [3D](examples/14-deployment-regions/animation-3d.svg), [flat](examples/14-deployment-regions/animation.svg) |
| [`46-calm-history`](examples/46-calm-history) | A library over four years, from a CALM timeline | [3D](examples/46-calm-history/animation-3d.svg) |

Run `npx archteller types` to list the types, and `npx archteller init <template> spec.json` to start from a worked example. The templates are `architecture`, `streaming`, `c4`, `flow`, `state`, `sequence`, `timeline`, `entity`, `class`, `swimlane`, `deployment`, `tree`, `mindmap`, `stories` and `calm`.

Every page has step dots, Back/Play/Next, a speed control, a loop switch, a caption per step, a checklist of what each step adds and a legend.

## Quick start

In a clone of this repository, with Node 22 or later (without a clone: [Use it from npm](#use-it-from-npm)):

```bash
npm install                                   # elkjs is used at build time only; it is not in the page
node scripts/validate.mjs examples/01-monolith-to-services/spec.json
node scripts/build.mjs   examples/01-monolith-to-services/spec.json out/
python3 scripts/verify.py examples/01-monolith-to-services/spec.json out/ --shots shots/   # optional
```

The built `out/index.html` works from `file://` with no network. `validate` and `build` name the failing JSON path and the fix, and exit 1 on a problem. `verify` opens the page in headless Chrome (Python 3 with Pillow, numpy and playwright), or in Firefox or WebKit with `--browser firefox|webkit`, writes `verify.json` and exits 1 when a hard gate fails; the gates are in [`references/quality-gates.md`](references/quality-gates.md). Tests: `npm test`; see [`tests/README.md`](tests/README.md).

## From a CALM file

CALM, the Common Architecture Language Model of FINOS, is an open format for describing an architecture as code. InfoQ lists it among the innovator topics of its [Software Architecture and Design Trends Report 2026](https://www.infoq.com/articles/architecture-trends-2026/).

An architecture that is already described in [CALM](https://calm.finos.org/) needs no spec. `validate`, `build`, `export`, `verify` and `diff` take the CALM file itself:

```bash
node scripts/build.mjs examples/45-calm-shop/shop.architecture.json out/
```

Its parts become cards with the icons and colours of FINOS's CALM Hub, its containers boundaries, and each of its flows and decisions a story; the build places everything. A file without a flow or decision becomes a still page: all parts, with their descriptions, and no player. Flow documents beside the file that name it are found and played.

For better titles, a story about a failure or other colours, write a small second file that names the CALM file in `calm`, as [`examples/45-calm-shop/spec.json`](examples/45-calm-shop/spec.json) does; the architecture itself stays in CALM. `"metadata": { "wire-type": "event" }` on a relationship gives its wire the look of that type (`sync`, `async`, `event`, `stream`, `data`, `batch` or a name of your own).

Descriptions label the wires. Ports, controls, decision records, owners and other documented facts stand in panels beside the picture, and the detailed architecture of a part opens as a page of its own. Hosts stay hidden unless you ask for them, and the build lists what reaches the page.

FINOS's [`calm` skill](https://calm.finos.org/) writes CALM files; ArchTeller draws them. Details: [`references/calm.md`](references/calm.md).

Three more settings of the second file: `"diagram": "sequence"` draws the flows as sequence diagrams, `"c4": true` draws the architecture as C4 levels, and `"decorators"` lists CALM decorators whose deployment status or control results the page shows. [`51-calm-clinic`](examples/51-calm-clinic) shows most of what a CALM file can say.

A [CALM timeline](references/calm.md) (a file with `moments`) builds the same way: each moment is one step, and the picture shows which parts arrive, change or go. Alternatives that were rejected or are only proposed are marked as such, and the flows of a moment play after it. A second file that names the timeline in `calm` gives it your own titles, captions and colours. It is not the Gantt-style timeline above.

## Examples

Each example shows something no other does, and together they use nearly every field of the spec; the numbers have gaps because repeated examples were removed. Each folder holds the spec, the built page (`index.html`, open it directly), the verifier result and a screenshot of every step in light and dark.

### Layered: architecture, process flows and state machines

| Example | What it shows | Size |
|---|---|---|
| [`examples/01-monolith-to-services`](examples/01-monolith-to-services) | The basic example: a monolith split into services behind a front door, one service per step | 8 nodes, 4 steps |
| [`examples/02-batch-to-streaming`](examples/02-batch-to-streaming) | A nightly batch gains an event stream and a live view, then the batch path is retired | 8 nodes, 4 steps |
| [`examples/03-building-access-policy`](examples/03-building-access-policy) | Building access with a policy loop: a cycle and a group that spans layers | 9 nodes, 4 steps |
| [`examples/04-smart-city-agent`](examples/04-smart-city-agent) | Adding an autonomous agent to a smart city app: groups, six steps, four traffic kinds; has the 3D view | 19 nodes, 6 steps |
| [`examples/05-refund-process-flow`](examples/05-refund-process-flow) | A process flow with decisions and labelled branches: manual review gains an automatic path | 8 nodes, 4 steps |
| [`examples/06-order-state-machine`](examples/06-order-state-machine) | A state machine drawn top to bottom, gaining a hold state and returns | 6 states, 3 steps |
| [`examples/08-release-pipeline`](examples/08-release-pipeline) | A release pipeline gains a canary stage: step-level `appear`, `source` links to code, a cloud shape and labelled links | 5 nodes, 3 steps |
| [`examples/35-data-platform`](examples/35-data-platform) | A wide layered diagram that opens at natural size and follows the packet: twenty nodes over seven columns | 20 nodes, 3 steps |
| [`examples/40-chat-agent`](examples/40-chat-agent) | Two scenarios in one OpenShift cluster: a cluster box around two namespace boxes, named checkpoints (Model → Tools if needed → Save → Reply), an optional parallel trace and dimmed unused paths | 9 nodes, 8 links, 2 steps |
| [`examples/39-download-states`](examples/39-download-states) | A state machine of eight states with two loops, a self-loop, a hand-ported pause/resume pair and a wide picture that opens at natural size | 8 nodes, 12 links, 3 steps |
| [`examples/41-agent-c4-levels`](examples/41-agent-c4-levels) | A support agent on three C4 levels: a closed system box opens into containers, then a zoom into the orchestrator shows its loop | 12 nodes, 4 steps |
| [`examples/42-agent-decision-loop`](examples/42-agent-decision-loop) | An agent's decision loop drawn twice, as a flow and as a state machine that moves with it, with a limit that hands over to a person | 12 nodes, 3 steps |
| [`examples/43-agent-token-hops`](examples/43-agent-token-hops) | A token passed on for a user: the agent swaps the user's token for its own, every hop checks it, and the shortcut is refused | 7 nodes, 4 steps |
| [`examples/44-shop-stories`](examples/44-shop-stories) | An online shop in four stories: an order, a refused card, the nightly check, and a card provider that is down. The build places the cards by itself | 12 nodes, 14 links, 18 steps |
| [`examples/55-nightly-data`](examples/55-nightly-data) | A **data pipeline** in three stories: a good night, a bad file whose rows are held back and repaired, and a load that stops halfway and runs again | 9 nodes, 9 links, 8 steps |
| [`examples/45-calm-shop`](examples/45-calm-shop) | An online shop from its CALM file: two flows, and a failure story from the second file | 11 nodes, 10 links, 8 steps |
| [`examples/46-calm-history`](examples/46-calm-history) | A library over four years, from a **CALM timeline**: parts arrive, change and go, one moment per step, in 3D and with typed wires | 4 moments |
| [`examples/51-calm-clinic`](examples/51-calm-clinic) | What a CALM file can say, on one page: interfaces, controls, decision records, owners, a **decision** with two options, the inside of a part, decorators, and a pattern to check it against | 7 parts, 6 links, 7 steps |
| [`examples/52-calm-branches`](examples/52-calm-branches) | A CALM timeline with **branches**: a rejected way, the chosen one and a proposal, with the flows of each moment | 4 moments, 7 steps |
| [`examples/53-calm-c4`](examples/53-calm-c4) | The shop of `45` as **C4 levels** from FINOS's C4 mapping, then its two flows | 11 nodes, 4 steps |
| [`examples/48-cloud-move`](examples/48-cloud-move) | Made for the **3D view**: four named floors and two boundaries, while a data centre empties and the cloud fills; retired parts are marked GONE | 11 nodes, 4 steps |
| [`examples/49-arabic-clinic`](examples/49-arabic-clinic) | A page in **Arabic** (`lang: "ar"`): the diagram, the buttons and the badges run from right to left; with the **voice** feature, which reads each step aloud | 5 nodes, 3 steps |
| [`examples/50-event-contracts`](examples/50-event-contracts) | Cards with **sections** (the events a service sends and hears), own arrow ends, and own colours for the light theme | 5 nodes, 3 steps |

### Sequence

| Example | What it shows | Size |
|---|---|---|
| [`examples/07-checkout-sequence`](examples/07-checkout-sequence) | A sequence diagram: a risk check is added before payment | 5 participants, 10 messages, 3 steps |
| [`examples/09-retry-sequence`](examples/09-retry-sequence) | A sequence with a `loop` and an `opt` frame, two phases, a self-message, and activation bars: a failed email is retried | 4 participants, 10 messages, 3 steps |
| [`examples/47-calm-sequence`](examples/47-calm-sequence) | Two **CALM flows** drawn as sequences on one page; each flow is kept in a file of its own, and chips mark the price and the payment | 6 participants, 15 messages, 7 steps |
| [`examples/57-arabic-checkout`](examples/57-arabic-checkout) | A **sequence in Arabic**: the shopper stands on the right, calls go left and replies come back | 5 participants, 10 messages, 3 steps |

### Timeline

| Example | What it shows | Size |
|---|---|---|
| [`examples/10-project-timeline`](examples/10-project-timeline) | A timeline: a project plan gains a docs workstream and a security review before launch | 6 tasks, 5 dependencies, 3 steps |
| [`examples/33-conference-plan`](examples/33-conference-plan) | A busy timeline: thirteen tasks in eight rows with twelve dependencies, hops kept apart | 13 tasks, 12 dependencies, 3 steps |
| [`examples/56-incident-review`](examples/56-incident-review) | An **incident** told as a timeline of ten-minute steps: what the shoppers saw, how long nobody knew, the repair, and what changes | 9 tasks, 6 dependencies, 4 steps |

### Entity-relationship

| Example | What it shows | Size |
|---|---|---|
| [`examples/11-shop-data-model`](examples/11-shop-data-model) | An entity-relationship diagram: a shop data model gains returns, then categories | 6 entities, 5 relationships, 3 steps |
| [`examples/37-retail-schema`](examples/37-retail-schema) | An entity model of wide tables (6–9 fields) with unique keys, an optional parent and a self-reference, that grows over three steps | 9 nodes, 3 steps |

### Class

| Example | What it shows | Size |
|---|---|---|
| [`examples/12-payment-classes`](examples/12-payment-classes) | A class diagram: an interface, a shared base class and an audit log, with inheritance, aggregation, composition and dependency | 7 classes, 6 relationships, 3 steps |
| [`examples/34-library-classes`](examples/34-library-classes) | A class diagram drawn left to right with an interface, an enum and a cycle of associations whose return links loop round the outside | 8 classes, 3 steps |

### Swimlane

| Example | What it shows | Size |
|---|---|---|
| [`examples/13-support-handoff`](examples/13-support-handoff) | A swimlane flow: a support ticket handed between customer, agent and specialist, with a yes/no decision | 3 lanes, 8 steps, 3 story steps |
| [`examples/31-pull-request-review`](examples/31-pull-request-review) | A swimlane with a rework loop: checks, review and a loop back when changes are requested | 4 lanes, 7 steps, 3 story steps |

### Deployment

| Example | What it shows | Size |
|---|---|---|
| [`examples/14-deployment-regions`](examples/14-deployment-regions) | A deployment view: an EU region, then a US region added for failover, with nested cluster and data boxes; has the 3D view | 6 boxes, 7 components, 3 steps |
| [`examples/54-lost-region`](examples/54-lost-region) | A deployment with **stories**: a normal day, a region that is lost, and the way back; boxes nested three levels deep (region, cluster, shop) | 6 boxes, 11 components, 7 steps |

### Tree and mind map

| Example | What it shows | Size |
|---|---|---|
| [`examples/15-product-areas`](examples/15-product-areas) | A tree: a product breaks into three areas, their features and then details, one level per step | 16 topics, 3 steps |
| [`examples/16-mind-map`](examples/16-mind-map) | A two-sided mind map: four workstreams around a launch goal, with their parts | 15 topics, 3 steps |
| [`examples/25-org-chart-tree`](examples/25-org-chart-tree) | A top-down tree (`direction: "DOWN"`) four levels deep: an org chart | 14 roles, 3 steps |

The first four are architecture stories, ordered from simplest to fullest. Start from the first one. Four have the [3D view](#in-3d). For CALM open `45`, `46`, `47` and `51` to `53`.

The pictures below play as you read: each is an animated SVG made by `export`.

![The basic example](examples/01-monolith-to-services/animation.svg)

![A process flow](examples/05-refund-process-flow/animation.svg)

![A sequence diagram](examples/07-checkout-sequence/animation.svg)

![A deployment view](examples/14-deployment-regions/animation.svg)

![A mind map](examples/16-mind-map/animation.svg)

## Watching the page

The picture fits the stage by default: it scales down so you see all of it, and text never renders below 12 px effective when the whole picture fits the 1280×720 stage. A larger picture opens at **natural size** — readable text, scrolled with wheel, trackpad or touch on both axes — and the always-visible **Fit** button (top right) switches to the scaled overview and back; `?fit` forces the overview.

While playing, the stage follows the moving packet on both axes. Scroll or drag yourself and the page stops following for the rest of the step (the next step re-arms it); with `prefers-reduced-motion` the page never auto-scrolls.

A crowded picture gets more room from the **Spread** button: the cards keep their size and move apart, in the flat diagram and in 3D, and **Compact** brings the picture back. Pages where a place has a meaning (sequence, timeline, swimlane and tree) do not have it.

Boundaries (group boxes) collapse: click a boundary's title row to fold it to a pill — its cards, chips and the wires between them hide, wires to cards outside are redrawn to the pill, and a `+N` shows how many cards folded — and click again to expand. Nested boundaries fold with their parent. Folding is page-only state: exports and verifier screenshots always show the expanded picture.

A story can also draw a boundary closed: in the steps a group lists in `closed` it is one solid box with a name and a type, and `"zoom": "group id"` on a step moves the camera into it. Click a closed box to open it and zoom in; click its title row to close it. The exports draw closed boxes too, and always show the whole picture. [`references/c4.md`](references/c4.md) uses this to tell the C4 levels of a system, AI agents included.

A page with several stories has a menu next to the title. The step buttons, the step list in the footer, Home, End and Loop follow the chosen story, and only its links are drawn; the parts it does not use stay in place, dimmed. Next on its last step opens the next story, Back on its first step the one before. A part that breaks shows a red FAILED badge until the end of its story.

Steps are controlled from the header: labelled step dots, Back/Play/Next, loop, voice (on pages that have it), speed and the seek slider in the footer; the caption and the checklist are announced to screen readers. On a touch screen, swipe the caption or the header left or right to change step.

| Key | Does |
|---|---|
| Left, Right | previous, next step (the other way round on a right-to-left page) |
| Home, End | first, last step (of the chosen story) |
| Space | play or pause |
| `r` | the route of the step in words |
| `d` | what the page says about the whole system (a page that has it, such as one from a CALM file) |
| `l` | loop on or off |
| `v` | voice on or off (a page with the `voice` feature) |
| `3` | 3D or flat diagram (a page with the `3d` feature) |
| `s` | Spread the parts apart, or back to the compact picture (architecture, flow, state, deployment, entity and class pages) |
| `t` | light or dark |
| Escape | close the side panel |

Click a card, or focus it and press Enter or Space, to open its panel: what the part does (`about`), what to watch for (`watch`), the cards it connects to, the steps it appears in and its `source`. Opening pauses a playing story. Close, Escape or a second press on the same card closes the panel, and the story resumes only if the panel paused it; pressing Play, Pause or a step button meanwhile keeps the story as the reader left it. Folded or hidden cards cannot be opened. The panel is page-only: the exports do not show it.

The **Route** button next to the seek bar opens the same panel with every move of the step in words and in order, such as "Customer → Shop API → Orders", with the chips in between. It follows the story while it plays, and each name opens its card. Screen readers read the same text after the caption.

A spec in Arabic, Persian, Hebrew or Urdu (`"lang": "ar"`, `"fa"`, `"he"`, `"ur"`) gives a page that runs from right to left: the flow, the cards, the time axis, the 3D floors, the buttons, the arrow keys and the exports. Only places are mirrored, never a letter. The buttons, the badges, and the headings and the key made from a CALM file are in the language of the page. `"dir": "ltr"` or `"rtl"` overrides the direction.

Optional page features are listed in the spec (`"features": ["voice"]`) or added for one build with `build spec.json out/ --features voice`. Voice reads each step aloud with a local voice of the page's `lang`, and is off until switched on; a page without the feature carries none of its code. `"3d"` adds a second, three-dimensional diagram (layered and deployment diagrams), and the page opens in it. It is a stack: the flow goes down through floors such as Channels, Services and Data, boundaries are boxes on the floors, and each part is a solid of its kind (server racks, database drums, queue pipes, screens, people, robots). Name the floors with `floors` in the spec, or let the build make them. The **2D view** button, key `3` or `?view=2d` shows the flat diagram. Exports show the flat one; `gif.py --view 3d` records the 3D one.

![The 3D diagram: a stack of floors with boxes on them](docs/images/3d-stack.png)

![The 3D diagram spread apart: a data centre empties while the cloud fills](docs/images/3d-spread.png)

A key pressed with Ctrl, Cmd or Alt is left to the browser. Use Tab to reach a step in the checklist, then Space or Enter to jump to it. The screen-reader outline identifies dimmed previews and collapsed boundaries and omits their hidden contents. With looping off, Play restarts a finished story from step 1.

| URL | Does |
|---|---|
| `?step=N` | opens at step N |
| `?story=ID&step=N` | opens a story at its step N |
| `?card=ID` | opens a card's panel, at the first step that uses the card or at the one `step` and `story` name |
| `?step=N&paused&t=3.2` | freezes step N at 3.2 s, for a repeatable screenshot |
| `?theme=light`, `?theme=dark` | fixes the theme |
| `?loop=0` | plays once, without the loop |
| `?fit` | opens the scaled overview of a large picture |
| `?spread` | opens with the parts spread apart |
| `?view=2d` | opens the flat diagram of a page that has the 3D one |
| `?story=none` | opens the whole picture without a story |
| `?step=N&cp=M` | opens step N at its Mth checkpoint |

## Light and dark

Pages follow the viewer's system theme and open light when there is none. The Dark/Light button switches, and `?theme=light` or `?theme=dark` in the URL fixes it. A spec's colours are written once, for dark; the build derives the light variants.

![The basic example, dark theme](examples/01-monolith-to-services/screenshots/dark/step-3.png)

## Shapes

A node is a card unless its kind or the node itself sets `shape`: `database`, `queue`, `device`, `document`, `cloud` (external system), `decision` or `terminal` (start, end or state). A shape is drawn inside the same box as a card, so layout hints work the same.

## Export

`python3 scripts/gif.py examples/05-refund-process-flow/index.html out.gif` writes an animated GIF of the whole loop in fit mode (the full diagram, `--fps 3`, `--width 800` by default, about 0.4 MB for a 60 s loop); every example folder carries one as `animation.gif`, made by `sh scripts/gifs-all.sh`. `--view 3d` records the 3D view, as in `48-cloud-move`; give it `--fps 12.5`, or the movement looks jerky. A GIF shows inline in chat; on GitHub and in documents an animated SVG (below) is smoother, sharper and much smaller, and a per-step SVG is better for slides. Screenshots in `screenshots/` are taken in fit mode too, so a wide diagram is whole.

`export` writes one standalone SVG per step for documents and slides, and PNG with `--png`. `--theme light|dark` picks the palette (dark unless told otherwise). Exporting a shorter story into the same folder removes the `step-N` files left from the longer one. A diagram with several stories gets one folder per story, named by its id; `--story ID` exports one of them, also with `--profile document`, and `gif.py --story ID` records one.

For a CALM file, `export --spec` also writes the spec made from it as `spec.json`, for editing by hand. It is a copy: a later change of the CALM file does not reach it.

`export --profile document` is for READMEs and docs: `diagram.svg` is the last step cropped to the picture with its title, caption and flow underneath, and `summary.md` lists every step's flow. Add `--animated` for `diagram-animated.svg`, one self-contained looping SVG (no script, so it plays as `![](diagram-animated.svg)` on GitHub; with reduced motion on it shows the final frame).

`export --view 3d` draws the 3D diagram of a spec with the 3D view, in all of these: the step files, the PNGs and the document profile. `export spec.json out/ --view 3d --profile document --animated` writes the animated 3D SVG. It is drawn by the code of the page, so it shows the same picture. (`--view` comes with the next release; 0.1.16 does not have it.) `node scripts/svgs-all.mjs` writes the ones in `examples/`.

`scripts/gif.py --max-kb N` keeps a GIF inside a size budget by lowering the frame rate, then the width.

## Use it from npm

The npm package ships a CLI, so no clone is needed (Node 22 or later):

```bash
npx archteller@0.1.16 init flow spec.json   # a worked spec to start from; `types` lists the templates
npx archteller@0.1.16 validate spec.json [--json] [--strict] [--root DIR]   # --strict fails on warnings; --root checks each `source` path
npx archteller@0.1.16 build spec.json out/ [--json] [--features 3d,voice]   # --json prints one verdict with the layout counts; --features adds page features for this build
npx archteller@0.1.16 fmt spec.json [--check]   # reading-order keys, two-space indent
npx archteller@0.1.16 diff old.json new.json [--full] [--json]   # nodes and links added, removed or changed; --full adds story and settings
npx archteller@0.1.16 types   # the diagram types and their init templates
npx archteller@0.1.16 verify spec.json out/ --shots shots/   # optional: Python 3 with Pillow, numpy, playwright, and Chrome; exits 1 when a gate fails
npx archteller@0.1.16 export spec.json svg/ [--png] [--theme light|dark] [--story ID] [--spec] [--profile document [--animated]]   # one standalone SVG per step (dark unless told otherwise); --png needs Python 3 with playwright and Chrome
```

For `diff`, exit 0 means unchanged, 1 means differences and 2 means an input or usage error. The other commands exit 0 on success, 1 on a problem in the spec or a failed gate, and 2 on wrong usage or a missing tool. `verify` and `export --png` use `python3` (or the interpreter named in `ARCHTELLER_PYTHON`) and the browser in `CHROME_PATH`, else an installed Chrome or Chromium, else Playwright's own Chromium.

## Upgrade from arch-storyboard

ArchTeller is the new name of arch-storyboard; the last release under the old name is 1.7.0. Specs and built pages need no change.

| | Before | Now |
|---|---|---|
| npm package and command | `arch-storyboard` | `archteller` |
| OpenCode package | `opencode-arch-storyboard` | `opencode-archteller` |
| Python for `verify` and `export --png` | `ARCH_STORYBOARD_PYTHON` | `ARCHTELLER_PYTHON` |

- **npm:** `npm uninstall arch-storyboard`, then `npm install --save-dev --save-exact archteller@0.1.16`. The old command and variable have no fallback, so change them in scripts and CI too.
- **Claude Code:** an install from this repository's marketplace moves by itself: after a marketplace update, the next session loads it as `archteller`. For a clean install under the new marketplace name, run `/plugin marketplace remove arch-storyboard` (this also uninstalls the old plugin), then the install line [below](#install-the-claude-code-plugin). The skill is now `/archteller:archteller`.
- **OpenCode:** change the package name in the `plugins` list of your configuration; the command is now `/archteller`.

The number went down from 1.7.0 to 0.1.12 on purpose: the project is still under development, and 1.x read as if it were stable. 0.1.12 was the twelfth release, and it and every later 0.1.x are newer than 1.7.0. Pin the exact version, because `^0.1.16` accepts every later 0.1.x, breaking changes included.

## Review a storyboard change

In this checkout, use the CLI to compare two specs before rebuilding.

```bash
node bin/archteller.mjs diff old.json new.json --full --json
```

The default comparison checks nodes and links by id plus the step count. It ignores JSON object key order. Add `--full` to include node and link ordering, changed fields in matching step positions, and top-level settings such as groups, phases, pacing or theme. Step numbers start at 1. Adding or removing a step changes the count and can shift later positions.

Use `--json` with either mode to read `different` and `changes` in CI. Invalid input yields an `error` instead.

## Install the Claude Code plugin

```text
/plugin install archteller --marketplace bassemZohdy/archteller
```

The plugin lives in `skills/archteller/` and holds only Markdown, JSON, PNG and text files: a `SKILL.md` and the reference docs. It runs the ArchTeller you installed and never downloads one, so install that once, with Node 22 or later: `npm install --global archteller`, or `npm install --save-dev archteller` in a project. [Its README](skills/archteller/README.md) says what it runs, and names the optional tools.

## Provider packages

This repository is the single source of truth. The provider wrappers live in `plugins/` and point back here; `node scripts/package-plugins.mjs` generates the committed copies from the root skill.

| Provider | Manifest | Resource |
|---|---|---|
| Pi | `package.json` → `pi.skills: ["./"]`, with the `pi-package` keyword | root `SKILL.md` |
| Claude Code | `.claude-plugin/marketplace.json` → `skills/archteller/` | Markdown-only plugin; it runs the `archteller` you installed from npm |
| OpenCode | `plugins/opencode/`, published on npm as `opencode-archteller`; `opencode.jsonc` loads it in this checkout | plugin registers `/archteller` and carries its own generated `skill/` copy, which the main `archteller` package does not |

Install and check commands are in [`plugins/README.md`](plugins/README.md). No provider manifest installs anything globally by itself.

## CI and releases

CI (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`:

| Job | Checks |
|---|---|
| `test` | the Node tests on Node 22 and 24 and on Windows, and that the generated plugin copies have not drifted; browser and PNG tests skip themselves here |
| `verify` | builds two examples, one of them from a CALM file, and a large fixture, and runs `scripts/verify.py` on them in Chrome |
| `browsers` | the same gates on six pages (one of them in Arabic), the 3D view and right-to-left text, in Firefox and in WebKit |
| `calm` | FINOS's `calm validate` on every CALM file of the examples |

A new version in `package.json` on `main` starts a release (`.github/workflows/release.yml`), and a version that has its tag already starts nothing. The maintainer approves both npm packages before anyone can install them. The steps are in [`HANDOFF.md`](HANDOFF.md#releasing). The Claude plugin needs no publishing: it installs from this repository.

## Licensing and dependencies

- MIT (`LICENSE`), author Bassem Reda Zohdy.
- `elkjs@0.12.2` is EPL-2.0. It is the package's one dependency and runs at build time only; it is **not** in the generated HTML.
- `assets/finos/` holds copies of FINOS's default C4 mapping and node-type icons and colours, under the Apache License 2.0, with FINOS's `LICENSE` and `NOTICE` and a `SOURCE.md` that says where each came from. A page from a CALM file carries the icons of the node types it draws.
- No D3, GSAP, CDN, framework or runtime layout library.

## Scope and limits

- Supported: architecture diagrams, process and activity flows, state machines, sequence, timeline, entity-relationship, class, swimlane, deployment and tree (mind map) diagrams, each as a stepped story; per-step SVG and PNG export, a document profile (still, flow summary, animated SVG) and an animated GIF of the whole loop (`scripts/gif.py`).
- Several stories on one diagram work for layered, deployment and sequence diagrams.
- From a CALM file come layered architecture diagrams, C4 levels, and sequence diagrams of its flows. Patterns are never drawn. The rules of CALM itself are checked by `calm validate`, not here.
- Out of scope: static diagrams, user stories, editor UIs, and video export.
- Sequence diagrams have messages, self-messages, alt/loop/opt frames and activation bars (`links[].activate`); no notes. About 12 messages fit on a page.
- A top-to-bottom diagram fits about four rows at 1280×720; a larger picture opens at natural size and scrolls, with the Fit button for the overview.
- Every example is verified in headless Chrome; six pages also in Firefox and in WebKit, the engine of Safari, on every push. Safari itself, and phones, are not tested. Free-form graphs beyond the examples are not claimed as verified.
- A spec is data, and the build treats it as untrusted: text is escaped, colours must be `#rrggbb` and kind names plain identifiers, so spec text cannot add markup or script to the page.
- Open tasks are in [`TODO.md`](TODO.md); finished work is in [`CHANGELOG.md`](CHANGELOG.md).
