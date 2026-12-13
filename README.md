## v1.1.0 更新内容

- **自己选模型。** 在「设置」填写接口地址和密钥，点击「探测模型」后从列表选择。服务商未提供列表时仍可手填模型 ID。探测只读取列表，点「测试连接」可检查流式对话，确认后点「保存配置」。切换服务地址时不会自动沿用旧密钥。
- **先给判断，再解释依据。** 对「会不会」「对不对」「能不能」和二选一问题，新版提示词要求 AI 先表明倾向，再结合盘面说明理由和建议。界面突出显示首行结论。实际回答取决于所选模型。
- **信息不足时可以重新提问。** 看到「本次无法判断」时，点「重新抽牌」「重新起卦」或「重新排盘」可带回原问题、牌阵或出生资料。原档案保留，重试不会自动请求 AI。
- **选牌阵前就能看说明。** 鼠标悬停或按 Tab 键聚焦任一牌阵，气泡会说明它适合的问题和每个牌位的含义。四种牌阵均支持。
- **两套主题都增加了页底提醒。** 本应用的解读仅供参考，请结合实际情况独立判断。

## 下载安装

升级前请先退出旧版。Mac 用户可在「关于本机」中查看芯片类型。

| 系统 | 下载 |
| --- | --- |
| macOS · Apple 芯片 | [arm64 DMG](https://github.com/UserHUADF/arcana-fate/releases/download/v1.1.0/Arcana-Fate-1.1.0-arm64.dmg) |
| macOS · Intel | [x64 DMG](https://github.com/UserHUADF/arcana-fate/releases/download/v1.1.0/Arcana-Fate-1.1.0-x64.dmg) |
| Windows x64 | [安装版 EXE](https://github.com/UserHUADF/arcana-fate/releases/download/v1.1.0/Arcana-Fate-Setup-1.1.0-x64.exe) · [免安装便携版 EXE](https://github.com/UserHUADF/arcana-fate/releases/download/v1.1.0/Arcana-Fate-Portable-1.1.0-x64.exe) |

可用 [SHA-256 校验清单](https://github.com/UserHUADF/arcana-fate/releases/download/v1.1.0/SHA256SUMS.txt) 核对下载文件。macOS 版采用临时签名，未经 Apple 公证。Windows 版未使用发布证书，系统可能提示无法验证发布者。

## 验证范围

21 项单元测试、类型检查和生产构建通过。在 Apple 芯片 Mac 上从 DMG 运行了交互测试，AI 功能使用本机模拟接口。两个 DMG 均已检查镜像、架构和签名。两个 Windows 包均已检查内外层压缩包和应用内容。Intel Mac 与 Windows 尚未进行实机启动测试。

[图文使用说明](https://github.com/UserHUADF/arcana-fate/blob/v1.1.0/README.md) · [与 v1.0.0 的代码差异](https://github.com/UserHUADF/arcana-fate/compare/v1.0.0...v1.1.0)
