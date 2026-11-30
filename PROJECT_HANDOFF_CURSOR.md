# Game Production Handoff --- Cursor AI

> **Purpose:** This document is a working handoff for continuing game
> development in Cursor. It consolidates decisions and production
> guidance explicitly present in the conversation.
>
> **Important:** This is not a replacement for the complete approved
> GDD/TDD. Where the exact text of an approved section is not available
> in this conversation extract, this document records its approval
> status but does not invent its contents. Treat unresolved items as
> open.

## 1. Project overview

-   **Working title:** *The Forsaken Cathedral* --- this title appeared
    in the production proposal but has not been explicitly confirmed by
    the user.
-   **Current stage:** Pre-production is substantially complete;
    transition to implementation planning and project setup is proposed.
-   **Engine / language:** Godot 4.x and typed GDScript were assumed in
    the production proposal. Confirm the exact Godot version before
    creating the project.
-   **Target platform:** Windows was used as the initial development
    target in the proposal.
-   **Initial performance target:** 60 FPS (approved in TDD Section 9).
-   **Player count:** 1--4 players (approved in TDD Section 5).
-   **Online multiplayer:** Future scope; its architecture is documented
    separately in Section 14 below, but implementation should not be
    pulled into the first local prototype without an explicit scope
    decision.

## 2. Working rules for Cursor

Cursor and contributors must follow these rules:

1.  Treat approved TDD decisions as requirements, not suggestions.
2.  Do not modify approved sections or silently reinterpret them.
3.  Do not invent values for decisions marked **OPEN**, **DEFERRED**, or
    unspecified.
4.  If implementation requires an unresolved decision, stop and ask for
    clarification, or isolate the choice behind a clearly documented
    interface/configuration point.
5.  Keep gameplay rules in the domain layer; UI code must not become the
    authority for game rules or mutate authoritative results directly.
6.  Use typed GDScript and automated tests.
7.  Make small, reviewable changes. Do not implement multiple unrelated
    systems in one change.
8.  Add or update tests with each gameplay/system change.
9.  Preserve project documentation and update it when behavior changes
    are approved.
10. Before changing architecture, explain the impact and request
    approval.

### Suggested first prompt for Cursor

> Read `PROJECT_HANDOFF.md` completely before making changes. First
> inspect the repository and report its current state. Do not create or
> modify files yet. Identify which approved requirements are actionable,
> which source documents are missing, and which decisions remain open.
> Do not infer missing TDD content. Propose a small first implementation
> milestone and list the files you expect to create or modify.

## 3. TDD approval status

The conversation records approval of Sections 1--13, with Section 14
developed extensively but not explicitly approved as a final section.

  -----------------------------------------------------------------------
  TDD section             Subject                 Status captured
  ----------------------- ----------------------- -----------------------
  1                       Earlier approved        Approved; exact text
                          section                 not reproduced here

  2                       Earlier approved        Approved; exact text
                          section                 not reproduced here

  3                       System Architecture     Approved as written

  4                       Project Structure       Approved as written

  5                       Game Session Management Approved as revised

  6                       Combat Engine           Approved as revised;
                                                  explicitly deferred
                                                  decisions preserved

  7                       Cooperative Location    Approved as revised;
                          Selection               open implementation
                                                  details preserved

  8                       Screens and Navigation  Approved as revised;
                                                  open implementation
                                                  details preserved

  9                       Environment and         Approved as v0.4
                          Rendering               

  10                      Data Architecture       Approved as v0.3

  11                      Save System and Best    Approved as v0.4
                          Scores                  

  12                      UI Architecture         Approved as v0.4

  13                      Testing and QA          Approved as v0.5

  14                      Future Online           Detailed decisions
                          Multiplayer             recorded below; final
                                                  approval not captured
  -----------------------------------------------------------------------

**Source-document requirement:** Obtain the complete approved TDD
(especially Sections 1--13) before implementing details that are not
explicitly captured in this handoff. This handoff is not sufficient to
reconstruct their full requirements.

## 4. Confirmed decisions captured by section

### 4.1 Section 5 --- Game Session Management

