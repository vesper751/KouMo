<p align="center"><img src="public/seal.svg" width="64" height="64" alt="叩墨方印"></p>
<h1 align="center">叩墨 · KouMo</h1>
<p align="center">指尖叩键，墨香成诵 —— 层层递进的英语范文打字记忆工具</p>
<p align="center">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-C84B31"></a>
  <img alt="React + TypeScript" src="https://img.shields.io/badge/React-TypeScript-2E6F5E">
  <img alt="GitHub Pages" src="https://img.shields.io/badge/Deploy-GitHub%20Pages-1F2328">
</p>

## 在线练习与离线安装

从文库打开一篇范文即可开始练习。[打开叩墨在线版](https://vesper751.github.io/KouMo/)

首次联网访问时，叩墨会缓存当前版本的页面、脚本、样式和图标。在 Chrome 或 Edge 的地址栏或浏览器菜单选择安装应用，在 iPhone/iPad 上可从 Safari 的分享菜单选择「添加到主屏幕」。首次缓存完成后，可以断网关闭应用、重新打开并继续练习。联网获取新版本后，关闭所有叩墨窗口并重新打开即可启用更新。

## 下载桌面客户端

前往 [GitHub Releases](../../releases) 选择已公开版本，展开 **Assets**。网页、浏览器安装的 PWA，以及原生桌面版共享同一套练习功能。桌面客户端将网页资源嵌入安装包，启动时直接读取本地文件。

| 平台 | 下载与安装 |
| --- | --- |
| Windows x64 | 下载 `.exe` 安装向导或 `.msi` 安装包，任选一种安装。系统需要 WebView2 Runtime。 |
| macOS，Apple Silicon / Intel | 下载 Universal `.dmg`，打开后将 KouMo 拖入「应用程序」。 |

默认流水线生成的 Windows 包无 Authenticode 签名，macOS 包采用 ad-hoc 签名且未经 Apple 公证，系统可能提示发布者验证或限制启动。桌面版首次使用有自己的文库；从网页版迁移时，在「数据备份」导出 JSON，再到桌面端恢复。

## 从看着打，到合卷写

同一篇范文可以练五次，每一次撤去一层提示。熟悉的文章可以直接跳到默写，卡住的句子可以单独留下再练。

| 阶段 | 看见什么 | 写下什么 |
| --- | --- | --- |
| 一 · 摹墨 | 浅色英文与中文翻译 | 逐字覆盖原文，随打随校 |
| 二 · 留白 | 保留句型骨架，优先挖去重点词块 | 只补空缺，可选 30%、50%、70% |
| 三 · 引墨 | 单词首字母、标点与译文 | 还原每个词的完整拼写 |
| 四 · 译境 | 当前句的中文，可开启词数横线 | 逐句写出英文 |
| 五 · 脱稿 | 空白稿纸，可展开全文中文 | 整篇交卷，查看逐词批改、准确率、WPM 与用时 |

## 文库与练习设计

- **收进自己的范文**　分栏粘贴原文与翻译，或逐行中英交替粘贴。可拖入 TXT、Markdown 或 JSON，在校对页拆分、合并、增删句对。中文可留空。
- **留下值得记的表达**　在原文写下 `Good writing begins with **a keen eye for detail**.`，阅读时会突出显示词块，留白练习优先挖去标出的词。内置《A Borrowed Garden》和《A Margin for Doubt》，各有六组中英句对。
- **找回薄弱句**　按句记录误键和提示。每轮结束后只重练出错或求助的句子。文库按 1、2、4、7、15 天的间隔提示温习。
- **选择练习环境**　宣纸素笺与松烟夜读两种配色。支持宽松或严格校验、合成键音、英美音与朗读语速选择。可用语音取决于浏览器及系统语音包。
- **保存与带走**　文库与练习记录存入 IndexedDB，偏好保存在 localStorage。版本化 JSON 备份包含两者，可用于换浏览器或换设备。

| 练习快捷键 | 用途 |
| --- | --- |
| Tab | 在输入区提示当前词的下一个字母，计一次求助 |
| Enter | 前四阶核对或进入下一句，第五阶输入换行 |
| Ctrl + Space | 朗读当前英文句 |
| Ctrl + Enter | 核对当前句，或在全篇模式交卷 |

## 本地运行

使用 Node.js 20 或更高版本，Pages 工作流使用 Node.js 24。在项目根目录执行：

```sh
npm ci
npm test
npm run dev
```

打开终端显示的本地地址。检查类型、生成并预览生产构建：

```sh
npm run build
npm run preview
```

## 发布到 GitHub Pages

1. 将项目文件连同 `package-lock.json` 推入 GitHub 仓库的 `main` 分支。
2. 在 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 打开 **Actions → Deploy KouMo to Pages → Run workflow**。之后推送到 `main` 会自动部署。
4. 在成功的部署任务中打开 **github-pages** 地址。资源使用相对路径，仓库可以自由命名。

开发服务器用于热更新。验证离线行为请使用 `npm run build` 和 `npm run preview`，或访问 HTTPS 的 Pages 站点。首次打开生产版，在浏览器开发者工具 **Application → Service Workers** 确认 worker 已激活，再切到 Offline 并刷新。缓存按部署路径和文件内容版本隔离；文库、轮次与偏好继续由 IndexedDB / localStorage 保存。

## 导入、校对与备份

1. 打开 **导入范文**。已有中英两份文本时选「分栏粘贴」，一句英文紧跟一行中文时选「交替粘贴」。也可以拖入 UTF-8 编码的 TXT、Markdown 或叩墨 JSON。Markdown 的首行一级标题可直接用作篇名。
2. 在校对页编辑任意一行。句数不一致时，多出的内容会留在单独的行里。英文可以单独保存，只有中文的行需要补写英文、合并或移除。
3. 点击「拆分」，分别在英文与中文栏放置光标，预览竖线后确定。拆开重点词块会在两侧保留标记。编辑已有范文时，仅正文或译文改动会更新内容版本。
4. 在文库按标题、正文或标签搜索，打开一篇可查看双语全文、编辑、试听本地英语语音或导出单篇 JSON。没有英语语音包的 WebView 会安静地跳过朗读。
5. 「数据备份」导出全部范文、练习历史与偏好。恢复时先校验格式，显示篇数和轮数，确认后以一次 IndexedDB 事务替换整个文库。删除全部范文后，刷新会保留空文库。

**两种 JSON 的用途**　`koumo-essay` 分享单篇内容，导入后可校对并另存为新文章。`koumo-backup` 迁移完整文库，保留 ID、内容版本、记录和偏好。两种格式均带 `schemaVersion: 1`，导出的文件可直接作为范本。

**本地数据**　IndexedDB 保存文库和已提交的偏好快照，localStorage 缓存用户偏好。存储按浏览器来源隔离。更换域名、浏览器或迁移到未来的桌面版时，可通过 JSON 备份转移数据。

## 练习与结算

在精读页点选任一阶段，或从浓墨色按钮进入下一未通关阶段。逐句练习中按 Enter 或 Ctrl + Enter 核对，译境在答案完整时会自动过句。在输入框中按 Tab 逐字揭示提示，Shift + Tab 可移出输入框。

前四阶的准确率按参与校验的输入字符计算，修正后仍保留误键记录。脱稿按整篇词序对齐，准确率为正确词数除以所有批改项数（含多词和漏词）。同一位置有多种最短编辑路径时，优先保留更多完全匹配的单词。WPM 将实际输入的五个字符计作一词，从首次输入、求助或核对计时，页面隐藏时暂停。

结算页可反复重练有失误或求助记录的句子。每次专项练习只取上一轮仍薄弱的句子。整篇通关每阶增加 20% 掌握度，专项成绩单独记录。运行 `npm test` 可复核批改与挖空规则。

## 本地开发与打包桌面版

前端测试和生产构建只需要 Node.js 与 npm。开发桌面端时，另行安装稳定版 Rust（含 Cargo）。Windows 选择 MSVC 工具链，并安装 Visual Studio C++ Build Tools、Windows SDK 和 WebView2。macOS 安装 Xcode Command Line Tools。各平台的安装步骤见 [Tauri 官方环境准备指南](https://v2.tauri.app/start/prerequisites/)。

```sh
npm ci
npm exec -- tauri info
npm run tauri:dev
```

桌面开发命令会启动 Vite 并打开原生窗口，请为它留出本机的 5173 端口。构建会自动执行前端生产构建。Windows x64 开发机运行以下命令：

```sh
npm run tauri:build -- --bundles nsis,msi -- --locked
```

在 Mac 上生成同时支持两种芯片的安装包：

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npm run tauri:build -- --target universal-apple-darwin --bundles dmg -- --locked
```

Windows 本机构建产物在 `src-tauri/target/release/bundle/` 的 `nsis/` 和 `msi/` 中。Universal DMG 位于 `src-tauri/target/universal-apple-darwin/release/bundle/dmg/`。默认安装包版本取自根目录的 `package.json`。

## GitHub Actions 桌面发版

把完整源码（包括两个锁文件及图标）推入自己的 GitHub 仓库后，在准备发布的提交上打标签。例如：

```sh
git tag v1.0.0
git push origin v1.0.0
```

也可以在 **Actions → Build desktop release → Run workflow** 选择发布分支并填写标签名。使用 `v主版本.次版本.修订号`；已有标签必须指向所选提交。工作流在临时检出中将应用版本设为标签版本，并行运行测试、构建 Windows x64 和 macOS Universal 安装包。本机无需安装 Rust 或拥有 Mac。

两个平台都成功且 EXE、MSI、DMG 齐备后，工作流会把三份安装包上传到同一份 **Release 草稿**。维护者可在 Releases 中下载安装包验收，再点 **Publish release** 对外发布。同一提交可以重跑来补全草稿，已公开的版本需使用新标签发版。自托管排错时可对照 [Tauri 的 GitHub 构建说明](https://v2.tauri.app/distribute/pipelines/github/)。

## 贡献与许可

欢迎通过 Issue 提供复现步骤、平台和浏览器版本，或通过 Pull Request 改进代码、范文与翻译。提交前运行 `npm test` 和 `npm run build`。桌面壳修改请同时验证相应平台的启动、导入导出与离线练习。

作者 **Vesper**。本项目以 [MIT License](LICENSE) 开源，Copyright (c) 2026 Vesper。

---

叩墨 (KouMo) · Crafted by Vesper · MIT Open Source

[MIT License](LICENSE) · [安装包与发行说明](../../releases)
