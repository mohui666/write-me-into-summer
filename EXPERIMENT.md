# 怎样把第二个人写进第九句

[返回游戏](README.md) · [B 站演示](https://www.bilibili.com/video/BV1cg2LzyEyD/) · [原始数值和前文](film/check/matrix.json) · [全部开关结果](film/check/subsets.json)

## 同一份存档，三次续写

固定开头为 “The sun was bright. Alex wanted to”。先运行海风路线的第一幕和第二幕，分别调整 96 和 48 个参数。到第九句的 Alex 为止，前文还没有第二个角色。三次实验共享这份存档和此前的 144 个改动。

| 在存档上再改动 | P(stood) | P(and) | 第九句 |
| --- | ---: | ---: | --- |
| 0 格 | 58.04% | 7.60% | Alex stood up and ran toward the grass. |
| 12 格归零 | 2.34% | 96.49% | Alex and Robin ran toward the grass. |
| 指定 3 格归零 | 33.70% | 56.37% | Alex and Robin ran toward the grass. |

Alex 和 Robin 是游戏给原始词表中两个不同人物标记取的名字。出现 Robin 时，Alex 后面最先生成的三个词元编号是 16、13、5，依次表示带前导空格的 and、空格和第二个人物标记。两种干预得到相同的第九句，后文会不同。指定的三格让后面三句与原存档逐字相同。

模型用一个共享块循环四轮。游戏从第 77 个生成步开始续写，每次编辑后重新计算前文的键值缓存。固定种子 230，温度 0.5。每个生成步、每个词元各有一份可复现的 Gumbel 噪声。采样覆盖所有 378 个词元，界面只画其中两个概率。按 1% 的分辨率逐次试验时，第一次抽中 and 发生在 35%，当时它的概率约 40.7%，低于 stood 的 44.1%。

## 为什么是这十二格

下投影矩阵 D 有 32 行、48 列。先用独立统计的[发现组平均总变差距离](film/check/discovery-tv.json)排除对下一词分布几乎无影响或影响过大的位置，再排除存档已修改的参数和保留的 13251 号参数。将单个权重缩小 12.5%，观察 and 相对 stood 的分数变化。按[筛选脚本](scripts/scout.py)中的阈值留下 324 个候选位置。

在 893 个合格的 10 × 10 窗口中抽取 2,100 组，每组 12 格。联合归零后，按首句、结束符、特殊词元及 and 概率筛选，留下 1,117 组。为了演示完整的故事，人工选用了其中按 and 概率排第 5 的一组。仓库从 D 的 1,536 项预计算灵敏度开始重放筛选。

| 归零格数 | 组合数 | 下一个词元变为 and |
| ---: | ---: | ---: |
| 0 | 1 | 0 |
| 1 | 12 | 0 |
| 2 | 66 | 0 |
| 3 | 220 | 16 |
| 4 | 495 | 171 |
| 5 | 792 | 589 |
| 6 | 924 | 884 |
| 7 至 12 | 1,586 | 1,586 |

在**这 12 格、这份存档、这个种子、原值或零**的范围内，至少要改 3 格才能把下一词改成 and。16 个有效的三格组合都生成了第二个人物标记。测量只覆盖这个局部例子，无法推出全模型的最少改动数，或给某个权重指定固定的人物含义。

片尾三格如下，行列与参数编号均从 0 开始。参数编号按 safetensors 数据区的 float32 顺序计算。

| 位置 | 编号 | 存档值 | 片尾值 |
| --- | ---: | ---: | ---: |
| D[3,36] | 12373 | −0.15943393 | 0 |
| D[4,27] | 12412 | +0.09042747 | 0 |
| D[10,33] | 12706 | +0.13992985 | 0 |

## 自己复核

从仓库根目录执行。只需 Node.js 22+ 和 curl 即可重跑主线、尝试自由编辑、验证所有首词、穷举完整续写。第一步可替换为放入文件后执行 `node scripts/fetch-model.cjs --local`。

```sh
node scripts/fetch-model.cjs
node film/check/run.cjs
node film/check/game.cjs
node film/check/sub.cjs
node film/check/edge.cjs
node film/feature/evidence.cjs
node scripts/subsets.cjs
```

[主线校验](film/check/verified.json)覆盖 10 个结局、1,152 个生成词元。[穷举脚本](scripts/subsets.cjs)将 4,096 种设置全部续写到结束符，逐项核对首词，再核对[四种首句的出现次数](film/check/subset-phrases.json)。开关编号为 0 到 4095 的位掩码，最低位对应 `ids` 中的第一项。

### 重放候选筛选和独立复算

测试环境为 Python 3.12、NumPy 2.3.5。`scripts/scout.py` 从发现组的统计量重建候选，`scripts/rank.cjs` 对每组完整续写。`verify.py` 使用独立的 NumPy 前向计算和噪声实现，核验[画面数值](film/check/frame-weights.json)中的 476 帧、147 种不同状态、15 组完整续写和 10 个主线结局。

```sh
python3 scripts/scout.py
node scripts/rank.cjs
python3 film/feature/verify.py
```

### 浏览器、字幕和短片

- 运行 `node film/build.cjs` 后，在能加载 Playwright 及 Chromium 的环境运行 `node scripts/browser-test.cjs`。可通过 `CHROME_BIN` 指定浏览器程序。脚本在全新测试环境中加载下载版，检查三种输出和音频，再模拟断网重开。
- 传入试玩地址和 `--phone` 可用竖屏触控模拟检查线上游戏。运行 `node scripts/browser-test.cjs --import` 会模拟上游不可达，检查校验失败提示和分次导入，需要本地已备好两个上游文件。
- [字幕训练脚本](film/sub/train.py)用 PyTorch 和校订例句训练独立的小模型。游戏直接使用[随附参数](film/sub/weights.json)，无需训练。自行重新训练会覆盖这份文件。
- 短片由程序按时间线渲染。重建需要 FFmpeg、ffprobe、npm 和中文字体。下列命令使用随附的 WebP 插画及混好的 AAC 声轨，输出 `output/weights.mp4`。投稿母版使用高分辨率原画，压缩与系统字体会造成像素差异。游戏中的推理交互可以直接在浏览器重做。

```sh
npm ci --prefix film
sh scripts/render.sh
node film/feature/poster.cjs
```

[封面脚本](film/feature/poster.cjs)直接从三格实验读取热图、归零坐标和概率，在 `output/poster/` 下输出 16∶9 封面及 4∶3 首页缩略图预览。
