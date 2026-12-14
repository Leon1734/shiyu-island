# Changelog

本项目采用语义化版本记录「诗屿（Shiyu Island）」的功能演进。核心 30 首精选诗文（[public/poems.js](public/poems.js)）与学习进度结构（[public/progress-store.js](public/progress-store.js)）自发布以来保持严格兼容与零破坏。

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
