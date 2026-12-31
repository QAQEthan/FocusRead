<p align="center"><img src="icon.png" width="104" alt="FocusRead"></p>

# FocusRead · 心流阅读

为中英文技术文章设计的 Safari 跟读扩展。浅色标出相邻三句，深色引导当前意群。读到代码、表格和图示时自动暂停，留出思考时间。

**[在线试读](https://qaqethan.github.io/FocusRead/)** · [下载扩展](https://github.com/QAQEthan/FocusRead/releases/latest/download/FocusRead.zip) · [更新记录](CHANGELOG.md)

打开试读页，按空格开始。点击段落定位，按 R 重读当前句。在原网页与沉浸阅读间切换时位置不变。

## Safari 安装（macOS，临时扩展）

1. 解压发布包，或直接使用此仓库的 `extension` 文件夹。
2. Safari → 设置 → 高级 → 显示网页开发者功能。
3. 设置 → 开发者 → 添加临时扩展，选择包含 `manifest.json` 的目录。在扩展设置中确认启用。
4. 在普通文章页面点击工具栏上的书页图标，按提示允许当前页面访问。

临时扩展会在退出 Safari 或满 24 小时后移除，统计可能随之清除。参阅 [Apple 安装说明](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension)。尚无签名的永久安装包。动态页面、嵌入式阅读器和 PDF 不保证兼容。

## 控制与隐私

| 操作 | 快捷键 |
| --- | --- |
| 播放 / 暂停、按住跟读或手动单步 | 空格（取决于设置） |
| 前进 / 回退 | → / ← |
| 加速 / 减速 | ↑ / ↓ |
| 重读当前句 / 退出 | R / Esc |

点击控制栏的字数和时间查看累计。字数按已完成的字母和数字字符计，同次跟读内去重；手动模式按相邻单步间隔估算，每步最多 30 秒。设置与统计只保存在本地，不上传文章、网址或阅读数据。试读页与扩展各自存储，不互通。

## English

FocusRead is a Safari Web Extension for guided reading in Chinese and English. A moving cue tracks characters, words, phrases or sentences while softer highlighting preserves context. Switch between the original page and a distraction-free view. Press Space to play or pause, R to reread, and Esc to exit. Stats stay local.

Try the [interactive demo](https://qaqethan.github.io/FocusRead/). On supported macOS Safari versions, enable web developer features under Advanced, then use **Developer → Add Temporary Extension** and select `extension/`. Temporary installations expire when Safari quits or after 24 hours.

## Build & test

Python 3 builds the offline demo, the GitHub Pages site and an extension ZIP without third-party packages. Commit the regenerated `docs/index.html` when changing the demo or reader. Pages serves `main:/docs`.

```sh
python3 build.py
# macOS with WebKit and Command Line Tools
clang -fobjc-arc -framework Cocoa -framework WebKit test.m -o webtest
./webtest
```
