# 演讲版《让诗句落地》

对外介绍 [loveeti.top](https://loveeti.top/) 用的网页幻灯片：[loveeti.top/talk/](https://loveeti.top/talk/)，15 页，全程 8 到 10 分钟。

## 放映

→、空格或翻页笔往下走，← 返回。`P` 讲者视图，`F` 全屏，`H` 看全部按键。第 3 页按 `/` 输入一个字，第 5 页点纸签或按 `R`，可以和观众互动。地址后面加 `?auto` 会自己循环播放，适合展厅；加 `#map-3` 这样的页名，可以直接打开那一页。

## 改字

屏幕上的字、台词和每页的节奏都在 [src/story.js](src/story.js)。改完在本文件夹运行：

```bash
npm install
npm run build
```

网站数据（48 篇诗、56 处地点、书目、AI 草稿）存在 [src/data.json](src/data.json)，取自 `v3/js/`。站内内容更新后，这里不会自动跟着变。

第 3、4 页的狼山、广教寺和支云塔在 [src/langshan.js](src/langshan.js)，照站内照片 `assets/scenic/langshan.webp` 画的。

`fonts/` 里的字体只含现在用到的字，新加的生僻字会用系统字体显示。

## 素材

照片、视频、字体和音色的出处，放映时按 `C` 查看。
