# 把我写进夏天 · Write Me into Summer

**[在线试玩](https://mohui666.github.io/write-me-into-summer/)　·　[B 站 60 秒演示](https://www.bilibili.com/video/BV1cg2LzyEyD/)　·　[下载单文件版](https://github.com/mohui666/write-me-into-summer/releases/latest/download/Write-Me-into-Summer.html)　·　[复现实验](EXPERIMENT.md)**

艾夏一个人跑向草地。读回同一份存档，把矩阵里的三个数改成零。再读一遍，罗宾跟她一起跑了。

[![把 12 个权重归零，故事会怎么变？点击试玩](assets/cover.jpg)](https://mohui666.github.io/write-me-into-summer/)

这是一款把**模型权重当作选项**的双语 Galgame。19,969 个参数的 [MacroStories](https://huggingface.co/raincandy-u/MacroStories/tree/dc1ef998bf5331f7f70a77c815ed3e4f643a0ba7) 在浏览器里逐词写英文，另一个小型 GRU 模型生成中文字幕。游戏有 5 条路线、10 个可收集结局，也可以自己调权重，看看模型会写出什么。

## 先试试这一句

1. 主菜单选「权重矩阵」，看到 `Alex stood up and ran toward the grass.`
2. 点「同步演示」。左边 12 格逐渐归零，右边的下一词概率跟着变化。点「读下去」，看这一版怎么收尾。
3. 点「只关 3 格」。也可以先「恢复原样」，自己依次点 `D[3,36]`、`D[4,27]`、`D[10,33]`。再恢复其中任意一格，看看谁还在画面里。

![三格归零后的实际游戏画面，艾夏与罗宾一起跑向草地](assets/matrix.png)

想先读完整故事，点「开始故事」。点击或按空格继续，方向键和回车选择，Esc 返回。支持触控、存读档、回看和结局相册。横屏更容易看清矩阵。

## 怎么运行

- **网页**　直接打开[试玩页](https://mohui666.github.io/write-me-into-summer/)。首次运行从 Hugging Face 读取固定版本的模型和词表，合计约 90 KiB。推理、对话和存档留在本机，无需账号或 API Key。
- **单文件**　在 [Releases](https://github.com/mohui666/write-me-into-summer/releases) 下载 `Write-Me-into-Summer.html`，用桌面浏览器打开。首次校验后，浏览器允许本地存储时，同一浏览器在原文件位置可以断网重开。清理存储、换浏览器或移动文件可能需要重新载入。
- **手动导入**　如果访问受限，从上游取得 [model.safetensors](https://huggingface.co/raincandy-u/MacroStories/resolve/dc1ef998bf5331f7f70a77c815ed3e4f643a0ba7/model.safetensors?download=true) 和 [tokenizer.json](https://huggingface.co/raincandy-u/MacroStories/resolve/dc1ef998bf5331f7f70a77c815ed3e4f643a0ba7/tokenizer.json?download=true)，在启动页选「从本机导入」。两个文件会按 SHA-256 校验。

## 哪些内容是现场生成的

选项控制事先筛选的参数编号和缩放倍率。每次选定后，引擎会用新的权重副本重新计算前文，再从 378 个词元中逐步采样。相同模型、存档、操作与种子可重复回放。更换种子、混合多组编辑也可能出现重复或不通顺的英文。

英文模型决定人物占位符何时出现。游戏给角色取名，按生成结果切换预先制作的插画。字幕模型用本作校订过的中英文例句训练，适用于这个小故事集，遇到陌生句子可能误译或略去。预设路线的词元记录和参考文本仅用于测试与训练，游戏运行时不读取它们。

| 从哪里读代码 | 做什么 |
| --- | --- |
| [推理引擎](lab/engine.js) · [模型文件校验](lab/checkpoint.js) | JavaScript 前向计算、缓存、采样和权重副本 |
| [权重编辑](film/model.js) · [路线参数](film/routes.json) | 选择、组合和恢复一组标量 |
| [逐词推理](film/live.js) · [字幕](film/sub/translate.js) · [界面](film/paint.js) | 把本地推理接到游戏画面 |
| [筛选](scripts/scout.py) · [穷举](scripts/subsets.cjs) · [独立复算](film/feature/verify.py) | 查验从 12 格到 3 格的过程 |
| [短片时间线](film/feature/director.cjs) · [导出](scripts/render.sh) · [投稿封面](film/feature/poster.cjs) | 用同一引擎的实际输出重建 60 秒权重篇和双比例封面 |

## 本地开发

需要 Node.js 22 或以上。打包公开版无需安装 npm 依赖。

```sh
git clone https://github.com/mohui666/write-me-into-summer.git
cd write-me-into-summer
node film/build.cjs
```

用浏览器打开 `dist/Write-Me-into-Summer.html`。调试多文件网页时，用静态服务器从仓库根目录提供服务，在 localhost 或 HTTPS 下访问。要自己生成内置模型的本地版，运行以下命令。

```sh
node scripts/fetch-model.cjs
node film/build.cjs --offline
```

第一条命令使用 curl 下载并校验两份上游文件。已有文件可放进 `model/`，运行 `node scripts/fetch-model.cjs --local`。生成的 `output/local-offline.html` 仅供本地使用。更多命令见[实验与重建说明](EXPERIMENT.md)。

## 许可和素材

本仓库自有代码、字幕模型及配套资料采用 [MIT 许可](LICENSE)。本作插画由 ImageGen 生成，配乐和音效由 Sound 生成，随项目按同一许可提供作者有权授予的部分。基础语言模型及其词表来自 [raincandy-u/MacroStories](https://huggingface.co/raincandy-u/MacroStories)，由上游单独提供，不包含在仓库或公开发行包的许可范围内。第三方依赖按各自许可使用。