-   Supported player count: **1--4 players**.
-   Initial host assignment: **first registered player**.
-   Roster changes: **locked for the campaign**.

### 4.2 Section 6 --- Combat Engine

**Player-side decisions** - Locked queues: **permanent**. - Player Turn
Order confirmation: **host**. - Turn-order frequency: **each**. -
Invalidated actions: **fallback**.

**Opponent decisions** - Dice pool: **variable**. - Primary Action die:
**first**. - Card targeting: **random**. - Execution order:
**primary-first**. - Unused dice: **opponent-specific**. - Preparation
visibility: **visible**.

**Gameplay decisions** - Action tiers: **per-action**. - Encounter
victory: **all**. - Encounter defeat: **defer**. - Campaign consequence:
**ends**. - Simultaneous victory/defeat precedence: **victory**.

**Explicitly unresolved** - Victory/defeat details and tier thresholds
were explicitly kept open during earlier revisions. The later decisions
resolve the listed encounter victory/defeat policy labels but do not
provide numeric tier thresholds or other unspecified implementation
details. - Any implementation detail not stated above remains open. Do
not invent formulas, timing, UI behavior, or edge-case policy.

### 4.3 Section 7 --- Cooperative Location Selection

-   Submitted vote changes: **immutable**.
-   Voting visibility: **public**.
-   Unique winner confirmation: **automatic**.
-   Other implementation details remain open.

### 4.4 Section 8 --- Screens and Navigation

**Dialogue and results** - Dialogue presentation: **overlay**. -
Pre-encounter dialogue: **per-location**. - Standard encounter victory
presentation: **overlay**. - Post-combat presentation order:
**dialogue-first**.

**Character selection and control** - Duplicate character/class
selection: **allowed**. - Between-encounter character changes:
**locked**. - Dialogue skipping: **host**. - Campaign ending
presentation: **dedicated**.

Other screen and navigation decisions remain open.

### 4.5 Section 9 --- Environment and Rendering (v0.4)

-   Parallax baseline: **three**.
-   Cinematic camera triggers: **high-tier**.
-   Duplicate character differentiation: **palette**.
-   Prototype frame-rate target: **60 FPS**.
-   Palette assignment: **automatic**.
-   Combatant positioning: **right-left**.
-   Cinematic accessibility: **reduced**.
-   Graphics quality settings: **presets**.
-   Other rendering implementation details remain open.

### 4.6 Section 10 --- Data Architecture (v0.3)

-   Static definitions: **resources**.
-   Definition identifiers: **numeric**.
-   Runtime state: **typed**.
-   Invalid static data handling: **block**.
-   Numeric ID uniqueness: **category**.
-   Runtime instance IDs: **numeric**.
-   Typed runtime state base class: **RefCounted**.
-   Serialized state representation: **JSON**.
-   Other data architecture decisions remain open.

### 4.7 Section 11 --- Save System and Best Scores (v0.4)

-   Campaign saving: **yes**.
-   Save trigger: **automatic**.
-   Save checkpoints: **encounter**.
-   Save slots: **multiple**.
-   Automatic save checkpoint: **after-results**.
-   Initial campaign save: **no**.
-   Completed campaign slots: **free**.
-   Best-score eligibility: **all**.
-   Scoring model: **progress**.
-   Leaderboard organization: **combined**.
-   Save-slot limit: **3**.
-   Manual saving: **no**.
-   Other save-system and scoring details remain open.

### 4.8 Section 12 --- UI Architecture (v0.4)

-   Screen navigation: **central**.
-   Overlay management: **central**.
-   UI state updates: **signals**.
-   Shared-screen input: **shared**.
-   Active-player switching: **automatic**.
-   Action queue reordering: **both**.
-   Vote tally visibility: **live**.
-   Overlay behavior: **single**.
-   Automatic player sequence: **registration**.
-   Dialogue progression: **manual**.
-   New modal request handling: **queue**.
-   UI reference resolution: **1080**.
-   Other UI architecture details remain open.

### 4.9 Section 13 --- Testing and QA (v0.5)

