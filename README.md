<div align="center">

<img src="public/icons/icon-192.png" width="96" alt="App 图标">

# 高性价比人生指南 · App

把 [eternity4719/HowToLiveBetter](https://github.com/eternity4719/HowToLiveBetter)（《高性价比人生指南》）整理成一个手机 App。<br>
785 条建议，每条写明花掉什么、换回什么、证据有多硬。断网也能看。

**[打开网页版](https://kai706.github.io/APP_view_howtolivebetter/)** · **[下载安卓 APK](https://github.com/Kai706/APP_view_howtolivebetter/releases/latest)**

<img src="docs/screenshots/today.png" width="200" alt="今天这一条"> <img src="docs/screenshots/entry.png" width="200" alt="条目页"> <img src="docs/screenshots/search.png" width="200" alt="检索"> <img src="docs/screenshots/section.png" width="200" alt="一节的条目">

</div>

## 能做什么

- **今天这一条**：每天从性价比高、证据硬的条目里挑一条，打开就看到「说人话」和这笔账。
- **按目录读**：35 节，每节先看导读，再一条条往下读。9 篇长文和术语表也都在。
- **检索和筛选**：搜关键词，按性价比、证据等级、换回什么（寿命、钱、时间、人身自由）、花不花钱、花多少时间、要不要毅力、适用人群筛，几个条件能叠着用。
- **每条一本账**：左边「花掉」（钱、时间、毅力各几格），右边「换回」（换什么、好处多大、性价比），证据等级是一枚印章：实心 A、空心 B、虚线 C。
- **条目之间点得动**：正文里「见第 8 节第 17 条」这种指路，点一下就在底部弹出那一条，不用跳走。
- **收藏和清单**：每条可以收藏，或标成「想做」「在做」「做到了」。能导出、导入备份。
- **生活自查**：回答几十道是否题，看哪一块漏得最多、先做哪三件，一键加进「想做」。
- **适合慢慢读**：三档字号，浅色深色跟随系统，全程离线可用。

收藏、清单和自查答案只存在你自己的手机或浏览器里，不上传、不用注册、没有广告。

## 安装

**安卓手机**：到 [Releases](https://github.com/Kai706/APP_view_howtolivebetter/releases/latest) 下载 `HowToLiveBetter.apk`，在手机上点开安装。第一次装要在系统设置里允许「安装未知来源应用」。以后有新版本，下载新的 APK 直接覆盖安装，收藏和清单都还在。

**苹果手机和电脑**：打开[网页版](https://kai706.github.io/APP_view_howtolivebetter/)。
- iPhone：用 Safari 打开，点分享按钮，选「添加到主屏幕」。
- 安卓 Chrome：菜单里选「添加到主屏幕」或「安装应用」。
- 电脑 Chrome、Edge：地址栏右边的安装图标。

第一次打开要联网，之后断网也能用。

## 内容怎么保持最新

App 里不手抄正文。每次构建时，GitHub Actions 会先 `git clone` 上游仓库，用 `scripts/build-data.mjs` 把 `README.md`、`book/`、`docs/` 解析成一份 `book.json`，再打包。

- **网页版**每天北京时间 06:17 自动重建一次，上游改了，第二天网页版就跟上。
- **安卓 APK** 在推送代码时重建；定时任务只在上游正文有变化时才重新打包，发布到 Releases 的「最新版」。
- 仓库里的 `public/data/book.json` 只是一份快照，方便本地直接跑起来；线上用的是构建时重新生成的那份。

解析规则跟上游检索页（`index.html` 的 `parseReadme`）一致。性价比三档、超长字段拆段（`scripts/lib/split-items.mjs`）、生活自查的题目（`src/selfcheck-data.js`）都直接取自上游。

## 第一次部署要做的两件事

1. **打开 GitHub Pages**：仓库 Settings → Pages → Build and deployment → Source 选 **GitHub Actions**。
2. **允许 Actions 写仓库**：Settings → Actions → General → Workflow permissions 选 **Read and write permissions**（发布 APK 到 Releases 要用）。

然后到 Actions 页面，选「构建网页版和安卓 App」，点 Run workflow 跑一次。跑完以后，网页版地址和 Releases 里的 APK 就都有了。

### 正式签名（可选）

不做这一步，CI 打的是调试包，用的是仓库里公开的调试签名（`android/app/debug.keystore`，密码 `android`）。它能正常安装和覆盖升级，但谁都能用同一把钥匙签名，不适合上架应用商店。

要正式签名，先在自己电脑上生成一把钥匙：

```bash
keytool -genkeypair -v -keystore release.keystore -alias howtolivebetter -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 release.keystore   # macOS 用 base64 -i release.keystore
```

再到 Settings → Secrets and variables → Actions 加四个 Secret：

| 名字 | 填什么 |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | 上面 base64 输出的那一长串 |
| `ANDROID_KEYSTORE_PASSWORD` | 钥匙库密码 |
| `ANDROID_KEY_ALIAS` | `howtolivebetter`（生成时 `-alias` 填的名字） |
| `ANDROID_KEY_PASSWORD` | 钥匙密码，和库密码一样可以不填 |

配好以后 CI 会改打正式包。注意：调试包和正式包签名不同，手机上要先卸载调试版才能装正式版。

## 自己构建

需要 Node.js 24 以上。

```bash
npm install
npm run upstream        # 拉取上游正文到 ./upstream
npm run data            # 生成 public/data/book.json
npm run dev             # 本地预览，浏览器打开显示的地址
npm run build           # 网页版产物在 dist/
```

打安卓包还要 JDK 21 和 Android SDK（装 Android Studio 最省事）：

```bash
npm run android:sync    # 构建网页版并放进 android/ 工程
npm run android:open    # 用 Android Studio 打开，或者：
cd android && ./gradlew assembleDebug   # APK 在 app/build/outputs/apk/debug/
```

改了图标（`assets/icon.svg`）以后运行 `npm run icons`，网页和安卓的各尺寸图标、启动画面一起更新。

## 目录结构

```
scripts/build-data.mjs   解析上游仓库，生成 book.json
src/                     App 本体（Preact）
  pages/                 今天、目录、条目、检索、自查、我的
  data.js                载入数据、检索、标签含义
  text.jsx               正文渲染：加粗、链接、条目指路
  store.js               收藏、清单、设置，存在本机
public/sw.js             网页版离线缓存
android/                 安卓工程（Capacitor 9）
.github/workflows/       自动构建和发布
```

## 出处和许可

- 书的正文由 [eternity4719](https://github.com/eternity4719) 编写，原仓库 [eternity4719/HowToLiveBetter](https://github.com/eternity4719/HowToLiveBetter)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hans) 发布。本 App 只改排版和阅读方式，不改正文的字。
- 这是读者做的非官方版本，内容可能落后于原仓库，有出入的以原仓库中文原文为准。正文写错了请到[原仓库提 issue](https://github.com/eternity4719/HowToLiveBetter/issues)。
- 书里的内容可能过时，也可能有错，各地政策执行不一样。真去办事、看病、打官司时，以当地部门、医生和律师的说法为准。
- App 代码按 [MIT](LICENSE) 发布。`scripts/lib/split-items.mjs` 和 `src/selfcheck-data.js` 取自上游仓库，原代码同样是 MIT。
# APP_view_howtolivebetter
