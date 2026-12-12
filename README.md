<p align="center">
  <img src="public/seal.svg" width="68" height="68" alt="叩墨方印" />
</p>

<h1 align="center">叩墨 · KouMo</h1>

<p align="center">
  <strong>指尖叩键，墨香成诵</strong> —— 层层递进的英语范文打字记忆工具
</p>

<p align="center">
  <a href="https://vesper751.github.io/KouMo/"><img alt="在线体验" src="https://img.shields.io/badge/在线体验-GitHub%20Pages-286A56?style=flat-square" /></a>
  <a href="https://github.com/vesper751/KouMo/releases"><img alt="桌面版下载" src="https://img.shields.io/badge/下载客户端-Win%20%7C%20macOS-B83B2E?style=flat-square" /></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-1C1B18?style=flat-square" /></a>
  <img alt="本地离线" src="https://img.shields.io/badge/存储-纯本地离线-847E75?style=flat-square" />
</p>

<p align="center">
  <a href="#快速开始">快速开始</a> ·
  <a href="#五阶层层递进背诵法">五阶背诵法</a> ·
  <a href="#主要特性">主要特性</a> ·
  <a href="#界面预览">界面预览</a> ·
  <a href="#本地开发与构建">本地开发</a>
</p>

---

背过很多英语高分范文，合上书提笔还是一片空白？  
因为只用眼睛“看”，很容易产生“我记住了”的错觉，却留不下指尖的肌肉记忆。

**叩墨（KouMo）** 是一款专为英语范文背诵打造的开源打字记忆工具——上传你自己的考研、雅思、托福、四六级范文或英文美文，通过**「摹墨 → 留白 → 引墨 → 译境 → 脱稿」五阶层层递进**，帮你把好文章稳稳敲进肌肉记忆。

- **零门槛**：无需注册登录，无广告打扰，网页打开即用
- **跨平台**：支持网页 / PWA 离线安装，并提供 Windows 与 macOS 原生桌面客户端
- **隐私安全**：全部范文、练习记录与错句本均保存在本地设备，可随时导出 JSON 备份

---

## 快速开始

### 1. 在线网页版（推荐）