-   Testing framework: **GUT**.
-   Testing approach: **hybrid**.
-   Continuous integration: **GitHub**.
-   Coverage policy: **critical**.
-   Merge policy: **required**.
-   CI runner: **Linux**.
-   Save-test storage isolation: **temporary**.
-   Release-blocking defects: **critical**.
-   CI branch scope: **all**.
-   Temporary save-test cleanup: **always**.
-   Windows build verification: **manual**.
-   Critical defect fix verification: **tests**.
-   Test organization: **separate**.
-   Deterministic fixtures: **fixed**.
-   Windows release smoke test: **basic**.
-   CI test reports: **CI**.
-   Other testing and QA details remain open.

## 5. Section 14 --- Future Online Multiplayer

Section 14 was developed through many rounds of decisions. The following
list preserves the user's explicit choices. It is a planning baseline,
not evidence that Section 14 received final approval.

### 5.1 Core multiplayer model

-   Hosting model: **both**.
-   State synchronization: **hybrid**.
-   Online combat planning: **concurrent**.
-   Online save ownership: **host**.
-   Campaign host vs network host: **separate**.
-   Concurrent planning completion: **all**.
-   Player disconnection: **pause**.
-   Online campaign resume: **original**.
-   Reconnect synchronization: **snapshot**.
-   Progression resumption: **automatic**.
-   Planning visibility: **status**.
-   Turn-order confirmation timing: **after**.
-   Joining policy: **setup**.
-   Duplicate command handling: **idempotent**.
-   Locked queue visibility: **locked**.
-   Reconnect identity: **token**.

### 5.2 Command identity and conflict handling

-   Command ID scope: **player**.
-   Command ID payload conflict: **reject**.
-   Reconnect credential lifetime: **campaign**.
-   Original network-host loss: **wait**.
-   Reconnect credential storage: **separate**.
-   Resumed network session ID: **same**.
-   Original host process recovery: **checkpoint**.
-   Combat disconnection pause boundary: **safe**.
-   No-checkpoint host recovery: **end**.
-   Post-checkpoint command recovery: **discard**.
-   Safe combat pause unit: **action**.
-   Unavailable credential store: **block**.
-   Command identity history storage: **separate**.
-   Retry of discarded post-checkpoint command: **recovery**.
-   New command ID generation: **UUID**.
-   Checkpoint rollback notification: **required**.
-   Unavailable command-history store: **block**.
-   Command effect/history atomicity: **atomic**.
-   Rollback acknowledgement: **all**.
-   UUID generation responsibility: **client**.

### 5.3 Journal, checkpoint and durable history

-   Atomic commitment mechanism: **journal**.
-   Checkpoint/history association: **marker**.
-   Command acceptance acknowledgement: **after**.
-   Corrupt command-history store: **block**.
-   Checkpoint/marker consistency: **atomic**.
-   Journal failure handling: **block**.
-   Journal retention: **campaign**.
-   Rejected-command persistence: **durable**.
-   Invalid checkpoint/marker pair: **previous**.
-   Journal/history disagreement: **block**.
-   Payload-conflict rejection storage: **attempt**.
-   Terminal journal cleanup ordering: **after**.
-   Earlier checkpoint retention: **two**.
-   Repeated payload-conflict retry: **reuse**.
-   Unreconciled journal/history mismatch: **block**.
-   Terminal journal cleanup failure: **retry**.

### 5.4 Canonical payload identity and cleanup

-   Checkpoint generation replacement: **protect**.
-   Failed terminal journal cleanup retry: **startup**.
-   Command UUID version: **v4**.
-   Identical conflict retry identification: **canonical**.
-   Conflict payload canonicalization: **JSON**.
-   Failed journal cleanup tracking: **durable**.
-   Repeated cleanup failures: **every**.
-   Checkpoint replacement failure: **preserve**.
-   Canonical JSON specification: **RFC 8785**.
-   Cleanup-pending record location: **separate**.
-   Journal cleanup retry safety: **yes**.
-   Failed checkpoint candidate handling: **discard** (later refined
    below).
