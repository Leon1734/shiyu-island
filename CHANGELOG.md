# Changelog

本项目采用语义化版本记录「诗屿（Shiyu Island）」的功能演进。核心 30 首精选诗文（[public/poems.js](public/poems.js)）与学习进度结构（[public/progress-store.js](public/progress-store.js)）自发布以来保持严格兼容与零破坏。

## [0.27.0] - 2026-12-26

### Added
- **四档微调 TTS 朗读语速与试听**：[public/speech.js](public/speech.js) 新增 `rates`（轻柔 `0.68×` / 舒缓 `0.80×` / 常速 `0.95×` / 轻快 `1.08×`）、`isRateId` 与 `resolveRate`；精读课（`#speech-rate`）、藏书阁（`#anthology-rate`）与设置弹窗（`data-speech-rate` + `试听当前语速`）全面联动，安卓端通过原生 `SharedPreferences` 持久化。
- **Android 15（API 35）安全区可切换设置**：[MainActivity.java](android/src/com/shiyuisland/app/MainActivity.java) 新增 `SharedPreferences("shiyu_shell_prefs")` 与 `isSafeAreaEnabled` / `setSafeAreaEnabled` 接口，切换后即时调用 `requestApplyInsets()` 在全面屏安全区留白与沉浸显示之间切换；保持零权限、禁备份与禁明文。
- **启蒙古文扩充至 40 篇（全库 668 篇）**：在只读上游 `poetry.db`（279,547,904 字节零修改）上新增 10 篇经典：`c031`《幼学琼林 · 天文星象（节选）》、`c032`《幼学琼林 · 岁时节令（节选）》、`c033`《观沧海》、《c034`《龟虽寿》、《c035`《童趣》、《c036`《共工触怒不周山》、《c037`《狼》、《c038`《伤仲永》、《c039`《三峡》、《c040`《马说》（18 蒙学 + 22 古文，原有 `c001`–`c030` 保持不变）。
- **精编赏析扩至 129 篇 & 多音字扩至 45 篇/101 处**：[public/appreciation.js](public/appreciation.js) 新增 `c031`–`c040` 10 篇古文赏析与 20 首高频唐诗宋词（10 唐 + 10 宋）精编赏析（总数 40 古文 + 80 唐宋 + 9 精读联动 = **129 篇精编** + 539 篇导览）；[public/pronunciation.js](public/pronunciation.js) 新增 8 篇启蒙古文 19 处多音字提示（全库 **45 篇、101 处提醒，含 23 处 `caution`**）。
- **APK 升级**：重建零权限离线安装包 `releases/shiyu-island-v0.27.0-android.apk`（`versionCode 2700`）。

## [0.26.0] - 2026-12-26

### Added
- **Android 原生离线朗读（TextToSpeech）**：[MainActivity.java](android/src/com/shiyuisland/app/MainActivity.java) 内置系统 `TextToSpeech` 中文语音桥（`isTtsReady`/`speak`/`stopSpeak`）及 `UtteranceProgressListener` 事件回传；[public/speech.js](public/speech.js) 与 [public/app.js](public/app.js) 优先调用原生离线引擎，未就绪或非安卓环境自动无感回退至 Web Speech API，支持语速 `0.72` / `0.92`、停止中断与过期回调隔离。
- **Android 15（API 35）安全区适配**：`WebView` 绑定 `setOnApplyWindowInsetsListener`，适配 edge-to-edge 状态栏、导航栏与刘海区，避免内容被系统栏遮挡。
- **纸上共读卡 2.0「附赏析解读」开关**：[public/paper.js](public/paper.js) 与 [public/paper.css](public/paper.css) 新增可选纯内存开关 `#paper-anthology-notes`，支持在预览、打印与离线 HTML 导出中附带精编「赏析解读」或「阅读导读」（含白话大意、重点词句、赏析与亲子共读一问），保持严格 CSP 与全字段 XSS 转义。
- **GitHub Actions CI 与安卓静态回归测试**：新增 [.github/workflows/ci.yml](.github/workflows/ci.yml)（Node 22 自动执行离线包同步与全量测试）及 [tests/android-check.cjs](tests/android-check.cjs)（回归套件增至 **22 / 22**）。
- **APK 升级**：重建零权限离线安装包 `releases/shiyu-island-v0.26.0-android.apk`（`versionCode 2600`）。

## [0.25.0] - 2026-12-14

