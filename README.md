# 天枢 · 大六壬玄枢 1.1.4

> 项目代号「天枢」，应用名「大六壬·玄枢」。

离线优先的六壬排盘、象解与古案应用，提供 Android 版与 Windows 桌面版。Android 包名 `com.qoder.liuren`，minSdk 24，targetSdk 34；Windows 版为 Electron 便携免安装程序。

## 1.1.4 更新

- 课体/课格/毕法全量入编：课经 64 课 ＋ 毕法 100 法 ＋ 杂格 136 格，共 300 条；每条含判定条件与门内读法，写入盘面「格：」行与 AI 判据库。
- 自动识格扩展：新增顺逆间传 24 格、三合与传递、空墓鬼、禄马贵人、神将、干支交车等结构判定；三传格精确序列匹配，三合局、稼穑、三交按集合判定；独足与三交互斥，彼求我事／我求彼事在初末同字时不并出。
- 毕法按三层取用：结构可算 34 条、神煞位 40 条、取舍理气 26 条；其中 74 条可由排盘自动识格。毕法格只进推理，不进判词第一行。
- 盘面「格：」行按强课体→取传/传格→空墓鬼→禄马贵→神将/干支→毕法的优先级展示，最多 16 条；只标结构，不压吉凶。
- 判据库同步：PROMPT_CORE 速查 300 条，PROMPT_FULL 全量目录；AI 深读三档均可检索全部格。

## 功能

- **离线排盘**：1900–2100 年二十四节气（含时分）、真太阳时、夜子时；月将加时、九宗门三传、四课、天将、旬空、遁干、五行长生（水土同宫）、六亲、旺衰、常用神煞（含太岁本支与岁破等）、本命与行年。支持手排校正四柱、月建、月将，太岁可单独手选，行年与年神煞随之调整。
- **课体与断课**：课体判定（含八专、伏吟、返吟等）、规则化离线象解，覆盖 12 门类；给出评分、总断、盘面/三传/天将/神煞/年命/分门/应期等分节。
- **三传格局**：盘面自动识格覆盖 300 条目录中的 256 条，含轩盖（高盖）、铸印、断轮、三合局（润下·炎上·曲直·从革）、稼穑、三交、顺逆间传 24 格及毕法结构项；轩盖并查禄不夺／干上不空／发用不乘玄空，位不实即提示「高盖反成三交」。盘面、导出文本与 AI 盘面文本同步显示。
- **古案库**：内置 1764 案（邵案 342、神言易 601、汇选 821），支持出处与分门筛选、关键词搜索、详情、复制原文；录有完整日/将/时的 1326 案可一键复盘。复盘后盘面保留「看原断」入口，可对照原案三传并回看原断全文，刷新后仍保留。四课三传精确同盘匹配。
- **盘面细读**：四课上下神同字号；三传竖向排列；圆盘与九宫每一宫均可点开，查看天将吉凶、遁干、六亲、五行长生、月令旺衰、日干关系、与日支/太岁关系、旬空、神煞、课传所临等细节。
- **AI 深读（可选）**：兼容 OpenAI Chat Completions 的 https 接口，默认 DeepSeek 地址与 `deepseek-chat`；Key 仅存本机原生 SharedPreferences，由原生层直连，不经过 WebView fetch。支持判据强度「精简 / 标准 core / 全量 full」按需加载、思考模式开关，以及围绕同一盘的连续追问（保留最近 12 条上下文）。
- **我的案例**：保存标题、备注与当前 AI 断语，支持搜索、编辑、打开、删除与导出；古案详情可「存为我的案例」。另有最近起课记录。
- **案例分门**：试（考试）单列，官门筛选排除试案；复盘时按考试门类分析。
- **原生桥**：设置存取、复制、系统分享、版本号、AI 请求、返回键交给页面处理。
- **Windows 桌面版**：Electron 便携程序，免安装、自带 Chromium；左侧导航、宽屏「左盘右文」布局；原生剪贴板与另存为导出；设置与 AI Key 存于 `%APPDATA%\Xuanshu\prefs.json`；AI 请求由主进程 `net.fetch` 发出，仅允许 https（本地调试例外）。

