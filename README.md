# VueChatDome

基于 [DeepSeek chat-demo](https://github.com/deepseek-ai/chat-demo) 重构的 Vue 3 聊天应用。项目在还原原版聊天界面与交互体验的基础上，将基础组件和图标统一替换为 **WashUI**，并扩展了多服务商 OpenAI 兼容 API、代理设置、会话历史导入导出等能力，适合日常 AI 对话，也便于二次开发。

-   Vue 3 + Vite 7 + 纯 JavaScript
-   **WashUI**：组件、图标、Toast、Tooltip、Dialog、主题
-   **真实 API 聊天**：OpenAI 兼容的流式接口，支持 DeepSeek、OpenCode Go、OpenAI、Cloudflare 等供应商
-   Markdown / 代码高亮 / KaTeX 公式 / Mermaid 图表

## 快速开始

```sh
pnpm install
pnpm dev
```

开发服务默认运行在 <http://localhost:5182>。

### 命令

| 命令           | 说明               |
| -------------- | ------------------ |
| `pnpm dev`     | 启动 Vite 开发服务 |
| `pnpm build`   | 构建到 `dist/`     |
| `pnpm preview` | 预览生产构建       |

## 功能

-   欢迎页：品牌星形渐变标识、按时段变化的问候语、新消息占位文案
-   会话侧栏：顶部单行工具栏（多选 / 新对话 / 收起），底部设置入口与快捷主题切换，置顶分组，按今天 / 昨天 / 7 天内 / 30 天内 / 月份分组
-   单个会话：新建、选中、重命名、删除、置顶 / 取消置顶、长按进入多选、右键打开更多菜单、右上角打开对话统计；首轮回复后用当前模型自动生成标题
-   多选模式：勾选多个会话、批量置顶 / 取消置顶、批量删除、底部操作栏
-   桌面端侧栏收起 / 展开；移动端抽屉式侧栏，支持左缘右滑打开、抽屉内左滑关闭
-   消息列表：用户气泡、附件、助手思考步骤、错误提示；超长用户消息默认折叠，可展开 / 收起；不在底部时显示回到底部按钮，宽屏右侧提供对话导航或紧凑导航条
-   Markdown：标题、列表、任务列表、表格、引用、代码块、KaTeX、Mermaid、引用角标
-   代码块按需加载 Prism 语言包，支持运行、复制、下载（按语言与时间戳生成 `javascript_时间戳.js`、`html_时间戳.html` 等文件）、Mermaid 图表 / 代码切换；HTML 代码块可在右侧预览面板运行（移动端全屏），关闭后聊天位置保持
-   设置页：代码块高度可选 200 / 320 / 400 / 480 / 600 px 或不限；思考过程高度同样可选，超长思考可滚动查看
-   消息操作：复制、浏览器系统语音朗读、编辑、重新生成、继续生成、版本切换
-   消息统计：每条回复最右侧显示 token 与缓存命中率，悬浮查看输入 / 输出 / 命中 / 未命中明细；接口未返回缓存字段时显示“未提供”，缺失 usage 时标注为估算
-   思考过程：流式思考时显示“正在思考”，正文开始后保留“已思考（用时 N 秒）”标题，可随时展开 / 收起；折叠状态随版本持久化，展开后的高度可在设置页限制，思考输出时自动跟随底部，手动上滚后暂停跟随
-   输入框：自适应高度、附件预览、拖拽上传、上下箭头切换历史提问（多行文本需先移到首行 / 末行）、发送 / 停止，底部保留安全间距
-   附件：图片以 OpenAI 多模态 `image_url` 发送给支持视觉的模型，文本文件内容拼接到消息；HTML、JS、JSON、Markdown 等文本附件可在代码预览面板点击查看，PDF / Office 暂不解析
-   设置页：连接 / 应用 / 数据 / 语音 / 关于分组，右侧快捷主题切换
-   设置页：API 配置使用独立页面，添加 / 编辑配置在弹框中完成；支持 9 种供应商预设和自定义 API 地址；一个 Key 可多选模型，保存后为每个模型生成一条配置，重复保存会更新已有配置而不是新增
-   设置页：对话统计汇总（token、缓存命中、费用估算）、本地存储用量、历史导入导出、清空会话
-   设置页：外观选择弹窗、语言弹窗、朗读音色弹窗、个性化主色（8 种配色）、跟随系统字体大小；这些弹窗点击后立即生效，不显示底部确认按钮
-   设置页：代理设置，支持查询参数、路径段、模板占位符三种 URL 拼接方式并实时预览
-   设置页：数据管理、字体大小使用独立路由（`/settings/data`、`/settings/font`），浏览器返回层级正确；各视图独立记住滚动位置，进入子页面从顶部开始，返回时恢复原位置
-   移动端隐藏滚动条（宽度 0），保留所有滚动区域的操作能力
-   设置页页脚：HugStars 链接、站点访问次数（应用启动时请求一次）、打包时生成的部署时间与 AI 生成内容声明
-   首屏加载：`index.html` 内联 100×6px 居中进度条，按本地主题与主色显示，Vue 挂载后移除
-   离线缓存：生产构建注册 Service Worker，断网后仍可打开页面；检查更新会对比入口资源指纹
-   路由：`createWebHistory` 干净 URL，会话使用 `/chat/:sessionId`（无连字符的 UUID），刷新与返回都能定位到原会话；打开应用或访问无效会话链接时总是显示新对话，部署时需要服务器把未知路径回退到 `index.html`
-   中英文切换、浅色 / 深色 / 跟随系统

> 发送消息会调用当前激活的 API 配置（OpenAI 兼容 `/chat/completions` 流式接口），未配置时会提示先填写 API 地址与 Key。朗读使用系统 `speechSynthesis` 音色；语音输入已移除，因为 Chrome 的 `SpeechRecognition` 依赖在线语音服务，在部分网络环境不可用。深度思考、联网搜索、图片理解等能力取决于具体厂商和模型：推理模型 / `reasoning_effort` 等参数、原生搜索工具、多模态输入都因厂商接口而异，普通 OpenAI 兼容 Chat Completions 没有统一开关；本项目当前通过模型选择控制思考，搜索需要第三方服务，图片按 `image_url` 发送给支持视觉的模型。API 配置、会话与统计只保存在当前浏览器本地（localStorage / IndexedDB）。

## 目录

```text
VueChatDome/
├── public/
├── src/
│   ├── App.vue               主题同步与全局初始化
│   ├── components/
│   │   ├── base/             文件卡片、复制按钮、图标按钮封装
│   │   ├── chatInput/        输入框、附件、拖拽遮罩
│   │   ├── markdown/         Markdown 递归渲染、代码块、公式、Mermaid
│   │   ├── messages/         消息列表、用户 / 助手消息、工具步骤、版本切换
│   │   ├── search/           搜索结果面板、来源卡片、站点图标
│   │   ├── session/          会话页、欢迎页、移动顶栏
│   │   ├── settings/         设置项、设置行、数据管理
│   │   └── sider/            侧栏、会话项、多选、收起状态
│   ├── composables/          视口与移动端手势
│   ├── i18n/                 中英文文案
│   ├── router/               聊天 / 设置路由
│   ├── services/             聊天 SSE、会话 IndexedDB 存储、供应商预设、代理 URL 拼接、更新与离线检查
│   ├── stores/               设置、会话、草稿、访问次数
│   ├── styles/               主题变量、全局样式、Markdown / 字号 / 设置样式
│   ├── utils/                格式化、剪贴板、Markdown、高亮、Mermaid、KaTeX、价格表、token 统计、语音
│   └── views/                ChatView / SettingsView
├── public/sw.js              Service Worker 离线缓存
└── vite.config.js
```

## 组件替换

| 源项目                   | Vue 版                                                       |
| ------------------------ | ------------------------------------------------------------ |
| `Button`                 | `AppButton`                                                  |
| `IconButton` + `Tooltip` | 自绘图标按钮 + `AppTooltip` / `AppIcon`（`IconAction` 封装） |
| `Modal`                  | `AppDialog`                                                  |
| `Select`                 | `AppSelect`                                                  |
| `Menu`                   | `AppPopover`                                                 |
| `Toast` + `toastState`   | WashUI `toast`                                               |
| 自定义 SVG 图标          | WashUI `AppIcon`（Morphicons）                               |
| 原生开关 / 选中态        | `AppSwitch`、`AppCheck` / 主题单选卡                         |
| 设置里的单选列表         | `AppRadioGroup` / `AppRadio`                                 |
| 字体大小滑块             | `AppSlider`                                                  |
| 导入进度条               | `AppProgress`                                                |
| 设置弹窗                 | 独立 `SettingsView` 页面 + `AppDialog`                       |

图标替换示例：侧栏 `panel-left`、新建 `plus`、设置 `settings`、更多 `more`、编辑 `edit`、删除 `trash`、思考 `activity`、附件 `paperclip`、发送 `send`、停止 `pause`、朗读 `play`、主题 `sun` / `moon` / `monitor`、数据 `database`、对话统计 `trend`。多选图标为按 24×24 网格重绘的自定义 SVG，通过 `AppIcon` 的 `icon` 属性注入。

## 新增动画

-   欢迎页品牌标识弹入、品牌色到浅品牌色的渐变呼吸、问候语渐变流光、输入框上浮
-   桌面端侧栏宽度收起 / 展开，主区域平滑重排
-   移动端抽屉滑入 / 滑出，无圆角的面板与遮罩淡入
-   多选头部淡入、勾选圆圈弹入、底部操作栏上滑
-   置顶 / 删除后的会话移动、分组增删过渡
-   消息逐条入场；流式内容实时增长
-   思考中标题 shimmer、状态圆点脉冲
-   拖拽上传遮罩与图标浮动
-   设置子页切换、字体滑块与外观弹窗
-   所有动效都提供 `prefers-reduced-motion` 降级

## 实现说明

-   欢迎页品牌标识使用内联 `BrandMark` 组件，`gradient` 模式下用品牌色到浅品牌色的线性渐变，普通场景保持 `currentColor`
-   顶部工具栏的会话多选按钮与多选菜单项统一使用按 24×24 网格重绘的双列勾选图标，通过 `AppIcon` 的 `icon` 属性注入
-   导航类图标按钮统一 36×36、图标 20px（侧栏、移动顶栏、设置页返回与主题切换），消息操作与输入框内部按钮保持紧凑尺寸
-   `session_section_header` 的 `position: sticky` 使用 `z-index: 1`，只用于覆盖滚动中的会话项，不影响弹窗 / 菜单层级
-   所有带 `AppTooltip` 的图标按钮不再输出原生 `title`，避免浏览器原生提示与 WashUI tooltip 叠加
-   代理设置支持 `?proxyUrl=` 查询参数、路径段、`{url}` / `{raw}` 模板占位符，逻辑在 `src/services/proxy.js`
-   聊天请求走 OpenAI 兼容的 `/chat/completions`，由 `src/services/chatApi.js` 解析 SSE；思考内容读取 `reasoning_content`；应用语言为中文时会在消息列表最前面加入系统指令，要求思考过程和回答都使用简体中文；模型返回的 `<｜begin▁of▁sentence｜>` 等控制标记会在流式解析和渲染时清理；若网关把思考内容用 `思考`、`<|think|>` 等标记混在正文里返回，会自动拆分到思考区
-   WashUI 组件按需导入，`main.js` 只初始化主题；样式使用 `wash-ui` 的 `style.css`
-   HTML 代码预览使用 `CodePreviewPanel`：桌面宽度滑入，聊天正文与预览各占内容区一半，侧栏开合时同步调整；移动端整屏滑入，`iframe` 使用 `sandbox="allow-scripts allow-forms allow-modals"`；HTML 附件直接渲染，其他文本附件以等宽纯文本展示
-   切换会话或新建对话会调用 `speechSynthesis.cancel()` 停止朗读；朗读前会等待系统语音列表完成加载，男声优先选择 Kangkang / Yunxi 等音色；部分 Windows 的 Kangkang 令牌实际指向 Yaoyao 女声，此时自动降低音调补偿并在音色弹框中提示；音色弹框会显示当前实际使用的系统语音，试听按钮可再次点击停止
-   OpenCode Go 请求会携带稳定的 `x-opencode-session` 会话 ID，满足其路由与 prompt 缓存要求
-   API 配置按连接保存，一个 Key 多选模型会拆成多条独立配置；支持自定义 API 地址，模型列表请求同样经过代理；新增按钮位于已保存列表右上角，添加与编辑共用弹框
-   HTML 代码块使用 `sandbox="allow-scripts allow-forms allow-modals"` 的 iframe，在 `CodePreviewPanel` 中运行，不开放同源权限
-   代码块最大高度通过 `--code-block-max-height` CSS 变量应用，可在设置页调整；滚动区上下各留 8px，避免滚动条压到圆角；思考过程使用 `--thinking-max-height` 限制展开高度
-   思考折叠状态保存在对应消息版本的 `thinkingCollapsed` 字段，刷新后保持
-   token / 缓存统计优先使用接口返回的 `usage`；接口未返回缓存字段时显示“未提供”，不再把未知当成 0 命中。缺失 usage 时按文本长度估算并标记为估算数据
-   费用按供应商价格表估算：DeepSeek 使用人民币价格，OpenCode Go / OpenAI 使用公开美元价格并按固定汇率折算为人民币；未知模型显示“未提供”
-   离线缓存由 `public/sw.js` 预缓存入口与构建资源，导航在线优先、离线回退缓存；更新检查对比入口脚本指纹
-   路由使用 `createWebHistory`，生产部署需要 SPA fallback；Service Worker 与更新检查都基于 `BASE_URL` 生成路径
-   单选框圆点使用绝对定位强制居中，避免 grid 在高 DPI 或缩放动画下产生视觉偏移
-   移动端页面顶部使用 `env(safe-area-inset-top)`，输入区底部统一 16px 并叠加 `env(safe-area-inset-bottom)`；侧栏底部保留 20px
-   移动端支持触摸 / 鼠标拖动：左缘右滑或任意位置右滑 80px 打开侧栏，抽屉内左滑关闭；触摸滚动触发的 pointercancel 不会打断手势
-   滚动条使用 WebKit 自定义 10px 样式并隐藏原生箭头按钮；移动端宽度设为 0，保留滚动能力；消息区提供悬浮回底按钮
-   消息区正文两侧留白足够（容器 ≥1100px）时显示完整对话导航，留白较窄（≥840px）时改为右侧紧凑导航条：当前对话加粗并用主题色，悬浮显示内容提示；导航为绝对定位，不挤压正文，窄屏与代码预览打开时自动收起
-   弹框底部操作按钮统一使用 WashUI `size="sm"`；外观、语言、朗读音色、代码块高度、个性化弹窗去掉底部按钮并即时生效，代理与检查更新保留底部操作
-   层级遵循 WashUI tokens：移动抽屉 5、Popover 9、Dialog 10、Toast/Tooltip 50，侧栏内的菜单和弹框不会再被遮挡
-   导航类图标按钮使用 WashUI 图标按钮尺寸变量（xs 24 / sm 28 / md 32 / lg 36），默认中性色、悬浮时才显示主题色
-   设置项只有子页面入口显示右箭头，弹框入口不显示箭头
-   设置页图标默认使用主题色；会话当前项使用 10% 主题色浅底；侧栏会话的统计 / 更多按钮与顶部多选按钮同为中性灰色，悬浮才显示主题色；设置页顶栏返回与主题按钮默认灰色，悬浮才显示主题色
-   会话列表项间距 6px，对话导航项间距 4px；桌面滚动条 10px 并使用更深的滑块颜色，移动端隐藏滚动条
-   设置页相邻选项使用更淡的 `--dsw-alias-border-l1` 分割线
-   设置页使用 `scrollbar-gutter: stable`，打开弹框时不会因滚动条出现/消失而抖动
-   应用挂载到独立的 `#app` 容器，`<Teleport>` 继续挂载到 `<body>`，避免路由切换时与 Teleport 锚点冲突
-   主题切换时同步重绘 favicon（SVG data URL），标题栏图标跟随主题色
-   欢迎页品牌渐变使用 SMIL `gradientTransform` 平移形成颜色流动，`prefers-reduced-motion` 下自动停用
-   图片附件在发送时转成 base64 `image_url`，文本文件内容拼接进消息；消息中的图片点击后在应用内全屏预览，不再打开新标签页
-   移动端 AppDialog 不再传入固定宽度，恢复 WashUI 默认整宽底部弹层

## API 与数据

项目不再包含内置演示会话或模拟回复。首次进入是空会话，发送消息前需要在设置 → 连接中配置 API 地址、Key 和模型。

-   API 配置、主题、语言、代理、朗读音色等保存在 `localStorage`（`vue-chat-dome:` 前缀）
-   会话和消息保存到 IndexedDB（数据库 `vue-chat-dome`，`chat` 表中每个会话一条记录，键为会话 ID）；旧版 `localStorage` 会话和早期单条 `sessions` 记录会在首次启动时自动迁移并清理；IndexedDB 不可用时回退到 `localStorage`。刷新 `/chat/:sessionId` 由路由重新定位会话，打开应用根路径不会再自动回到上次对话
-   首轮回复完成后，用当前模型生成不超过 12 个字的会话标题；中文界面使用中文标题提示，英文界面使用英文标题提示；部分模型要求 `max_completion_tokens` 时自动重试；手动重命名后不再自动覆盖
-   图片附件以 data URL 完整持久化到 IndexedDB，不再受 `localStorage` 容量限制
-   未发送的草稿仍只保存在内存；历史会话可通过设置页导出 ZIP，导入时与本地记录合并，已有会话保留、缺少的才新增

## 已知限制

-   联网搜索尚未内置搜索服务，需接入 Tavily、Brave、Bing、Google CSE、SearXNG 等第三方接口。
-   朗读使用系统 `speechSynthesis`；DeepSeek 官方 TTS（Stella / Tide）尚未接入，网页版内部音色（Mira / Echo）不作为稳定能力使用。
-   `reasoning_effort` / 思考强度命令尚未实现，目前只能通过切换推理模型控制是否思考。
-   PDF、Office、ZIP 等附件目前只保留文件信息，不解析正文；图片和文本文件会发送给支持对应模态的模型。
-   费用是按供应商公开价格和固定汇率计算的估算值，未知模型显示“未提供”，最终以供应商账单为准；旧版本已保存的历史 usage 没有价格字段时也会显示“未提供”。
-   API Key 保存在浏览器 `localStorage`，不适合在不可信设备上使用。

## 联网搜索

DeepSeek 等厂商的普通 Chat Completions 接口本身不提供联网能力，需要自行接入搜索服务：

1. 选择搜索 API（Tavily、Brave Search、Bing、Google CSE、SearXNG 等），或通过 Cloudflare Worker 代理搜索请求并隐藏 Key。
2. 开启“联网搜索”后，先请求搜索接口，取前几条结果的标题、链接和摘要。
3. 把结果拼成上下文（system 或 user 消息）再调用模型，要求模型基于资料回答并附引用。
4. 在消息下方展示来源链接。

当前项目尚未内置搜索服务，因为不同服务的 Key 和接口格式不同；接入时可在 `src/services/` 新增 `searchApi.js`，复用代理配置和消息来源组件。

## 许可

源项目与 WashUI 均为 MIT。界面文案、主题变量、Markdown 样式、地区数据来自 DeepSeek chat-demo，保留其 MIT 许可，见 [LICENSE](./LICENSE)。
