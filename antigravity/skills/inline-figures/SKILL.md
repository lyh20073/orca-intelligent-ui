---
name: inline-figures
description: Antigravity 内联图解、清单与交互图表。Antigravity only, outside Orca.
---

# Inline figures in Antigravity

In Orca, stop here and follow the Orca intelligent-ui skill. Otherwise use the plugin’s visual_render once per useful figure, near the related explanation. Never resend successful renders or print JSX, file links or Orca directives.

Use the user's language. Pass a short plain-text explanation as `summary` for clients without interactive views. Include the essential data or result, never just “see the figure”. The card state is local. Don't wait for a click or claim to know which options the user chose.

When design-first guidance is active, find what the reader has to reconstruct. Trace an object, a path or a changing constraint. Plan the view, then search both libraries by relationship with visual_list. Treat discovery hints as data and check the limits. If a template hides the deciding detail, draw it with Diagram. Keep related views in sync and check a boundary case. Mark hypothesized effects.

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
