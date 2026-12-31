<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/en/hero-banner-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/gallery/en/hero-banner-light.png">
  <img alt="Intelligent UI · Turn AI explanations into interactive visuals, and command your bots, decisions & workspaces in Orca" src="docs/gallery/en/hero-banner-light.png" width="100%">
</picture>

<br>

# Intelligent UI

**Turn any agent's chat reply into interactive visuals — and command your bots, decisions, and workspace health inside Orca.**

[![Release](https://img.shields.io/badge/release-v4.16.0-087a77?style=flat-square)](https://github.com/lyh20073/orca-intelligent-ui/releases/tag/v4.16.0)
[![Orca](https://img.shields.io/badge/Orca-4.16.0%20%7C%2044%20built--ins-c25915?style=flat-square)](#2-orca-exclusive--bot--project-command-center)
[![DeepSeek Harness](https://img.shields.io/badge/DSH-4.16.0-3474ce?style=flat-square)](#3-quick-start-in-one-minute)
[![Antigravity](https://img.shields.io/badge/Antigravity-0.3.0-5855be?style=flat-square)](#3-quick-start-in-one-minute)
[![DSH Go](https://img.shields.io/badge/DSH_Go-4.16.0--go.1-33647c?style=flat-square)](#dsh-go)
[![License](https://img.shields.io/badge/license-MIT-6e7781?style=flat-square)](LICENSE)

[简体中文](README.zh-CN.md) ·
[Visual Chat Replies](#1-any-agent--interactive-visual-replies) ·
[Orca Command Center](#2-orca-exclusive--bot--project-command-center) ·
[Quick Start](#3-quick-start-in-one-minute) ·
[Expandable Details](#4-more-details-on-demand) ·
[Demo Video](https://www.bilibili.com/video/BV1RMU9zjEjR/) ·
[QQ Group 425540944](#acknowledgments--community)

<sub>Rendered with Intelligent UI for GitHub light and dark themes.</sub>

</div>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/en/dual-pillars-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/gallery/en/dual-pillars-light.svg">
  <img alt="Intelligent UI dual-pillar architecture: interactive visual replies for any agent on the left, Orca-exclusive bot and project command center on the right" src="docs/gallery/en/dual-pillars-light.svg" width="100%">
</picture>

---

## 1. Any Agent · Interactive Visual Replies

![Any Agent](https://img.shields.io/badge/Any_Agent-Codex%20%7C%20Claude%20%7C%20Antigravity%20%7C%20DeepSeek-087a77?style=flat-square)

**Not just static pictures — turn dense, calculation-heavy explanations into interactive figures placed right beside the paragraph they explain.**

### Same question: plain text vs interactive visual

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/en/before-after-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/gallery/en/before-after-light.png">
  <img alt="Side-by-side comparison between a plain-text wall and an Intelligent UI reply" src="docs/gallery/en/before-after-light.png" width="100%">
</picture>

### Interactive highlights (rendered live by the engine)

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Linked sliders &amp; plots · Explore live</h4>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/en/chat-break-even-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/gallery/en/chat-break-even-light.png">
        <img alt="Animated break-even slider moving from 2 to 10 visits" src="docs/gallery/en/chat-break-even-light.png" width="100%">
      </picture>
      <p><sub>Drag sliders to update curves, readouts, formulas, and takeaways together. In Orca replies, agents can batch <b>1–8 independent figures</b> beside matching paragraphs.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Multi-path swimlane · <code>pipeline</code></h4>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/en/chat-pipeline-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/gallery/en/chat-pipeline-light.png">
        <img alt="Animated pipeline swimlane switching between three routes" src="docs/gallery/en/chat-pipeline-light.png" width="100%">
      </picture>
      <p><sub>Compare normal and fallback paths by stage with route highlighting and node details. Multi-part replies can also open with a selectable <code>outline</code> section guide.</sub></p>
    </td>
  </tr>
</table>

### 44 built-in components × Personal library (Design-first)

The development build checks whether a reader can trace the same item across layouts, see a boundary or follow a change. It draws missing details when a preset obscures them. Try `--list pagination` or `visual_list` to search by relationship. Space-separated terms must all match. Existing titles and IDs can suggest related terms. New templates can include [generic discovery hints](intelligent-ui/references/jsx.en.md) in a separate local JSON file. JSX exports omit the hints and remain readable by older clients.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/en/chat-components-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/gallery/en/chat-components-light.png">
  <img alt="Collage of general components: playable sine wave, matrix decomposition, heatmap and comparison" src="docs/gallery/en/chat-components-light.png" width="100%">
</picture>

- **Design visuals and grow your library (on by default)**: Toggle independently under **Settings → Agent replies**. When on, the agent designs the layout first, searches both libraries together, and saves missing reusable pieces with fictional defaults to `~/.agents/intelligent-ui/components`. Turning it off stops automatic additions while keeping both libraries usable.
- **Broad visual vocabulary**: Beyond sliders, tables, checklists, tabs, and `pipeline`, compose `Heatmap`, `Scatter`, `ErrorBand`, `Timeline`, `Graph`, and `Sequence` for science, systems, and architecture.
- **Try this prompt**:
  > “Use Intelligent UI to compare $30 per visit with a $180 monthly pass. Let me change prices and visits.”

### Host compatibility

| Host | Current version | Built-ins | Rendering path | Host range |
| --- | --- | --- | --- | --- |
| **Orca** | **4.16.0** | 44 (incl. boards & checkup) | Inline HTML, 1–8 figures beside paragraphs | Orca `1.4.314+` |
| **DeepSeek Harness** | **4.16.0** | 44 | Declarative block rendered inside message | DSH `>=0.2.2-rc.2 <0.4.0-0` or `0.4.0-rc.1` |
| **DSH Go** | **4.16.0-go.1** preview | 44 | 15 default templates preview inline, all 44 open in the offline canvas | v2.3.3 protocol tested, phone testing pending |
| **Antigravity App** | **0.3.0** | 44 | Local MCP Apps cards (text summary in CLI/IDE) | Antigravity App `2.34+` |
| **Standalone CLI** | Bundled | All | Zero-dependency self-contained HTML | Node.js `22+` |

---

## 2. Orca Exclusive · Bot & Project Command Center

![Orca Exclusive](https://img.shields.io/badge/Orca_Exclusive-Workspace%20%26%20Bot%20Command%20Center-c25915?style=flat-square)

**When multiple bots and projects run in parallel inside Orca, stop digging through chat logs.** These read-only views gather task status, decision bottlenecks, and workspace diagnostics into one interactive surface:

### ① Track progress: multi-bot task boards & linked chat locator

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/en/orca-team-tracker-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/gallery/en/orca-team-tracker-light.png">
    <img alt="Orca multi-bot team task board example (fictional data)" src="docs/gallery/en/orca-team-tracker-light.png" width="660">
  </picture>
</div>

- **Native Orca Items without Todo Kanso**: **Overview** and **Current bot** read open native Orca bot Items directly; if Todo Kanso is installed, project progress rolls in automatically.
- **Single-bot & team trackers**: `task-tracker` and `team-tracker` support member/status filters, search, and paging. Each task counts once while active worker counts aggregate separately. Local checkmarks persist across scans without writing back to the source.
- **Locate linked chats (new in v4.15.1)**: Under **Tasks → Linked chats → Locate chat**, copy a session ID, focus a verified live terminal when a handle is supplied, or open a supported worktree. Local records support excerpt preview and bookmarks for original prompts, progress, and proof.

### ② See what needs you: decision backlog & dependency evidence

<table>
  <tr>
    <td width="42%" valign="top">
      <ul>
        <li><b>Decisions above, blocked tasks below</b>: Select any pending decision to highlight every downstream task it blocks alongside its linked evidence rows, with shared tasks deduplicated automatically.</li>
        <li><b>Focus fast with <code>--attention</code></b>: Ask what waits on you to show only <code>needs_you</code> rows without overwriting the saved full board.</li>
        <li><b>Verified link ≠ satisfied prerequisite</b>: Edges and matrices share one set of source, timestamp, and evidence metadata. Clicking only highlights locally — <b>never submits approvals or mutates external tasks</b>.</li>
      </ul>
      <blockquote><p><sub>Try asking: “What decisions are waiting on me, and what downstream tasks do they block?”</sub></p></blockquote>
    </td>
    <td width="58%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/en/orca-decision-backlog-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/gallery/en/orca-decision-backlog-light.png">
        <img alt="Animated decision backlog dependency graph and evidence matrix (fictional example)" src="docs/gallery/en/orca-decision-backlog-light.png" width="100%">
      </picture>
    </td>
  </tr>
</table>

### ③ Optimize your workspace: 14 read-only checkup views + 6 diagnostics

<table>
  <tr>
    <td width="58%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/en/orca-workspace-checkup-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/gallery/en/orca-workspace-checkup-light.png">
        <img alt="Animated workspace checkup overview switching between Understanding and Optimization (fictional example)" src="docs/gallery/en/orca-workspace-checkup-light.png" width="100%">
      </picture>
    </td>
    <td width="42%" valign="top">
      <ul>
        <li><b>Understanding (6 views)</b>: Workflow hierarchy, context audit, dependency map, permission map, completion evidence, and last good run diff.</li>
        <li><b>Optimization (7 views)</b>: Resource monitor, automation timeline, work history, handoff delays, cost &amp; model usage, decision backlog, and cleanup candidates.</li>
        <li><b>One-click prompt copy</b>: Three dropdowns organize general (28), task trackers (2), and workspace views (14) — click <b>Copy prompt</b> to paste directly into chat. Pair with the <a href="intelligent-ui/references/workspace-audit.md">workspace diagnosis guide</a> for targeted read-only audits.</li>
      </ul>
    </td>
  </tr>
</table>

> [!TIP]
> **Read-only by design**: Workspace views render strictly from authorized logs, manifests, snapshots, or receipts you supply. Missing evidence stays **Unknown** — nothing monitors your machine, fetches billing data, deletes files, or grants approvals. All task-board collection can be disabled with one command (see [Local files and trust](#4-more-details-on-demand) below).

---

## 3. Quick start in one minute

DSH Go is a preview. The other three packages are stable. To disable local task queries and snapshots, see [Local files and trust](#local-files-and-trust).

<a id="orca"></a>
<details open>
<summary><b>Orca (recommended · all 44 built-ins, task boards &amp; workspace checkup)</b></summary>

1. Requires **Orca `1.4.314+`** and **Node.js `22+`** on the same machine. Install from the [Orca directory](https://orca.dev/plugins/lyh20073/orca-intelligent-ui), or via Git:
   ```sh
   orca plugin install lyh20073/orca-intelligent-ui@v4.16.0
   ```
   You can also extract the [Orca ZIP v4.16.0](https://github.com/lyh20073/orca-intelligent-ui/releases/download/v4.16.0/Intelligent-UI-4.16.0.zip) and pick it via **From a folder**.
2. For first-time setup, open the **Intelligent UI** sidebar and choose **Settings → Set up chat → Install / upgrade skill**. Confirm the skill version matches the plugin.
3. Enable **Settings → Chat UI → Inline visuals**, start a new native chat, and ask directly.

Starting with `4.15.5`, **Update shared skill with plugin** defaults to on. When the updated plugin starts, its worker backs up and upgrades an older installed skill locally, even with the panel closed. Start a new chat to use the update. You can turn this off under **Settings → Version & updates**. Existing opt-outs are respected. This switch does not download plugins.

Automatic upgrades require an exact file match with a known release. Newer skills, local edits and board preferences are preserved. The worker stays running while the plugin is enabled. If an upgrade fails, check the status bar, review the files and refresh the panel to retry. Turn off sync before rolling back the skill.

</details>

<a id="deepseek-harness"></a>
<details>
<summary><b>DeepSeek Harness (desktop · 44 built-ins)</b></summary>

Enable **Custom Plugin Index** under experimental plugins. In **Discover**, add this index:
```text
https://raw.githubusercontent.com/lyh20073/orca-intelligent-ui/main/dsh-index.json
```
Search for `dsh-intelligent-ui`, review source and permissions, and install. Or download the [DSH TGZ v4.16.0](https://github.com/lyh20073/orca-intelligent-ui/releases/download/v4.16.0/dsh-intelligent-ui-4.16.0.tgz) and run:
```sh
dsh plugin --profile desktop add ./dsh-intelligent-ui-4.16.0.tgz
```
Restart the desktop app and open a new chat. See [DSH build notes](dsh/README.md).

</details>

<a id="dsh-go"></a>
<details>
<summary><b>DSH Go (native chat, offline canvas and Web · preview)</b></summary>

On the local Android engine, import the [DSH Go TGZ](https://github.com/lyh20073/orca-intelligent-ui/releases/download/v4.16.0/dsh-intelligent-ui-4.16.0-go.1.tgz) in Settings → Plugins → Installed. Enable it and restart the engine. For SSH, install on the active host profile. Native previews require a compatible bridge.

Go and desktop use the same package name. Choose one per profile. [Setup, fallback and phone checks](dsh-go/README.md)

</details>

<a id="antigravity"></a>
<details>
<summary><b>Antigravity App (MCP Apps cards · 44 built-ins)</b></summary>

Extract [Antigravity ZIP v0.3.0](https://github.com/lyh20073/orca-intelligent-ui/releases/download/v4.16.0/intelligent-ui-antigravity-0.3.0.zip) into `intelligent-ui-antigravity-0.3.0` and run from its parent folder:
```sh
agy plugin validate ./intelligent-ui-antigravity-0.3.0 --strict
agy plugin install ./intelligent-ui-antigravity-0.3.0
```
When Antigravity runs inside Orca, Orca handles rendering automatically to avoid duplicate tools. See [Antigravity setup](antigravity/README.md).

</details>

<details>
<summary><b>Standalone / skill-only use (no Orca required)</b></summary>

Extract the release ZIP and render a self-contained HTML preview with no `npm install`:
```sh
node intelligent-ui/scripts/render.mjs --standalone examples/wave.jsx
```
To link the shared skill into other detected local agents, run `node install.mjs` (or `node install.mjs --upgrade` for supported older releases).

</details>

---

## 4. More details (on demand)

<details>
<summary><b>What’s new in v4.16.0 &amp; full chat example</b></summary>

- **Find and reuse diagrams.** Get two or three design options based on purpose, inputs and controls. Check similar designs before saving and optionally count personal template reuse. Search can use an existing local Ollama model with a keyword fallback. Pass `--offline` to skip the model. [Discovery and privacy (Chinese)](docs/discovery.md)
- **Highlight results.** Mark targets on bands and timelines, highlight matrix and heatmap cells, or identify the winning column. Custom diagrams support arrows, dashed outlines, rounded corners and bold labels.

- **Orca v4.15.5** backs up and upgrades an installed shared skill by default. Local edits and board preferences are preserved. First-time setup still requires one install.
- **Cross-domain figures** can reuse personal templates by relationship, including mapping, overlap and queues. Agents can design a custom figure when a template misses the key relationship.
- **Other hosts** include support for desktop DSH 0.4.0-rc.1, independent canvas feeds for different languages in the same DSH Go session and text summaries for clients without compatible interactive cards in Antigravity 0.2.1.
- **Orca v4.15.4** keeps the original catalog error visible when switching tabs and clears it when you retry.
- **Orca v4.15.3** fixes a blank sidebar when personal JSX components are present. Existing components stay in place.
- **Four platforms in v4.15.2**. Updated scatter point selection and export replay, shared answer preferences and follow-up guidance for desktop DSH and Antigravity, and a first DSH Go preview.
- **Locate linked chats**: Copy verified session IDs, focus live terminals when handles are supplied, open supported worktrees, and pin local prompt/progress/proof bookmarks.
- **Design visuals &amp; grow my library**: Independent switch under **Settings → Agent replies** (on by default); turn off to stop automatic saves.
- **Selectable outline cards &amp; `pipeline` swimlanes**: Brings Orca’s built-in catalog to **44 components** with unified dependency &amp; evidence metadata.
- **DeepSeek Harness conversation screenshot**: [English (six inline figures on arithmetic tensor geometry)](docs/deepseek-harness-chat-en.png) · [Chinese](docs/deepseek-harness-chat.png)

</details>

<details>
<summary><b>Catalog overview: 44 built-ins &amp; 14 workspace views</b></summary>

- **General (28)**: heading, badge, entry, metric, progress, stars, icon, interval, interval-relation, ratio-product, plane, layers, hub, matrix, steps, stepper, detail-list, annotated-diagram, checklist, tabs, comparison, dependency-matrix, outline, pipeline, heatmap, scatter, error-band, timeline.
- **Task trackers (2)**: `task-tracker` and `team-tracker`, each toggled independently in Orca Settings.
- **Workspace checkup (14)**: `workspace-checkup` overview plus 6 understanding and 7 optimization views — see the [workspace checkup guide](intelligent-ui/references/workspace-checkup/README.md).
- **References**: [English JSX reference](intelligent-ui/references/jsx.en.md) · [Use-case guide](intelligent-ui/references/use-cases/README.md) · [Chinese JSX reference](intelligent-ui/references/jsx.md)

</details>

<details>
<summary><b>Recovery preview, language, PNG/SVG export &amp; updates</b></summary>

- **Seeing raw UI code on a follow-up?** Expand **Seeing UI code? Preview it here** in the sidebar and paste JSX or Markdown with 1–8 top-level `ui` fences for local temporary preview.
- **Language**: Choose **Auto / 中文 / English** at the bottom of the Orca sidebar for UI, help, controls, built-in previews, and 10 demos. Raw bundled template labels remain in Chinese; pass English labels (or ask in English) for custom JSX.
- **PNG / SVG export**: On by default; Orca HTML figures use a signed loopback link (keep it private). Turning the toggle off stops the download service.
- **Updates**: Automatic checks are **off by default**. Manual checks read GitHub releases (falling back to redirect verification if rate-limited); the panel never installs plugin code itself.

</details>

<details>
<summary><b>Local files, trust &amp; turning off task boards</b></summary>

- **Disable task board queries and snapshots** (replace `all` with `save`, `kanso`, or `orca` to turn off one feature):
  ```sh
  node "$HOME/.agents/skills/intelligent-ui/scripts/orca-boards.mjs" configure all off
  ```

## Local files and trust

- **Linked chats.** Only when you open a task's linked chats, locate it, preview or manage a bookmark does the panel resolve its links. It prefers the public local Orca CLI for host session IDs. Orca may include the latest reply in its local status response. The locator discards that field and only displays a short title, workspace and ID. When public interfaces lack provider mappings or stable message references, it opens Orca's private `agent-session-domain.db` locally, strictly read-only. It checks provider, session and workspace records. Preview and bookmark actions read visible root user/assistant excerpts (up to 12 per page, first 160 characters of the first text block), role, time, prompt number and revision. Bookmarks store references, not excerpts. The panel does not send these excerpts to a model. We plan to migrate these reads to the public Orca Host API when it covers them.
- **Figures.** Current chat HTML in `chat-scratch` can contain editable source, parameters, state and data. Only explicitly request cross-chat reuse with a local session ID you trust. The source directory is read locally and strictly read-only. Candidate lookup lists filenames and times, including possible drafts. Inspecting or importing a selected figure reads its recipe. A new figure goes to the current chat. CLI output and reused data may enter the current model context or a shared conversation. PNG/SVG export uses a signed loopback request to read the matching HTML when enabled.
- **Board and library.** Task queries may read local Todo Kanso links and Orca activity. Snapshots, local completion and references stay under `~/.agents/intelligent-ui/boards`. Design-first is on by default and can save reusable JSX automatically. Turn it off under Settings → Agent answers to stop automatic additions. Existing templates remain available. Review defaults before sharing. Archive in Library → Personal and remove unwanted backups separately. Update checks contact GitHub.

- The plugin runs a trusted worker with your OS account's access. It reads the bundled samples, checks the installed skill version and reads local templates. It can save templates automatically as described above or on request. Install the shared skill from Settings. The MCP launcher imports the installed script from your home directory. Only use trusted installations.
- Basic components ship offline from `intelligent-ui/basic/`. Personal contains personal templates shared across local agents. Examples have their own view and stay out of both catalogs.
- Installed files live under `~/.agents/skills/intelligent-ui`. Backups are in `~/.agents/.orca-skill-backups`. Local templates in `~/.agents/intelligent-ui/components` are shared across chats under your OS account. Archive keeps a .bak copy. Uninstalling the plugin leaves these files and any separately installed skill links in place. Remove only your own links and copies if desired.
- Import only reviewed, generic JSX with Param defaults. Never include personal data, chat history, keys or private examples. Validation cannot identify every sensitive string. The renderer only interprets supported expressions. Generated pages run locally and may travel with shared conversations. Interacting with them does not send messages or grant approval.

</details>

<details>
<summary><b>Development, tests &amp; license</b></summary>

```sh
npm run build
npm test
npm run validate
```

Zero runtime dependencies in the root `package.json`. Includes Acorn 8.15.0 and acorn-jsx 5.3.2 offline. Independent community project unaffiliated with Orca, DeepSeek, or OpenAI. [MIT License](LICENSE).

</details>

---

<a id="acknowledgments--community"></a>

## Acknowledgments &amp; community

Thanks to [@Wabull](https://github.com/Wabull) for [PR #2](https://github.com/lyh20073/orca-intelligent-ui/pull/2) (use-case guide), [PR #3](https://github.com/lyh20073/orca-intelligent-ui/pull/3) (task trackers), [PR #4](https://github.com/lyh20073/orca-intelligent-ui/pull/4) (workspace checkup), [PR #5](https://github.com/lyh20073/orca-intelligent-ui/pull/5) (native Items), and [PR #7](https://github.com/lyh20073/orca-intelligent-ui/pull/7) (dependency graph readability).

- **QQ discussion group**: `425540944` (share components, ask questions, suggest features)
- **Attribution**: If you fork, integrate, or write about Intelligent UI, a link back to [lyh20073/orca-intelligent-ui](https://github.com/lyh20073/orca-intelligent-ui) is appreciated.
