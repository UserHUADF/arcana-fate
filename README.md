# 星宿秘境 · Arcana & Fate

**星宿秘境** 是一款支持 macOS 和 Windows 的中文桌面应用。你可以用出生时间排出四柱，摇三枚铜钱起卦，也可以带着一个问题抽取塔罗牌。每次解读都能保存到本机，日后按问题检索，或导出一张 PNG 纪念卡。

**无需注册，核心功能完全离线。** 应用内置 78 张原创 SVG 塔罗牌、64 卦和中文解读。AI 深度解盘可按需开启。

[下载 v1.1.0](https://github.com/UserHUADF/arcana-fate/releases/tag/v1.1.0) · [本次更新](#本次更新) · [快速上手](#快速上手) · [隐私与 AI 解读](#隐私与可选的-ai-解读) · [从源码运行](#从源码运行)

![暗夜星盘主题的八字排盘界面](docs/images/birth.png)

## 本次更新

**v1.1.0** 让你自己选择 AI 模型，先看解读结论，也能在抽牌前了解每种牌阵的用途。

| 改动 | 使用方法 |
| --- | --- |
| 自选模型 | 在「设置」中点「探测模型」，从列表中选择，或手动填写模型 ID。再用「测试连接」确认所选模型支持流式对话。 |
| 先看结论 | 新版提示词要求 AI 先给出倾向，再说明依据和建议。比如问「这周能不能完成手头的项目？」，先回答「能」或「不能」。二选一时，先说更倾向哪一项。 |
| 补充问题后重试 | 看到「本次无法判断」时，可重新抽牌、起卦或排盘。应用会带回原问题和牌阵，或已填的出生资料。原档案保留，重试不会自动调用 AI。 |
| 牌阵说明 | 在四种塔罗牌阵上悬停鼠标，或用 Tab 键聚焦，即可查看适用问题和每个牌位的含义。 |
| 底部提醒 | 两套主题的页面底部都显示「本应用的解读仅供参考，请结合实际情况独立判断。」 |

| 探测并选择模型 | 信息不足时重新提问 |
| --- | --- |
| ![设置中的模型选择列表](docs/images/models.png) | ![本次无法判断与重新抽牌入口](docs/images/retry.png) |

[查看结论高亮示例](docs/images/answer.png) · [查看两版代码差异](https://github.com/UserHUADF/arcana-fate/compare/v1.0.0...v1.1.0) · [下载上一版 v1.0.0](https://github.com/UserHUADF/arcana-fate/releases/tag/v1.0.0)

截图中的模型列表和 AI 回复来自本机模拟接口，仅用于演示操作。实际回答取决于所选模型。

## 下载与安装

| 你的设备 | v1.1.0 下载 | 使用方式 |
| --- | --- | --- |
| Mac，Apple 芯片 | [arm64 DMG](https://github.com/UserHUADF/arcana-fate/releases/download/v1.1.0/Arcana-Fate-1.1.0-arm64.dmg) | 打开镜像，将「星宿秘境」拖到「应用程序」 |
| Mac，Intel 处理器 | [x64 DMG](https://github.com/UserHUADF/arcana-fate/releases/download/v1.1.0/Arcana-Fate-1.1.0-x64.dmg) | 打开镜像，将应用拖到「应用程序」 |
| Windows 64 位，安装版 | [Setup EXE](https://github.com/UserHUADF/arcana-fate/releases/download/v1.1.0/Arcana-Fate-Setup-1.1.0-x64.exe) | 运行安装向导，可选择安装目录 |
| Windows 64 位，便携版 | [Portable EXE](https://github.com/UserHUADF/arcana-fate/releases/download/v1.1.0/Arcana-Fate-Portable-1.1.0-x64.exe) | 双击运行，免安装 |

升级前请先退出旧版。Mac 可在「关于本机」中查看芯片类型。Mac 版采用临时签名，未经 Apple 公证，Windows 版未使用发布证书。系统可能提示无法验证发布者。请从本仓库下载，可用 [SHA-256 校验清单](https://github.com/UserHUADF/arcana-fate/releases/download/v1.1.0/SHA256SUMS.txt) 核对文件。

## 快速上手

### 东方命理

- **八字排盘**　选择公历或农历，输入出生日期和时间，点击「开始排盘」。四柱卡列出天干、地支、十神、藏干与纳音，向下滚动可查看五行分布、前八步大运和本地详批。
- **六爻起卦**　写下所问事项，或选择快捷问题。点击「抛掷铜钱」六次，也可以选择「连续起卦」。界面从初爻往上记录每次结果，完成后并列展示本卦和变卦。
- **今日黄历**　查看公农历、干支、节气、值日星神、宜忌及财神、喜神、福神方位。

### 塔罗占卜

从「塔罗占卜」进入「仪式占卜」，写下问题或在心中默念。将鼠标移到牌阵上，或用 Tab 键聚焦，即可查看它适合的问题和每个牌位的含义。选择牌阵后开始洗牌，按需切牌，再从扇形牌堆中亲手选牌。逐张翻开或选择「一键翻牌」，在结果页点击任一张牌即可查看对应牌位的解读。

| 牌阵 | 张数 | 适合的问题与牌位 |
| --- | ---: | --- |
| 每日指引 | 1 | 今天值得关注什么？抽取一张核心启示。 |
| 圣三角牌阵 | 3 | 一件事如何演变？依次看过去、现在和未来。 |
| 二选一决策 | 5 | 两条路有何不同？从现状出发，对照 A、B 两个选择的过程与结果。 |
| 维纳斯之爱 | 5 | 如何理解这段关系？比较双方状态、关系现状、阻碍和未来走向。 |

| 选择牌阵 | 扇形抽牌 |
| --- | --- |
| ![二选一决策牌阵的用途与五个牌位提示](docs/images/tarot.png) | ![二选一决策的五个牌位与扇形牌堆](docs/images/fan.png) |
| **78 张牌典** | **羊皮纸典藏主题** |
| ![按元素或关键词筛选牌典](docs/images/library.png) | ![羊皮纸典藏主题的八字排盘界面](docs/images/paper.png) |

牌典支持按大阿卡纳、四元素及关键词筛选。点击牌面，再点击「查看逆位释义」，即可对照正逆位。默认逆位概率为 30%，可在「设置」中调整，也可单独关闭本轮逆位。

### 档案与纪念卡

结果默认自动保存。在「占卜档案」中可以按称呼、问题、卦名或牌名搜索，点星标收藏，点标题回看。点击「导出纪念图」可选择 PNG 的保存位置。[查看纪念卡示例](docs/images/output.png)

窗口基准尺寸为 1140 × 660，屏幕工作区较小时自动等比缩小。右上角可以切换暗夜星盘和羊皮纸典藏主题，也可以关闭洗牌、翻牌和铜钱音效。

## 隐私与可选的 AI 解读

- 本地档案以明文 JSON 储存在 Electron 的 `app.getPath('userData')/arcana.json`，写入时先保存临时文件再重命名。共用电脑时，可在「设置」关闭自动存档。
- 在「设置」填写 OpenAI 兼容接口地址和 API Key。本机免密服务可留空密钥。支持 HTTPS 服务或本机回环 HTTP 服务，地址可止于 `/v1` 或包含 `/chat/completions`。更换服务地址后，应用不会把已保存的密钥发给新地址。
- 「探测模型」只请求模型列表，不发送问题或盘面。服务商未提供列表时，可直接输入模型 ID。「测试连接」会请求一次简短回复，确认能收到流式响应后，点击「保存配置」。
- 点击 AI 解读时，主进程向所选服务发送本次问题和盘面摘要。八字解读包含出生信息，省略称呼。回复会逐段显示，可随档案保存。服务商可能按用量计费。
- 密钥单独通过 Electron [safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage) 加密，系统无法加密时仅在本次会话使用。清除档案与清除接口配置各自独立，已导出的 PNG 保留在原位置。

## 计算与解读依据

仅供传统文化体验和自我反思。日主强弱、喜用神与吉凶倾向均为简化参考。

- **历法** 使用 [lunar-typescript](https://github.com/6tail/lunar-typescript)。可选年份从 1900 年到当前年份，支持农历闰月。按输入的钟表时间计算，立春分年，日柱按午夜换日，未校正真太阳时。十二时辰模式取界面标注的整点，子时取当天 00 时。节气交界或晚子时宜使用精确时间。
- **五行** 四干四支按表层五行等权计数。强弱判断另去掉日干，月支计三份，其余六字各一份。同类与生我合计 6–9 份为偏强，0–3 份为偏弱，其余为中和。偏强取食伤、财，偏弱取印、比劫，中和取明字中较少的两行。该规则未涵盖格局、从格或调候。
- **六爻** 铜钱字面计 2，背面计 3。三枚合计 6 为老阴，7 为少阳，8 为少阴，9 为老阳，老阴和老阳变爻。卦辞与大象辞参照传世[《周易》](https://zh.wikisource.org/zh-hans/周易)，白话解读与吉凶标签为应用内简释。
- **随机性** 洗牌、切牌、正逆位和抛钱使用 `crypto.getRandomValues`。Fisher–Yates 算法打乱全副 78 张牌，扇形区展示其中 30 张，抽中后移出并补位，同一牌阵不会重复抽到同一张牌。

## 从源码运行

项目采用 Electron、TypeScript、electron-vite、React、Tailwind CSS、Framer Motion 和 Zustand。主进程负责文件和网络访问，界面通过预加载脚本暴露的 `window.api` 调用受限接口。渲染进程开启上下文隔离与沙箱，关闭 Node.js 集成。

本项目使用 Node.js 24 和 pnpm 12.4.1。在项目根目录执行下列命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| 命令 | 用途 |
| --- | --- |
| `pnpm icons` | 重新生成 PNG、ICO 和 ICNS |
| `pnpm test` | 运行 Vitest 数据、历法、随机抽牌、文件读写及流式解析测试 |
| `pnpm typecheck` | 检查主进程、预加载、界面、测试与配置的类型 |
| `pnpm build` | 生成生产文件到 out |
| `pnpm start` | 启动已构建的生产文件 |
| `pnpm test:e2e` | 构建后运行 Electron 交互测试，使用独立临时数据目录和本机 SSE 测试服务 |
| `pnpm pack:mac` | 在 Mac 生成本机架构的应用包 |
| `pnpm build:mac` | 在 Mac 依次生成 arm64 和 x64 DMG，检查本地签名与镜像 |
| `pnpm build:win --publish never` | 构建 Windows x64 自选安装目录版和免安装版 |

首次安装依赖和打包需要下载工具。请保留根目录的 `.npmrc` 与 `pnpm-workspace.yaml`。产物生成在 `dist/`，Mac 脚本会在系统临时目录完成签名和镜像验证，避免桌面同步服务引入 Finder 元数据。

## 目录

```text
src/main/                   窗口、数据、加密、PNG 保存、AI 代理
src/preload/                有限且带类型的 window.api
src/shared/                 接口类型和窗口尺寸计算
src/renderer/src/
  components/               命理、塔罗、牌面、档案、设置和星盘
  data/                     78 张塔罗与 64 卦
  engine/                   历法、抽牌、起卦、记录、导出和 Web Audio
  main.tsx  state.ts        界面入口与 Zustand 状态
  style.css  night.png      两套主题与离线背景
tests/  scripts/            单元测试、端到端测试、图标与打包脚本
build/                      打包图标
.github/workflows/build.yml macOS 与 Windows 矩阵构建
```

## 本地验收记录

2026 年 12 月 13 日在 Apple 芯片 Mac 上验证 v1.1.0。

| 检查 | 实测结果 |
| --- | --- |
| Vitest、类型、生产构建 | 21 项测试通过，TypeScript 与生产构建无错误 |
| 桌面端 | 分别从生产构建和只读挂载的 Apple 芯片版 DMG 运行交互测试。验证两套主题、两种窗口尺寸、页面底部提醒、四种牌阵的鼠标和键盘提示、排盘、起卦、抽牌、档案和 PNG 导出 |
| 存储与 AI | 使用独立临时档案和本机模拟接口验证模型探测、自选与手填、换地址时的密钥保护、流式回复、结论高亮和重试回填。镜像测试使用模拟钥匙串，未调用外部付费模型 |
| Mac | 两个 DMG 均通过镜像校验。只读挂载后核对应用版本、架构和本地签名。Intel 版未在 Intel 实机启动 |
| Windows | 两个 x64 EXE 均已交叉构建，NSIS 和内层 7z 测试通过，内置 app.asar 与生产文件匹配。没有在 Windows 实机运行安装向导和应用 |
| 自动构建 | [Desktop 工作流](.github/workflows/build.yml) 支持推送触发和手动运行，分别在 macOS 与 Windows 上构建 |
