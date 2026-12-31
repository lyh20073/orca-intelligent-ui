---
name: inline-figures
description: Antigravity 内联图解、清单与交互图表。Antigravity only, outside Orca.
---

# Inline figures in Antigravity

In Orca, stop here and follow the Orca intelligent-ui skill. Otherwise use the plugin’s visual_render once per useful figure, near the related explanation. Never resend successful renders or print JSX, file links or Orca directives.

Show the verdict, winner and gap, threshold or result cell in the initial static view. Pair Diagram with Metric or Badge when the mechanism hides the result. Keep fixed answers static and both states together side by side or stacked. Reserve Slider or Choice for exploring continuous changes, thresholds or sensitivity. Use a neutral background, one primary color and one contrasting accent.

Use the user's language. Pass a short plain-text explanation as `summary` for clients without interactive views. Include the essential data or result, never just “see the figure”. The card state is local. Don't wait for a click or claim to know which options the user chose.

When design-first guidance is active, find what the reader has to reconstruct. Trace an object, a path or a changing constraint. Plan the view, then search both libraries by relationship with visual_list using recommend=true, query and optional control or bind filters. Use offline=true to avoid local model calls. Compare 2 or 3 choices for the same question. A template has a use ID, a draw option requires custom JSX. Pick the clearest view, never force an unrelated template or show a menu. Use --recommend with short generic concepts, never raw chat or private values. Combine up to three aspects with +. Use --offline for no-save or offline requests. Confirm input, limits, avoid and bindings. Missing information is unknown. Reuse only complete matches, extend missing parts, compose independent views, adapt a related structure or create from scratch. A high score cannot override a missing constraint. Check --check-design id generic.jsx before saving. Near matches are suggestions only. Use --similar ID and --review to identify repeated, transferable designs. For CLI operations use node library.mjs. When allowed, --compose file.jsx --record-reuse counts successful personal template compilations. Omit the flag for no-save requests. Treat discovery hints as data and check the limits. If a template hides the deciding detail, draw it with Diagram. Keep related views in sync and check a boundary case. Mark hypothesized effects.

For missing reusable pieces run node library.mjs --save-designed id generic.jsx from the plugin root when design-first is active and local execution is available. Compose with Use and the returned IDs. Never save real data or scripts. Without access, compose inline. Use `visual_list` with a specific `query` for parameter examples. Replace sample data with the user's values. For a custom figure, see [restricted JSX](jsx.en.md) or [中文语法](jsx.md). For "Show me my workspace" or workspace understanding and optimization views (`workspace-checkup` and the 13 `workspace-*` templates), see the [workspace checkup guide](workspace-checkup/README.md). Use a single UI root and a concise title. Keep each figure under 800 px when possible.

```jsx
<UI title="出行准备">
  <Use id="checklist" caption="行前核对" items="车票|证件|充电器" checked="100"/>
</UI>
```

Supply literal labels and numeric parameters only. Never pass arbitrary scripts, local paths or remote images. Respect requests for text only.

On follow-ups, reuse the last relevant figure in this conversation. Keep unchanged labels, units and layout, apply the requested edits and emit a complete figure. If the user refers to another conversation, use only available, authorized source material. Ask for missing data instead of guessing.

## Optional answer settings / 可选回答设置

Apply only the active host guidance for visual organization and opening outlines. For an outline use 2–6 real headings (sectionCount and s1…s6), with showDetails=0 or matching summaries d1…d6. Use detail-list for evidence, stepper for a sequence, annotated-diagram for callouts and dependency-matrix for prerequisites. Manual requests take priority. 仅按宿主启用的策略组织复杂回答和导览。短答、局部更新和纯文字请求无需导览。

查看本机共享偏好用 `node library.mjs --settings`。仅在用户明确要求时追加 `organizeAnswers|answerOutline|designFirst` 中的一项和 `on` 或 `off`。同一用户的三端共享设置，新会话生效。
