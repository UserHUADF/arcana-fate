<h1 align="center">
  <img src="docs/images/masthead.svg" width="360" alt=""><br>
  星宿秘境　Arcana&nbsp;&amp;&nbsp;Fate
</h1>

<p align="center">
  排八字、起六爻、查黄历、抽塔罗。<br>
  离线可用，无需注册，档案留在本机。
</p>

<div align="center">

**[下载 v2.0.0-beta.1 预发布版](https://github.com/UserHUADF/arcana-fate/releases/tag/v2.0.0-beta.1)** · [校验清单](https://github.com/UserHUADF/arcana-fate/releases/download/v2.0.0-beta.1/SHA256SUMS.txt)

<table>
  <tr>
    <th width="266">Windows x64</th>
    <th width="266">macOS</th>
  </tr>
  <tr align="center">
    <td><a href="https://github.com/UserHUADF/arcana-fate/releases/download/v2.0.0-beta.1/Arcana-Fate-Setup-2.0.0-beta.1-x64.exe"><strong>安装版</strong></a><br><sub>EXE · 106 MB</sub></td>
    <td><a href="https://github.com/UserHUADF/arcana-fate/releases/download/v2.0.0-beta.1/Arcana-Fate-2.0.0-beta.1-arm64.dmg"><strong>Apple 芯片</strong></a><br><sub>DMG · 111 MB</sub></td>
  </tr>
  <tr align="center">
    <td><a href="https://github.com/UserHUADF/arcana-fate/releases/download/v2.0.0-beta.1/Arcana-Fate-Portable-2.0.0-beta.1-x64.exe"><strong>免安装版</strong></a><br><sub>EXE · 97.6 MB</sub></td>
    <td><a href="https://github.com/UserHUADF/arcana-fate/releases/download/v2.0.0-beta.1/Arcana-Fate-2.0.0-beta.1-x64.dmg"><strong>Intel 芯片</strong></a><br><sub>DMG · 119 MB</sub></td>
  </tr>
</table>

[安装](#安装说明) · [界面预览](#快速上手) · [升级备份](#档案和升级) · [开发](#从源码运行)

</div>

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/images/paper.png">
  <img src="docs/images/birth.png" alt="八字排盘界面，右侧山水图上的十二时辰盘已选中午时" width="100%">
</picture>

<p align="center">
  <a href="docs/images/birth.png">暗夜星盘</a>　·　<a href="docs/images/paper.png">羊皮纸典藏</a>　·　<a href="docs/images/small-birth.png">窄窗布局</a>
</p>

## 安装说明

**从旧版升级前**，请先退出应用并[备份 `arcana.json`](#档案和升级)。新旧版本共用本机档案，免安装版也会写入同一目录。

- **Windows**　下载「安装版」后运行安装程序，按提示选择目录。只想直接启动应用，可选「免安装版」。
- **macOS**　打开苹果菜单里的「关于本机」。芯片为 Apple M 系列时选「Apple 芯片」，处理器为 Intel 时选「Intel 芯片」。打开 DMG，把「星宿秘境」拖入「应用程序」。

Windows 程序未使用发布证书签名。macOS 应用采用临时签名，未经 Apple 公证。系统可能提示未知开发者或阻止启动。

<details>
<summary><strong>如何校验下载文件</strong></summary>

下载 [SHA-256 清单](https://github.com/UserHUADF/arcana-fate/releases/download/v2.0.0-beta.1/SHA256SUMS.txt)，在安装包所在的目录打开终端。以下命令分别以 Windows 安装版和 Apple 芯片版为例，其他版本请替换文件名。

**Windows PowerShell**

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Arcana-Fate-Setup-2.0.0-beta.1-x64.exe
```

**macOS 终端**

```sh
shasum -a 256 Arcana-Fate-2.0.0-beta.1-arm64.dmg
```

将结果与清单中同名文件的摘要逐字对照，字母大小写不影响比较。若不一致，请重新下载。

</details>

## 快速上手

打开「八字排盘」，选择公历或农历，在时辰盘上点选「午」，再点「开始排盘」即可查看四柱和八步大运。时辰盘支持方向键，也可以直接选定小时和分钟。

点右上角的太阳或月亮切换主题。下图均截自桌面程序，点击可查看原图。

| 暗夜星盘 | 羊皮纸典藏 |
| :---: | :---: |
| [![四柱命盘和五行分布](docs/images/chart.png)](docs/images/chart.png)<br>**八字排盘**<br>四柱与五行分布 | [![黄历选中正月初一，显示本周日期和节气](docs/images/today.png)](docs/images/today.png)<br>**今日黄历**<br>逐周翻看农历 |
| [![写下关于作品展的问题，准备投掷三枚铜钱](docs/images/coins.png)](docs/images/coins.png)<br>**六爻起卦**<br>逐次或连续投钱 | [![山火贲变天山遁，三条动爻以朱色标出](docs/images/hexagram.png)](docs/images/hexagram.png)<br>**卦象对照**<br>查看动爻和变卦 |
| [![从扇形牌堆中抽取二选一牌阵的第三张牌](docs/images/fan.png)](docs/images/fan.png)<br>**仪式占卜**<br>从扇形牌堆抽牌 | [![五张牌全部翻开，两种选择的过程和结果并排显示](docs/images/spread.png)](docs/images/spread.png)<br>**牌阵解读**<br>点选牌面看牌义 |

- **[78 张牌典](docs/images/library.png)**　按元素、牌名或关键词查找原创牌面，翻转卡牌对照正逆位，按左右方向键翻阅筛选结果。
- **[占卜档案](docs/images/history.png)**　用空格分隔多个关键词，结合类型和收藏筛选。点开记录可以回看解读，也能导出 [PNG 纪念卡](docs/images/output.png)。
- **[设置](docs/images/settings.png)**　调整音效、逆位概率和自动存档，管理本地备份，或配置[可选的 AI 解读](#可选的-ai-解读)。

黄历可查询 1900 至 2100 年的农历、节气、宜忌和方位，点标题栏日期可回到今天。切换页面会保留出生资料、起卦和抽牌进度，退出时不会把这些草稿写入档案。

<details>
<summary><strong>四种牌阵</strong> · 查看张数和牌位</summary>

在[牌阵选择页](docs/images/tarot.png)悬停、按 Tab 聚焦或点击，即可预览用途和牌位顺序。默认逆位概率为 30%，也可单独关闭本轮逆位。洗牌、切牌、抽牌后，可逐张翻牌或一次揭示。

| 牌阵 | 张数 | 牌位 |
| --- | ---: | --- |
| 每日指引 | 1 | 核心启示 |
| 圣三角牌阵 | 3 | 过去、现在、未来 |
| 二选一决策 | 5 | 现状、A 的过程与结果、B 的过程与结果 |
| 维纳斯之爱 | 5 | 你的状态、对方状态、关系现状、阻碍挑战、未来走向 |

</details>

<details>
<summary><strong>快捷键</strong> · 切换页面、查找、抽牌与保存</summary>

窗口可以调整大小或最大化。窄窗下侧栏收起为图标，悬停可查看名称和快捷键。动效遵循系统的减少动态效果设置。

| Windows | macOS | 作用 |
| --- | --- | --- |
| Ctrl + 1 至 7 | ⌘ + 1 至 7 | 按侧栏顺序打开七个页面 |
| Ctrl + F | ⌘ + F | 在牌典或档案中选中搜索框 |
| Ctrl + S | ⌘ + S | 保存正在查看的结果 |
| Alt + ← | Option + ← | 从结果返回，或从设置回到原解读 |
| ←、→、Home、End | ←、→、Home、End | 在抽牌扇面移动焦点，按 Enter 或空格抽牌 |
| Esc | Esc | 关闭牌义或取消确认操作 |

</details>

## 档案和升级

关闭应用后，在本机的[默认数据目录](https://www.electronjs.org/docs/latest/api/app#appgetpathname)里找到 `arcana.json`。

- **Windows**　在文件资源管理器的地址栏输入 `%APPDATA%\arcana-fate`。
- **macOS**　在访达中按 ⌘ + Shift + G，输入 `~/Library/Application Support/arcana-fate`。

1. **升级前**，把 `arcana.json` 复制到其他位置。保留这份原文件，以便回退。
2. **打开新版**，进入「占卜档案」检查记录。只读回看 v1.0 或 v1.1 档案不会改写原文件。下次成功写入时才会补上格式版本。切换主题、收藏和删除也会写入文件。
3. **如果要回退**，先导出需要保留的新记录，退出应用，再用升级前的副本还原 `arcana.json`，然后启动 [v1.1.0 正式版](https://github.com/UserHUADF/arcana-fate/releases/tag/v1.1.0)。

新结果默认自动保存。共用电脑时，可在「设置」关闭「自动存入档案」。遇到损坏或更高版本的档案，应用会暂停写入。修复或还原文件后，点击「重新读取」。

<details>
<summary><strong>备份、合并与清除</strong> · 在「设置 → 本地数据」中操作</summary>

- **导出备份**　会生成明文 JSON，包含问题、盘面、收藏和已保存的 AI 回复。接口配置、密钥和偏好不会随备份导出。请妥善保管备份和导出的图片。
- **导入备份**　支持备份文件或旧版 `arcana.json`，上限为 64 MiB。[确认窗口](docs/images/merge.png)会列出新增和重复数量。相同编号保留本机版本，任一记录损坏都会取消整批导入。
- **清除档案**　需要再次确认。接口配置、外部备份和已导出的纪念图会保留。

</details>

## 可选的 AI 解读

排盘、起卦、黄历和塔罗解读都能离线使用。只有主动连接 AI 服务时，才需要配置接口。

1. 在「设置」填写 OpenAI 兼容接口地址。支持 HTTPS 和本机回环 HTTP，地址可止于 `/v1`，也可包含 `/chat/completions`。本机免密服务可以留空密钥。
2. 点击[探测模型](docs/images/models.png)，或手动填写模型 ID。探测仅请求列表。「测试连接」会请求一次简短的流式回复。确认后点击「保存配置」。
3. 在结果页主动发起解读。本次问题和盘面摘要将发给选中的服务。八字盘包含出生信息，省略称呼。服务商可能按用量计费。可随时停止，切页也会取消请求。

解读有结论时会[单独显示结论](docs/images/answer.png)。若模型无法判断，可[回填原问题重试](docs/images/retry.png)。示例截图均使用本机模拟接口。

本机档案以明文保存。密钥由主进程通过 Electron `safeStorage` 加密后存储，无法加密时只在本次会话使用。更换接口地址需要重新输入密钥或先清除原配置。

## 计算口径

本应用供传统文化体验和自我反思使用，内置 64 卦及中文解读。结果仅供参考。

<details>
<summary><strong>历法、五行、六爻与抽牌规则</strong></summary>

- **历法**使用 [lunar-typescript](https://github.com/6tail/lunar-typescript)。出生年份可选 1900 年至当前年份，支持农历闰月。按输入的钟表时间计算，立春分年、午夜换日，未校正真太阳时。时辰模式取标注整点，子时取当日 00 时。
- **五行**按四干四支的表层五行等权计数。强弱判断去掉日干，月支计三份，其余六字各一份。同类和生我合计 6 至 9 份为偏强，0 至 3 份为偏弱，其余为中和。喜用参考未涵盖格局、从格和调候。
- **六爻**字面计 2，背面计 3。三枚合计 6 为老阴、7 为少阳、8 为少阴、9 为老阳。老阴和老阳为动爻。卦辞与大象辞参照传世[《周易》](https://zh.wikisource.org/zh-hans/周易)，白话解读与吉凶标签为应用内简释。
- **抽牌**使用 `crypto.getRandomValues` 和 Fisher–Yates 洗牌。扇面呈现 30 个可选位置，从 78 张牌中不重复抽取，抽后补位。

</details>

## 从源码运行

请使用 Node.js 24 和 pnpm 12.4.1。以下命令会检出重构分支。如果已在该分支的根目录，直接执行最后两条命令即可。

```sh
git clone --branch refactor/arcana-desktop --single-branch https://github.com/UserHUADF/arcana-fate.git
cd arcana-fate
pnpm install --frozen-lockfile
pnpm dev
```

| 命令 | 用途 |
| --- | --- |
| `pnpm check` | 依次运行 TypeScript、Vitest 和生产构建 |
| `pnpm start` | 打开已经构建的应用 |
| `pnpm test:e2e` | 构建后启动 Electron，用临时目录和本机模拟服务验证完整流程、旧档与备份 |
| `pnpm test:layout` | 构建后验证双主题、三种尺寸、七个页面、快捷键及全部牌阵 |
| `pnpm icons` | 重新生成 PNG、ICO 和 ICNS 应用图标 |
| `pnpm build:win --publish never` | 在 Windows 生成 x64 安装版与免安装版，输出到 `dist` |
| `pnpm build:mac` | 在 macOS 生成 arm64 与 x64 DMG，执行临时签名和镜像校验 |
| `pnpm pack:mac` | 在 macOS 打包当前架构的应用目录 |

项目使用 Electron、electron-vite、TypeScript、React、Zustand 和原生 CSS。`src/domain` 实现排盘、起卦、牌阵与档案规则，`src/shared` 定义通信接口，`src/main` 管理文件、窗口、凭据和网络，`src/preload` 公开受限命令。界面入口位于 `src/renderer/src/app`，各功能分布在 `features` 下。

[重构方案](docs/refactor-plan.md) · [山水插图](docs/artwork.md) · [本机测试记录](docs/verification.md) · [桌面构建工作流](.github/workflows/build.yml) · [双平台构建](https://github.com/UserHUADF/arcana-fate/actions/runs/51893160972) · [预发布校验](https://github.com/UserHUADF/arcana-fate/actions/runs/51955913961)

[反馈问题](https://github.com/UserHUADF/arcana-fate/issues)时，请注明系统、应用版本和复现步骤。截图中请遮盖出生信息、个人问题和接口密钥。
