# 诗屿安卓 APK 打包说明

> 说明：本工程保持零 npm / 框架依赖原则，不引入 Capacitor / Cordova / Gradle 插件，直接使用本地已安装的 JDK 与 Android SDK 构建工具链，将 `public/` 全部静态资源打包为原生离线 Android WebView 应用。

---

## 一、原生壳设计要点

- **零敏感权限**：[android/AndroidManifest.xml](../android/AndroidManifest.xml) 不申请 `INTERNET` 及任何敏感系统权限，安装后彻底离线运行。
- **离线资源路由**：[MainActivity.java](../android/src/com/shiyuisland/app/MainActivity.java) 将 `https://appassets.androidplatform.net/` 本地映射至 APK 内的 `assets/www/`（同步源自 `public/`），拦截并阻断所有外域跳转，确保无外网依赖；并对 `/__shiyu/status` 返回离线就绪状态。
- **完整导出/导入/打印与离线朗读体验**：
  - 支持文件选择器（导入足迹 JSON、导入画坊草稿）；
  - 通过最小 JS 桥拦截 `blob:` 下载并保存到系统 `Download/ShiyuIsland/`（API 29+ 通过 `MediaStore.Downloads` 写入，低版本写入应用专属下载目录）并弹出提示；
  - 将 `window.print()` 接入 Android `PrintManager`，支持直接打印或另存 PDF；
  - 内置原生 `TextToSpeech` 中文离线朗读桥（`isTtsReady` / `speak` / `stopSpeak`），支持轻柔 `0.68×` / 舒缓 `0.80×` / 常速 `0.95×` / 轻快 `1.08×` 四档语速与 `SharedPreferences` 持久化，配合 `UtteranceProgressListener` 回传播放状态，`onPause` 暂停、`onDestroy` 释放，未就绪时自动回退至 Web Speech API；
  - 绑定 `setOnApplyWindowInsetsListener` 适配 Android 15（API 35）edge-to-edge 状态栏、导航栏与刘海区安全间距，并在设置弹窗提供「Android 15 全面屏安全区留白」实时开关（`isSafeAreaEnabled` / `setSafeAreaEnabled`，`requestApplyInsets()` 即时生效并写入 `shiyu_shell_prefs`）。

---

## 二、本地构建方法

### 环境要求
- Node.js >= 18
- JDK（含 `javac` 与 `keytool`，例如 JDK 17 / 21 / 23）
- Android SDK（含 `platforms/android-*` 与 `build-tools/*` 中的 `aapt2`、`d8`、`zipalign`、`apksigner`，默认探测 `ANDROID_HOME`、`ANDROID_SDK_ROOT` 或 `%USERPROFILE%\.android-sdk`）

### 一键打包与验签
```powershell
npm run build:apk
```

构建脚本 [tools/build-android.cjs](../tools/build-android.cjs) 会自动：
1. 同步 `package.json` 版本号到 Manifest 与状态接口；
2. 拷贝 `public/` 与应用图标至 `android/build/`；
3. 调用 `aapt2` 编译链接资源、`javac --release 8` 编译 Java、`d8` 生成 `classes.dex`、`zipalign` 对齐、`apksigner` 签名与验签；
4. 输出可安装签名包至 `releases/shiyu-island-v<version>-android.apk`。

> **安全注意**：本地构建生成的测试签名证书 `android/build/shiyu-debug.keystore` 及中间产物均已写入 `.gitignore`，**严禁提交到代码仓库**。如用于应用商店正式分发，请使用自持离线私钥重新签名。