-   Canonical payload identity storage: **bytes**.
-   Failed checkpoint candidate policy: **quarantine** (later
    refinement; use this later choice).
-   Journal cleanup completion verification: **verify**.
-   Cleanup registry failure policy: **block**.
-   Canonical JSON byte integrity: **verify**.
-   Quarantined checkpoint retention: **campaign**.
-   Cleanup registry recovery: **backup**.
-   Cleanup verification evidence: **durable**.
-   Canonical JSON integrity algorithm: **SHA-256**.
-   Quarantine storage exhaustion: **block**.
-   Cleanup registry backup consistency: **sync**.
-   Durable cleanup evidence storage: **registry**.
-   Scheduled checkpoint failure: **block**.
-   Cleanup registry backup unavailable: **block**.
-   Canonical JSON digest mismatch recovery: **restore**.
-   Completed cleanup evidence retention: **retain**.
-   Command-history backup creation: **checkpoint**.
-   Scheduled checkpoint retry trigger: **manual**.
-   Retained cleanup evidence integrity: **SHA-256**.
-   Cleanup registry disagreement recovery: **verified**.
-   Command-history backup retention: **two**.
-   Checkpoint retry authority: **network**.
-   Cleanup evidence SHA-256 mismatch recovery: **backup**.
-   Checkpoint/history-backup commitment: **staged**.
-   Command-history backup integrity verification: **SHA-256**.
-   Staged checkpoint crash recovery: **quarantine**.
-   Oldest checkpoint/history backup retirement: **verified**.
-   Both cleanup evidence copies invalid: **block**.

### 5.5 Explicitly deferred multiplayer details

The user explicitly deferred the following decisions. Keep them deferred
unless the user later resolves them:

-   History-backup digest tamper protection: **defer**.
-   Independent cleanup evidence recovery source: **defer**.
-   Retirement verification retry trigger: **defer**.
-   Quarantine movement failure: **defer**.
-   Backup recoverability verification depth: **defer**.
-   Orphaned backup artifact association: **defer**.
-   Quarantine storage exhaustion during movement: **defer**.
-   Crash during oldest-pair retirement: **defer**.
-   History-backup digest storage: **defer**.

Additional recorded policy: - Oldest pair retirement verification
failure: **preserve**. - Orphaned staged backup artifacts:
**quarantine**. - Orphaned backup artifact retention: **terminal**.

Do not resolve the deferred items by assumption.

## 6. Proposed production direction

The prior production proposal recommended a staged approach:

1.  Close documentation and pre-production gaps.
2.  Set up the development environment and repository.
3.  Establish the Godot project foundation and test infrastructure.
4.  Build a local combat prototype.
5.  Build a vertical slice with representative art and UI.
6.  Connect campaign progression and save/resume.
7.  Produce full content.
8.  Test, balance and prepare a Windows release.
9.  Implement online multiplayer as a separate later phase.

These are proposed production stages, not individually approved delivery
commitments. Dates and estimates must be revisited after the project
scope, available work hours and asset strategy are confirmed.

### Proposed first prototype

The initial prototype should prove the core combat loop before full
campaign content or final art is produced. It should be small, testable
and built with placeholder visuals.

Do not treat the illustrative feature list below as a complete
substitute for the full approved Section 6: - Local play for the
approved 1--4 player count. - Dice and action planning as defined by the
complete approved combat specification. - Queue locking and
host-confirmed player turn order. - Opponent planning and execution
according to the approved opponent rules. - Sequential action resolution
and encounter outcome handling. - Automated tests for core rules.

## 7. Proposed development tools

The prior production proposal recommended the following tools. These are
recommendations, not all formal TDD requirements.

### Essential / initial

-   **Godot 4.x Standard (GDScript edition):**
    https://godotengine.org/download/windows/
-   **Git for Windows:** https://git-scm.com/download/win
-   **GitHub Desktop:** https://desktop.github.com/
-   **GitHub account:** https://github.com/signup
-   **GUT testing plugin:** https://github.com/bitwes/Gut
-   **Visual Studio Code (optional editor):**
    https://code.visualstudio.com/Download