## 验证

```bash
node tools/verify.js
```

- 601 例录有原案三传的古案，回验三传完全一致。
- 300 条课体/课格/毕法目录校验：名称唯一、自动识格项均有实现；601 案识格压测零异常。
- 12 门类象解均能生成结构化报告。
- UI 已用 Chromium 移动视口走通：起课、手排四柱/太岁、圆盘/九宫、宫位详情（六亲/长生/旺衰/日支/太岁/神煞）、四课上下神同字号、三传竖排、断课、AI 首轮与多轮追问、判据 core 加载、思考模式参数、我的案例（标题/备注/AI 保存、搜索、编辑）、试门筛选、古案存为案例、复盘、原断回看与刷新持久化、同盘匹配、设置持久化、复制/分享、返回键。
- Windows 版已用 Playwright + Electron 走通：桌面侧栏布局、起课盘面、四课/三传、宫位弹层、断课、设置落盘与刷新恢复、AI 断课与追问（本地 mock 接口）、导出 txt、复制断语、1764 案例库与同盘古案。

## 构建

需要 JDK 17+、Android SDK Platform 35 与 Build-Tools。

```bash
echo "sdk.dir=/path/to/android-sdk" > local.properties
./gradlew :app:assembleRelease
```

产物：`app/build/outputs/apk/release/app-release-unsigned.apk`

签名（本仓库不包含发布密钥，请使用你自己的 keystore）：

```bash
BT=$ANDROID_HOME/build-tools/35.0.0
$BT/zipalign -f -p 4 app/build/outputs/apk/release/app-release-unsigned.apk dist/xuanshu-1.1.4-aligned.apk
$BT/apksigner sign \
  --ks /path/to/your-release.jks --ks-key-alias your-alias \
  --out dist/xuanshu-1.1.4.apk dist/xuanshu-1.1.4-aligned.apk
$BT/apksigner verify --min-sdk-version 24 dist/xuanshu-1.1.4.apk
```

请妥善保管你自己的发布密钥；丢失后将无法直接覆盖升级已安装版本。

### Windows 桌面版

需要 Node.js 18+。便携版打包（Electron 45，win32 x64），无需 Wine：

```bash
cd desktop
npm install
npm run package:win
```

产物：`dist/win/Xuanshu-win32-x64/Xuanshu.exe`，整个目录压缩后即为免安装绿色版；分发给用户后解压双击 `Xuanshu.exe` 即可。`desktop/www` 为 Android Web 资产的副本，更新前端后重新同步：

```bash
rm -rf desktop/www
cp -r app/src/main/assets/www desktop/www
```

开发运行：`cd desktop && npm start`。

## 目录

```
app/src/main/assets/www/   前端（index.html / css / js / data）
app/src/main/java/...      MainActivity 与原生桥
app/src/main/res/          图标、启动页、主题
desktop/                   Windows 桌面版（Electron main/preload/desktop.css）
tools/verify.js            引擎与象解回验
tools/make_icons.py        图标与启动图生成
```

## 下载

- GitHub Releases：<https://github.com/cjohnchen/tianshu/releases>
- Android：`xuanshu-1.1.4.apk`（签名安装包）
- Windows：`xuanshu-1.1.4-win-x64.zip`（解压后运行 `Xuanshu-win32-x64/Xuanshu.exe`）

## 声明

传统术数仅供文化研究与参考，不构成医疗、法律、投资、婚恋、胎产等现实决策建议；涉及健康、诉讼、财务、孕产等事项，请咨询专业人士。案例原文仅作学习研究。应用不采集个人信息；仅当用户主动使用 AI 断课时，盘面与问题会发送至用户自行配置的接口。
