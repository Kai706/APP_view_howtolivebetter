<div align="center">

<img src="public/icons/icon-192.png" width="96" alt="App 图标">

# 人生指南 - 马来西亚版本

把 [eternity4719/HowToLiveBetter](https://github.com/eternity4719/HowToLiveBetter)（《高性价比人生指南》）整理成一个手机 App，再加上一部按马来西亚情况另写的马来西亚篇。<br>
马来西亚篇 216 条，加原书里哪里都适用的 558 条，每条写明花掉什么、换回什么、证据有多硬。断网也能看。

**[下载安卓 APK](https://github.com/Kai706/APP_view_howtolivebetter/releases/latest)**

<img src="docs/screenshots/launch.png" width="160" alt="开场"> <img src="docs/screenshots/today.png" width="160" alt="今天这一条"> <img src="docs/screenshots/shelf.png" width="160" alt="书架"> <img src="docs/screenshots/entry.png" width="160" alt="条目页"> <img src="docs/screenshots/search.png" width="160" alt="检索">

</div>

## 马来西亚篇

原书按中国大陆的情况写，法律、机构、热线和金额在马来西亚用不上。这个 App 多了一部马来西亚篇，写给马来西亚公民，放在 [`content/my/`](content/my) 里，格式和原书一样：

| 节 | 讲什么 | 条数 |
| --- | --- | --- |
| 1. 公积金（KWSP） | 三个户口、退休要攒多少、i-Saraan 和 i-Suri 的政府配款、受益人提名 | 13 |
| 2. 报税（LHDN） | MyTax 的期限和流程，各项减免怎么用齐 | 15 |
| 3. 援助、存款和债务 | STR、SARA、BUDI95、PIDM、eCCRIS、AKPK、遗产和提名 | 15 |
| 4. 看病、体检和戒烟 | 政府诊所收费、免费体检和筛查、医药卡、mQuit、心理热线 | 14 |
| 5. 蚊子、烟霾和水灾后的病 | 骨痛热症、烟霾、热浪、鼠尿病、狗猫咬伤 | 9 |
| 6. 打工的权利 | Employment Act、最低工资、裁员补偿、不公平解雇、PERKESO | 18 |
| 7. 买东西、租房和维权 | 消费者仲裁庭、小额索赔、FMOS、新房保修、租约、法律援助 | 10 |
| 8. 路上、诈骗和紧急情况 | 999、997、15999，摩托和安全带，常见骗局，水灾 | 18 |
| 9. 买车、养车和罚单 | 车贷新算法、车险、车祸、罚单早付半价、二手车 | 12 |
| 10. 买房和住公寓 | 首购印花税豁免、期房和二手房查什么、管理费、漏水、RPGT | 13 |
| 11. 结婚、离婚和孩子 | 结婚注册、报生、离婚分财产和抚养权、赡养费、遗嘱、领养 | 12 |
| 12. 警察、法庭和网上说话 | 被拦下和被逮捕时的权利，行贿、毒品、网上发言等红线 | 15 |
| 13. 电费、手机、交通和日常花销 | 节能奖励、冷气、My50、手机配套、转账和信用卡 | 12 |
| 14. 吃喝和日常习惯 | 少糖少盐、蔬果、煮开水、假酒、热天运动、器官捐赠 | 7 |
| 15. 读书、养老和证件 | PTPTN、课程认证、托儿所和安老院、授权书、护照 | 12 |
| 16. 福利和援助 | 福利局每月援助、OKU 卡、医务社工、社险和公积金里的钱 | 21 |

- 原书里讲中国法律、机构和热线的条目（按关键词自动筛出，227 条）**没有收进 App**，只留下运动、饮食、睡眠、急救这些哪里都适用的 558 条，正文没改，条号保持原书的（所以会跳号）。提到 110、119、120 的条目会提示马来西亚打 999。
- 检索时可以按范围筛：只看马来西亚篇，或只看原书。
- 马来西亚篇**不是原书作者写的**，是请 AI 助手 Claude 整理的，数字核对到 2026 年 12 月，没有经过律师、医生或会计师审阅。来源里带网址的可以点开核对；只写了法律或机构名称的，请到官方网站查原文。援助金额、税务减免每年会变；沙巴、砂拉越的劳工法和半岛不一样，这里主要按半岛写。
- 想改或者加条目，直接改 `content/my/` 下面的 markdown，条目上方的 `<!-- 对应原书: 19-20 -->` 表示它对应原书第 19 节第 20 条。

## 更新

每次打开 App 会联网看一下有没有新的，有就弹出来问要不要更新，可以选「以后再说」。

- **内容**：比的是这个仓库 `main` 分支里的 `public/data/version.json`。点「现在更新」才下载 `public/data/book.json`，存在手机里，然后刷新。不用重装。所以改了 `content/my/` 之后，运行 `npm run data -- upstream` 重新生成数据再推上去，下次打开 App 就会问。
- **App 本身**：安卓 App 会看 Releases 里的 APK 是不是比自己新，是的话问要不要下载。覆盖安装后收藏和清单都还在。
- 可以在「我的」里关掉打开时的检查，也可以手动点「现在检查」。这两样都要求仓库是公开的。

## 能做什么

- **今天这一条**：每天从性价比高、证据硬的条目里挑一条，打开就看到「说人话」和这笔账。
- **书架**：马来西亚篇 16 节，加原书留下的 35 节，一节就是一本小书，每本有自己的封面颜色和阅读进度，「接着读」直接从上次停下的地方继续。9 篇长文和术语表也都在。
- **检索和筛选**：搜关键词，按性价比、证据等级、换回什么（寿命、钱、时间、人身自由）、花不花钱、花多少时间、要不要毅力、适用人群筛，几个条件能叠着用。
- **每条一本账**：左边「花掉」（钱、时间、毅力各几格），右边「换回」（换什么、好处多大、性价比），证据等级是一枚印章：实心 A、空心 B、虚线 C。
- **条目之间点得动**：正文里「见第 8 节第 17 条」这种指路，点一下就在底部弹出那一条，不用跳走。
- **收藏和清单**：每条可以收藏，或标成「想做」「在做」「做到了」。能导出、导入备份。
- **生活自查**：回答几十道是否题，看哪一块漏得最多、先做哪三件，一键加进「想做」。
- **适合慢慢读**：三档字号，浅色深色跟随系统，全程离线可用。

收藏、清单和自查答案只存在你自己的手机或浏览器里，不上传、不用注册、没有广告。

## 安装

**安卓手机**：到 [Releases](https://github.com/Kai706/APP_view_howtolivebetter/releases/latest) 下载 `HowToLiveBetter.apk`，在手机上点开安装。第一次装要在系统设置里允许「安装未知来源应用」。以后有新版本，下载新的 APK 直接覆盖安装，收藏和清单都还在。

**苹果手机和电脑**：用网页版。`npm run build` 生成的 `dist/` 是纯静态文件，放到任何静态网站托管（GitHub Pages、Cloudflare Pages、Netlify 等）都能用。打开以后：
- iPhone：用 Safari 打开，点分享按钮，选「添加到主屏幕」。
- 安卓 Chrome：菜单里选「添加到主屏幕」或「安装应用」。
- 电脑 Chrome、Edge：地址栏右边的安装图标。

第一次打开要联网，之后断网也能用（离线缓存需要 https 网址）。

## 内容怎么保持最新

App 里不手抄正文。每次构建时，GitHub Actions 会先 `git clone` 上游仓库，用 `scripts/build-data.mjs` 把 `README.md`、`book/`、`docs/` 解析成一份 `book.json`，再打包。

- **安卓 APK** 在推送代码时重建。另外每天北京时间 06:17 检查一次上游，正文有变化才重新打包，发布到 Releases 的「最新版」。
- 仓库里的 `public/data/book.json` 只是一份快照，方便本地直接跑起来；线上用的是构建时重新生成的那份。

解析规则跟上游检索页（`index.html` 的 `parseReadme`）一致。性价比三档、超长字段拆段（`scripts/lib/split-items.mjs`）、生活自查的题目（`src/selfcheck-data.js`）都直接取自上游。

## 第一次部署

到 Actions 页面，选「构建安卓 App」，点 Run workflow 跑一次。跑完以后 Releases 里就有 APK。

如果最后一步「更新最新版下载页」报权限错误，到 Settings → Actions → General → Workflow permissions 选 **Read and write permissions**，再重跑一次。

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