-   **Godot Tools VS Code extension (optional):**
    https://marketplace.visualstudio.com/items?itemName=geequlim.godot-tools

Use the exact Godot version and compatible GUT release selected for the
project. Do not automatically upgrade the engine mid-development.

### Art, audio and planning tools (optional)

-   Krita: https://krita.org/en/download/
-   GIMP: https://www.gimp.org/downloads/
-   Inkscape: https://inkscape.org/release/
-   Aseprite (paid, optional): https://www.aseprite.org/
-   Blender (optional): https://www.blender.org/download/
-   Audacity: https://www.audacityteam.org/download/
-   LMMS (optional): https://lmms.io/download
-   GitHub Projects: https://github.com/features/issues
-   Obsidian (optional): https://obsidian.md/download
-   LibreOffice:
    https://www.libreoffice.org/download/download-libreoffice/
-   Draw.io Desktop: https://github.com/jgraph/drawio-desktop/releases
-   Figma (optional): https://www.figma.com/downloads/
-   OBS Studio: https://obsproject.com/download
-   7-Zip: https://www.7-zip.org/

Do not install every optional tool up front. Begin with the engine, Git,
GitHub Desktop and testing plugin; add art/audio tools when the relevant
production work begins.

## 8. Proposed repository layout

The earlier proposal suggested this initial structure. Adapt it to the
exact approved Section 4 before creating the directories:

``` text
project-root/
├── scenes/
├── scripts/
├── data/
├── assets/
├── addons/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
└── docs/
```

Godot-generated cache files, temporary outputs, local credentials and
exported builds should not be committed unless the project explicitly
requires them. Preserve source assets and required resource/UID files.

## 9. Suggested implementation workflow

For each task:

1.  Link the task to the relevant GDD/TDD requirement.
2.  Write acceptance criteria before coding.
3.  Create a focused feature branch.
4.  Implement the smallest coherent change.
5.  Add or update automated tests.
6.  Run relevant tests and a manual in-engine check.
7.  Review for architecture and specification compliance.
8.  Merge only after the required checks pass.
9.  Update documentation and the task tracker.

TDD Section 13 decisions that must be reflected in CI include: GUT,
hybrid testing approach, GitHub CI, Linux runner, all branches, required
merge policy, temporary isolated save-test storage, unconditional test
cleanup, fixed deterministic fixtures, separate test organization, CI
reports, critical coverage policy, and manual Windows build verification
with a basic Windows release smoke test.

## 10. Open production decisions

The conversation proposed---but did not record user approval for---the
following production choices. Confirm them before treating them as
binding:

-   Formal project title.
-   Exact Godot version.
-   Renderer (Compatibility / Mobile / Forward+).
-   Final repository name and visibility.
-   Development collaboration model.
-   Art-production strategy.
-   Initial asset sourcing and licensing policy.
-   Task-tracking tool.
-   Exact prototype scope and acceptance criteria.
-   Production schedule, staffing and budget.
-   Release platform and commercial distribution strategy.
-   Hardware minimum/recommended specifications.
-   Final TDD Sections 15--17 and separate multiplayer document
    approval.

## 11. Immediate next actions

Recommended order:

1.  Place the complete approved GDD and TDD source documents in the
    repository under `docs/`.
2.  Verify that Sections 1--13 match the approved versions; do not
    reconstruct them from this summary.
3.  Finish TDD Section 14 review and explicitly approve or revise it.
4.  Create a separate Multiplayer Technical Design Document from the
    approved Section 14.
5.  Complete TDD Sections 15--17.
6.  Confirm the open production decisions listed above.
7.  Install the minimal development toolchain.
8.  Create the Godot project and private repository.
9.  Set up GUT and GitHub Actions.
10. Implement the first small, test-covered foundation task.

------------------------------------------------------------------------

## 12. Cursor safety note

This file is a project handoff, not executable code. Cursor must inspect
the actual repository and full approved source documents before
implementation. If the repository does not contain those documents,
Cursor should report that limitation and ask for them rather than
guessing.

**End of handoff.**