直接打开：**[https://vesper751.github.io/KouMo/](https://vesper751.github.io/KouMo/)**

- **支持离线安装（PWA）**：在 Chrome / Edge 地址栏点击「安装」，或在 iOS Safari 选择「添加到主屏幕」，即可像本地应用一样独立窗口运行，断网也能继续背诵。

### 2. 下载桌面客户端（Windows / macOS）

前往 **[GitHub Releases](https://github.com/vesper751/KouMo/releases)** 下载对应安装包（基于 Tauri 2 构建，体积轻巧）：

| 平台 | 下载文件 | 安装说明 |
| --- | --- | --- |
| **Windows (x64)** | `KouMo_*_x64-setup.exe` 或 `.msi` | 双击安装即可使用（Win10/11 需 WebView2 运行时，系统通常已内置） |
| **macOS (Apple Silicon / Intel)** | `KouMo_*_universal.dmg` | 打开 `.dmg`，将 **KouMo** 拖入「应用程序」 |

<details>
<summary>首次打开桌面端若遇到系统安全拦截提示怎么办？</summary>

由于开源个人项目暂未购买商业代码签名证书，首次启动时系统可能会出现未知发布者提醒：
- **Windows**：在 SmartScreen 弹窗中点击「更多信息」→「仍要运行」。
- **macOS**：首次打开若提示无法验证开发者，请前往「系统设置 → 隐私与安全性」点击「仍要打开」，或在终端执行 `xattr -cr /Applications/KouMo.app`。
- 网页版与桌面端数据相互独立，可通过软件右上角「数据备份」导出/导入 JSON 无缝迁移。

</details>

---

## 五阶层层递进背诵法

同一篇范文，系统帮你铺好由浅入深的五级阶梯。每一阶撤去一层提示，也可以随时自由跳级：

| 阶段 | 模式 | 界面提示 | 练习目标 |
| --- | --- | --- | --- |
| **一 · 摹墨** | 影印跟打 | 浅色英文原文 + 中文译文 | 照着原文敲击覆盖，逐字实时校对，建立语感与拼写节奏 |
| **二 · 留白** | 智能挖空 | 保留句型骨架 + 中文译文 | 优先挖去 `**重点词块**` 与长实词（可选 `30% / 50% / 70%`），填对自动跳格 |
| **三 · 引墨** | 首字母提示 | 单词首字母、标点 + 中文译文 | 隐藏拼写，引导大脑主动回忆完整单词 |
| **四 · 译境** | 看中默英 | 仅当前句中文（可选词数横线） | 撤去全部英文，逐句凭中文意思盲打默写 |
| **五 · 脱稿** | 全篇盲默 | 整篇空白稿纸（可展开全文中文） | 模拟考场全篇默写，交卷后生成逐词 Diff 批改、准确率与 WPM |

---

## 主要特性

- **自由导入与智能中英对齐**：支持双栏粘贴（左英右中）、中英交替粘贴，或直接拖入 `.txt` / `.md` / `.json` 文件；自动按句拆分并支持手动合并、拆分、微调句对（中文可留空）。
- **核心词块优先考察**：在原文中用 `**重点表达**` 标注加分句型或搭配，阅读时高亮展示，「留白」模式会优先将其挖空考察。
- **琢句重练（错句攻坚本）**：自动统计每一句的失误与求助次数，每轮结算后可一键**仅重练薄弱句**，直到全部零失误通过。
- **艾宾浩斯温习提醒**：按 `1 / 2 / 4 / 7 / 15` 天记忆周期，在文库自动标注「今日待温习」篇目。
- **专注舒适的打字手感**：
  - 宣纸素笺（浅色）与松烟夜读（深色护眼）双主题切换
  - 宽松模式（忽略大小写与标点）与严格模式（考场标准）随时切换
  - 原生合成轻柔键音 + 浏览器语音朗读（支持英音/美音、语速与自动跟读）
- **数据完全归你所有**：所有数据保存在本地 IndexedDB / localStorage，支持整库与单篇 JSON 随时导出迁移。

### 练习快捷键

| 快捷键 | 功能 |
| --- | --- |
| `Tab` | 提示当前卡壳单词的下一个字母（连按可补全整词） |
| `Enter` | 1～4 阶核对并进入下一句；第 5 阶输入换行 |
| `Ctrl + Space` | 朗读当前英文句子 |
| `Ctrl + Enter` | 核对当前句，或在「脱稿」模式直接交卷 |

---

## 界面预览

<p align="center">
  <img src="docs/images/library-paper.png" width="48%" alt="文库主页 · 宣纸素笺" />
  <img src="docs/images/library-night.png" width="48%" alt="文库主页 · 松烟夜读" />
</p>
<p align="center">
  <img src="docs/images/stage-shadow.png" width="48%" alt="第一阶 · 摹墨跟打" />
  <img src="docs/images/report-diff.png" width="48%" alt="第五阶 · 脱稿逐词批改" />
</p>

---

## 本地开发与构建

### 环境要求
- Node.js `>= 20`（推荐 22 LTS 或 24）
- 如需本地编译 Tauri 桌面客户端，另需安装 Rust 工具链与对应平台依赖（参见 [Tauri 环境指南](https://v2.tauri.app/start/prerequisites/)）

### 常用命令

```sh
# 安装依赖
npm ci

# 启动网页端开发服务器
npm run dev

# 运行核心引擎单元测试
npm test

# 类型检查 + 生产构建（含 PWA 预缓存清单）
npm run build
```

<details>
<summary>展开查看：桌面端本地开发与 GitHub Actions 自动发版说明</summary>

```sh
# 启动 Tauri 桌面端调试窗口（需占用 5173 端口）
npm run tauri:dev

# 本地打包 Windows 安装包 (.exe / .msi)
npm run tauri:build -- --bundles nsis,msi -- --locked

# 本地打包 macOS Universal 安装包 (.dmg)
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npm run tauri:build -- --target universal-apple-darwin --bundles dmg -- --locked
```

仓库内置两条 GitHub Actions 工作流：
- `.github/workflows/deploy.yml`：推送 `main` 分支自动构建并部署网页版到 GitHub Pages。
- `.github/workflows/release.yml`：推送版本标签（如 `git tag v1.0.1 && git push origin v1.0.1`）后自动在云端同时编译 Windows `.exe` / `.msi` 与 macOS Universal `.dmg` 并上传至 Releases。

</details>

---

## 技术栈与致谢

- **技术栈**：React 19 · TypeScript · Vite · Tailwind CSS v4 · Lucide Icons · Tauri 2
- **开源协作**：本项目由 **Vesper** 发起设计与统筹，结合 AI 协作完成研发与视听打磨。
- **欢迎贡献**：如果你在备考或使用过程中遇到问题、有新的记忆模式想法，欢迎提交 [Issue](https://github.com/vesper751/KouMo/issues) 或 Pull Request！

---

<p align="center">
  叩墨 (KouMo) · Crafted by <strong>Vesper</strong> · <a href="LICENSE">MIT License</a>
</p>
