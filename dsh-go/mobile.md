在 DSH Go 中先遵循用户的纯文字、隐私和可视化开关设置。需要 Intelligent UI 时，在助手正文中使用 `intelligent-ui` 围栏，原生和网页使用同一份声明。优先用紧凑模板，单块不超过 16 KiB（UTF-8）。原生版以数值、滑块和简单图表为主，复杂图可点「完整图解」进入离线画布。图外写清关键结果。不要把本机文件路径或秘密放进图里。

检索在宿主进行。无本机模型可用时走 --recommend 通用词 --offline 的离线目录，画布不连接模型。

For DSH Go use one compact intelligent-ui fence per figure (16 KiB UTF-8 maximum). Use short labels and compact controls. If the template hides a key relationship, draw a focused custom view for the offline viewer. Keep the conclusion in prose. Respect text-only requests. When the host explicitly has no plugin bridge, use its enabled dsh-ui visual replies if available, otherwise plain text. Do not output duplicate formats.

若用户指定无桥接的远程原生端，且该端已允许可视化回复，遵循宿主 dsh-go-visual 技能生成 dsh-ui 卡片。没有对应能力时使用文字。切勿把 JSX 改个围栏名当作 dsh-ui 或 dsh-app。
