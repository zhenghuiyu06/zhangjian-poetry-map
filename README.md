# 张謇诗路 · 南通漫游

> 🌐 **语言 / Languages**: **简体中文** | [English](./docs/i18n/README.en.md) | [日本語](./docs/i18n/README.ja.md) | [한국어](./docs/i18n/README.ko.md)

[打开网站](https://loveeti.top/) · [七境诗歌地图](https://loveeti.top/v3/exhibit.html#map) · [诗歌影音](https://loveeti.top/v3/poetry.html) · [维护指南](v3/README.md)

《张謇诗路》把张謇诗文、南通地方文献和今日景点放在同一张地图上。可以从一首诗找到关联地点，也可以从一处景点查到对应书目和页码。站内的「江海阅潮生」是 2026 年南通市公共图书馆地方文献展的线上导览。

---

## 从哪里开始

| 入口 | 可以做什么 |
| --- | --- |
| [南通七境首页](https://loveeti.top/) | 从水墨入场进入，按地区或主题选一站，从首屏打开七境诗歌地图。 |
| [七境诗歌地图](https://loveeti.top/v3/exhibit.html#map) | 切换街道地图和分区示意图，查 56 处地点、非遗、美食与出行。地点详情关联诗文、书目和页码，可打开导航或分享。 |
| [江海书架](https://loveeti.top/v3/exhibit.html#books) | 按书名、地名或地区查展览书目，从书回到关联地点。 |
| [诗歌影音](https://loveeti.top/v3/poetry.html) | 读诗、听朗读，查看对应的诗画视频、阅读札记或关系图。 |
| [动效版《跟着状元公张謇游南通》](https://loveeti.top/v3/jianghai/index.html) | 一根棉线串起的 31 页三维动效展示，可翻页、跳章、点地点直达地图。 |
| [宣传片《一线江海》](https://loveeti.top/v3/film.html) | 分非遗、文旅、人文、风味、新城五章看南通，附素材出处与授权。 |
| [演讲版《让诗句落地》](https://loveeti.top/talk/) | 对外介绍本站用的网页幻灯片，15 页（全程 8～10 分钟），方向键放映，按 `P` 看台词，按 `F` 全屏，按 `C` 查看素材出处，按 `H` 看全部操作。 |
| [八首诗歌档案](https://loveeti.top/v3/shilu.html#archive) · [经典诗歌地图](https://loveeti.top/v3/research.html) | 按诗题或地点继续读，点选关系图线索，对照原诗。 |
| [我的诗路护照](https://loveeti.top/v3/#passport) | 自记七境（海门、通州、如皋、如东、海安、启东、崇川）到访、回看观察卡。集齐七境后可生成「我的数字江海印象」。 |
| [小通导览](https://loveeti.top/v3/#top) | 点右下角的 3D 小通打开对话，他会趴在聊天窗上跟你说话，也可在地图地点卡点「问小通」，直接了解该地点。 |

> **本机记录说明**：小通根据站内资料和本地规则回答问题。印章、观察卡和旅人画像保存在当前浏览器的 IndexedDB（`zhangjian-poetry-observations-v2`）中。换域名或本地端口时，请回到原来使用的地址查看已有记录。

---

## 目录结构与技术概览

本站以原生 HTML、CSS 和 JavaScript（结合 Three.js、Leaflet 与 ECharts）运行，无需后端服务，可直接由静态服务器提供：

```text
.
├── index.html                  # 公共根入口（保留查询参数与锚点引导至 ./v3/，同时保留无 JS 回退页）
├── v3/                         # 当前线上主站目录（loveeti.top）
│   ├── index.html              # 首页（水墨入场、七境地图、三条漫游路线、诗路护照）
│   ├── exhibit.html            # 地方文献展双视图地图、地点详情卡、江海书架、非遗与美食导览
│   ├── poetry.html             # 诗歌影音、阅读札记与年谱影像
│   ├── shilu.html              # 八首诗歌档案与诗境注释
│   ├── research.html           # 经典诗歌地图与人物/主题关系图
│   ├── film.html               # 宣传片《一线江海》
│   ├── handoff.html            # 馆方核对事项与资料交接页
│   ├── jianghai/               # 31 页网页动效版展示及 WebGL 三维场景源码（jianghai/src/）
│   ├── js/                     # 模块化前端逻辑、文献与地点数据、街道地图与 3D 小通导览
│   └── README.md               # v3 页面文件索引、地图深链格式与日常维护指南
├── assets/                     # 共用资源（诗歌朗读 MP3、诗画视频 MP4、海报、实景照片与 Leaflet/ECharts）
├── classic/                    # 早期经典单页版存档
├── film/                       # 宣传片固定跳转入口
├── talk/                       # 15 页对外演讲网页幻灯片《让诗句落地》及构建源码
└── .github/workflows/deploy.yml # GitHub Pages 自动部署工作流
```

---

## 本地预览与检查

从 GitHub 克隆或下载完整仓库，在仓库根目录启动静态服务：

```sh
python3 -m http.server 8879 --bind 127.0.0.1
```

打开 [本地首页](http://127.0.0.1:8879/v3/)。`v3/` 页面会引用上一级目录的原站图片、音视频和脚本，预览时请保留完整目录结构。

### 自动化页面检查（可选）

安装 Playwright 和可用的 Chromium 后，可从仓库根目录运行自动化检查脚本：

```sh
QA_URL=http://127.0.0.1:8879 node v3/qa/check-home.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-dual-map.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-culture.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-study-desk.cjs
```

### 子项目打包（可选）

- **演讲版幻灯片（`talk/`）**：在 `talk/src/story.js` 修改台词与节奏后，于 `talk/` 目录运行 `npm install && npm run build`（详见 [talk/README.md](talk/README.md)）。
- **31 页动效版展示（`v3/jianghai/`）**：三维场景与着色器打包说明见 [v3/jianghai/src/README.md](v3/jianghai/src/README.md)。

---

## 发布与历史

`main` 分支由 [GitHub Pages 工作流](.github/workflows/deploy.yml) 发布到 [loveeti.top](https://loveeti.top/)。

| 网站版本 | 记录 |
| --- | --- |
| 2026-12-25 · 全站改版与新小通 | [版本说明](v3/RELEASE-2026-12-25-REDESIGN.md) |
| 2026-12-24 · 动效版展示与宣传片 | [版本说明](v3/RELEASE-2026-12-24-JIANGHAI.md) |
| 2026-11-24 · 小通导览 | [版本说明](v3/RELEASE-2026-11-24-XIAOTONG.md) · [发布标签](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tree/production-2026-11-24-xiaotong) |
| 2026-11-24 · 首页导航 | [版本说明](v3/RELEASE-2026-11-24.md) · [上一版回退点](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tree/production-2026-11-24-navigation) |
| 2026-11-22 · 地点影像与诗歌影音 | [版本说明](v3/RELEASE-2026-11-22.md) |
| 更早的版本 | [发布标签](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tags) |

回退前先查看目标版本及其后的提交。通过新的回退提交发布，保留 GitHub 上的版本历史。文件位置、检查步骤和回退示例见 [维护指南](v3/README.md)。

---

## 资料与素材

各地点的对应书目、页码和诗文可在详情查看，照片来源与许可在相关页面标注。馆方核对事项见 [资料交接页](v3/handoff.html)。

- 濠河夜景，大眼夹摄影，CC BY-SA 3.0。[原图](https://commons.wikimedia.org/wiki/File:Hao_River_in_The_Evening.JPG)
- 南大街街景，4084470 0.smil 摄影，CC BY 4.0。[原图](https://commons.wikimedia.org/wiki/File:Nantong_Bus_Route_G1_at_Nan_Dajie_in_Jiangsu,_China_20260219.jpg)
- 如东小洋口滩涂，Alastair Rae 摄影，CC BY-SA 2.0。[原图](https://commons.wikimedia.org/wiki/File:Xiaoyangkou_(15248630404).jpg)