### Added
- **原生离线安卓 APK 交付**：新增零外部依赖原生 Android WebView 壳工程（[android/](android/)）与构建脚本 [tools/build-android.cjs](tools/build-android.cjs)（`npm run build:apk`），产出无网络权限、支持本地备份导出/导入与系统打印存 PDF 的安装包 `releases/shiyu-island-v0.25.0-android.apk`。
- **增补 6 篇经典入门古文故事**：`c025`《世说新语 · 咏雪》、`c026`《世说新语 · 陈太丘与友期行》、`c027`《桃花源记（节选）》、`c028`《小石潭记（节选）》、`c029`《湖心亭看雪》、`c030`《愚公移山（节选）》，启蒙古文增至 30 篇（16 蒙学 + 14 古文），全库自由馆藏达 658 篇。
- **蒙学韵文拍手节奏**：[public/rhythm.js](public/rhythm.js) 新增 `breaksForMengxue`（支持《三字经》《千字文》《弟子规》《声律启蒙》等 3/4/5/6/7 言及对韵切分），[public/anthology.js](public/anthology.js) 为蒙学提供「拍手节奏 开/关」。
- **配套赏析与多音字**：新增 `c025`–`c030` 逐篇精编赏析（精编总数达 99 篇）及 6 篇 12 处多音字提示（累计覆盖 37 篇 82 处）。
- **发布准备**：新增 `.gitignore`、`CHANGELOG.md` 与 [docs/安卓APK打包说明.md](docs/安卓APK打包说明.md)。

## [0.24.0] - 2026-12-14

### Added
- **启蒙古文多音字小贴士联动**：为 `c001`–`c024` 中 12 篇高频启蒙古文新增 30 处诵读与多音字提示。
- **唐诗宋词精编赏析扩充**：精编逐篇赏析由 36 首扩增至 60 首（30 唐诗 + 30 宋词）。
- **离线打印本与阅读单附带赏析开关**：`Book.exportBooklet` 与 `Anthology.exportCard` 支持纯内存勾选附带大意/赏析小注，严格维持静态 CSP 与 XSS 转义。

## [0.23.0] - 2026-12-14

### Added
- **左侧突出显示「诗文目录」**：在主导航第 2 位突出呈现「诗文目录」（移动端同步升级 6 列底部栏），桌面端目录左栏支持 `sticky` 常驻顺读。
- **扩展 24 篇儿童入门古文与蒙学经典**：新增 [tools/build_classics.py](tools/build_classics.py)、[public/classics-data.js](public/classics-data.js) 与 [content/classics-provenance.json](content/classics-provenance.json)（《三字经》《千字文》《弟子规》《声律启蒙》《朱子家训》《增广贤文》《百家姓》及《论语》《陋室铭》《爱莲说》等）。
- **古诗与古文赏析解读体系**：新增 [public/appreciation.js](public/appreciation.js) 与 [public/appreciation.css](public/appreciation.css)，包含精编逐篇赏析、精读联动、体裁主题赏读导览及精读课「解意」整诗赏析框；离线包扩至 50 项资源。

## [0.22.0] - 2026-12-14

### Added
- **纸上陪伴卡 2.0**：[public/paper.js](public/paper.js) 新增 `anthology` 藏书阁共读卡模式（支持无调拼音筛选、已选标签移除、最多 4 首 A4 拼版印刷），支持从诗文目录与详情页一键加入。
- **岁时节令分卷**：[public/book.js](public/book.js) 新增春/夏/秋/冬/四时五卷全量划分及首页当季直达。

## [0.21.0] - 2026-12-13

### Added
- **分卷离线诗集打印本与目录创意升级**：新增 `Book.exportBooklet`（每次上限 30 篇、双栏目录、可选拼音、严格 CSP），以及卷内快查、`详览`/`紧凑`排版切换、「随手翻一页」与纯内存夹页书签。
- **藏书阁名篇多音字小贴士**：为 14 首高频唐诗宋词（及 5 首精读课联动）在藏书阁详情页展示折叠诵读提示。

## [0.20.0] - 2026-12-13

### Added
- **书卷目录阅读（`#/book`）与双向诗人联动**：按推荐、朝代体裁与诗人名家编卷阅读 628 首唐诗宋词，详情页附卷内抽屉目录与诗人朋友双向直达。

## [0.19.0] - 2026-12-13

### Added
- **诗境小画坊扩充**：由 6 场景增至 10 场景、12 印章增至 16 印章，保持 v0.12 草稿向后兼容。

## [0.17.0] - [0.18.0] - 2026-12-13

### Added
- **唐诗三百首（348 首）与宋词三百首（280 首）藏书阁**：构成 628 首纯静态离线藏书阁，支持无调拼音检索引擎、朗读与单首 A4 阅读单导出。

## [0.13.0] - [0.16.0] - 2026-12-12

### Added
- **v0.16.0**：离线缓存诊断与一键重检修复面板（[public/offline.js](public/offline.js)）、损坏足迹只读原文导出。
- **v0.15.0**：30 首精读诗多音字与诵读提示（[public/pronunciation.js](public/pronunciation.js)）。
- **v0.14.0**：词语图解扩充至 12 幅与诗境小画坊 A4 诗画单导出。
- **v0.13.0**：诗句节奏停顿（`二三`/`二二三`）与亲子轮读卡片（[public/rhythm.js](public/rhythm.js)）。

## [0.12.0] - 初始接管基线

- 30 首精选启蒙诗、分龄陪读建议、亲子小院、纸上陪伴卡、词语小抽屉、诗境小画坊与全离线 Service Worker 基础架构。
