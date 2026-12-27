# Zhang Jian Poetry Trail · Roaming Nantong

> 🌐 **Languages**: [简体中文](../../README.md) | **English** | [日本語](./README.ja.md) | [한국어](./README.ko.md)

[Open Website](https://loveeti.top/) · [Seven-Realm Poetry Map](https://loveeti.top/v3/exhibit.html#map) · [Poetry Audio & Video](https://loveeti.top/v3/poetry.html) · [Maintenance Guide](../../v3/README.md)

**Zhang Jian Poetry Trail** (*张謇诗路*) brings together Zhang Jian's classical poetry and prose, Nantong local historical literature, and present-day landmarks on a single interactive map. Visitors can trace related places starting from a poem, or look up corresponding bibliography titles and exact page numbers starting from a scenic site. Within the site, **"Tides of Reading Across River and Sea"** (*江海阅潮生*) serves as the online companion guide to the 2026 Local Literature Exhibition of the Nantong Public Library.

---

## Where to Start

| Entry | What You Can Do |
| --- | --- |
| [Seven Realms of Nantong Home](https://loveeti.top/) | Enter through an ink-wash prologue, pick a stop by district or theme, and launch the Seven-Realm Poetry Map right from the hero screen. |
| [Seven-Realm Poetry Map](https://loveeti.top/v3/exhibit.html#map) | Switch between street maps and district schematic views to explore 56 landmarks, intangible cultural heritage, local cuisine, and transit guides. Place cards link directly to poems, bibliography entries, and page numbers, with navigation and sharing support. |
| [Jianghai Bookshelf](https://loveeti.top/v3/exhibit.html#books) | Search exhibition books by title, place name, or district, and jump from any book back to its associated locations. |
| [Poetry Audio & Video](https://loveeti.top/v3/poetry.html) | Read original poems, listen to recitations, and explore poetic short films, reading notes, and relationship diagrams. |
| [Interactive Deck: *Touring Nantong with Top Scholar Zhang Jian*](https://loveeti.top/v3/jianghai/index.html) | A 31-page WebGL motion showcase threaded together by a single cotton yarn—turn pages, jump across chapters, or click any landmark to open it directly on the map. |
| [Promotional Film: *One Thread Across River and Sea*](https://loveeti.top/v3/film.html) | Experience Nantong across five chapters—Intangible Heritage, Cultural Tourism, Humanities, Local Flavors, and New City—complete with media attributions and licenses. |
| [Talk Deck: *Bringing Verses to the Ground*](https://loveeti.top/talk/) | A 15-slide web presentation for public talks (8–10 minutes). Use arrow keys to advance, press `P` for speaker notes, `F` for fullscreen, `C` for media credits, and `H` for all keyboard shortcuts. |
| [Eight-Poem Archive](https://loveeti.top/v3/shilu.html#archive) · [Classic Poetry Map](https://loveeti.top/v3/research.html) | Continue reading by poem title or location, explore interactive relationship graphs, and compare against original texts. |
| [My Poetry Trail Passport](https://loveeti.top/v3/#passport) | Log visits across the Seven Realms (Haimen, Tongzhou, Rugao, Rudong, Haian, Qidong, and Chongchuan) and review observation cards. Collect all seven stamps to generate *"My Digital Jianghai Impression"*. |
| [Xiaotong 3D Guide](https://loveeti.top/v3/#top) | Click the 3D Xiaotong companion in the bottom-right corner to chat as he leans on top of the dialog box, or tap *"Ask Xiaotong"* on any map place card to learn about that site directly. |

> **Privacy & Local Records**: Xiaotong answers questions using on-site literature data and in-browser rules. Passport stamps, observation cards, and traveler profiles are stored locally in your current browser via IndexedDB (`zhangjian-poetry-observations-v2`). If you switch domains or local ports, return to your original origin address to view existing records.

---

## Architecture & Directory Structure

The site runs on native HTML, CSS, and JavaScript (powered by Three.js, Leaflet, and ECharts) and can be served directly by any static web server without a backend:

```text
.
├── index.html                  # Public root entry (redirects to ./v3/ preserving query & hash, with no-JS fallback)
├── v3/                         # Active production site directory (loveeti.top)
│   ├── index.html              # Home page (ink prologue, Seven-Realm map, routes, Poetry Trail Passport)
│   ├── exhibit.html            # Local Literature Exhibition dual-view map, place cards, bookshelf & culture tabs
│   ├── poetry.html             # Poetry audio/video library, reading notes & chronicles
│   ├── shilu.html              # Eight-Poem Archive & annotations
│   ├── research.html           # Classic Poetry Map & thematic Q&A
│   ├── film.html               # Promotional film "One Thread Across River and Sea"
│   ├── handoff.html            # Library verification & archival handoff checklist
│   ├── jianghai/               # 31-page interactive 3D cotton-thread deck & WebGL shader source (jianghai/src/)
│   ├── js/                     # Modular frontend logic, literature datasets, dual-map & 3D Xiaotong companion
│   └── README.md               # Detailed v3 page map, deep-link format & QA maintenance guide
├── assets/                     # Shared poem recitations (MP3), poetic videos (MP4), posters, scenic photos & vendors
├── classic/                    # Preserved classic single-page edition
├── film/                       # Stable redirect entry for the promotional film
├── talk/                       # 15-slide interactive web presentation ("Bringing Verses to the Ground")
└── .github/workflows/deploy.yml # GitHub Pages automated deployment workflow
```

---

## Local Preview & Verification

Clone or download the complete repository from GitHub, then start a static HTTP server from the repository root:

```sh
python3 -m http.server 8879 --bind 127.0.0.1
```

Open [http://127.0.0.1:8879/v3/](http://127.0.0.1:8879/v3/) in your browser. Pages inside `v3/` reference images, audio, video, and scripts from the parent root directory, so please keep the full repository directory structure intact during local preview.

### Automated QA Checks (Optional)

With Node.js, Playwright, and Chromium installed, you can run the automated visual and functional checks from the repository root:

```sh
QA_URL=http://127.0.0.1:8879 node v3/qa/check-home.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-dual-map.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-culture.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-study-desk.cjs
```

### Rebuilding Interactive Sub-Decks (Optional)

- **Talk Deck (`talk/`)**: Edit slide copy and timing in `talk/src/story.js`, then run `npm install && npm run build` inside `talk/` (see [talk/README.md](../../talk/README.md)).
- **31-Page Motion Deck (`v3/jianghai/`)**: See [v3/jianghai/src/README.md](../../v3/jianghai/src/README.md) for `esbuild` bundling instructions.

---

## Deployment & Release History

The `main` branch is automatically deployed to [loveeti.top](https://loveeti.top/) via the [GitHub Pages workflow](../../.github/workflows/deploy.yml).

| Site Release | Documentation & Tags |
| --- | --- |
| 2026-12-25 · Full-Site Redesign & New 3D Xiaotong | [Release Notes](../../v3/RELEASE-2026-12-25-REDESIGN.md) |
| 2026-12-24 · Interactive Motion Deck & Promotional Film | [Release Notes](../../v3/RELEASE-2026-12-24-JIANGHAI.md) |
| 2026-11-24 · Xiaotong Guide | [Release Notes](../../v3/RELEASE-2026-11-24-XIAOTONG.md) · [Release Tag](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tree/production-2026-11-24-xiaotong) |
| 2026-11-24 · Home Navigation | [Release Notes](../../v3/RELEASE-2026-11-24.md) · [Previous Rollback Point](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tree/production-2026-11-24-navigation) |
| 2026-11-22 · Landmark Imagery & Poetry Audio/Video | [Release Notes](../../v3/RELEASE-2026-11-22.md) |
| Earlier Releases | [Release Tags](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tags) |

Before rolling back, inspect the target release tag and subsequent commits. Always publish rollbacks via a new revert commit so that version history on GitHub remains intact. File locations, QA checklists, and rollback examples are documented in the [Maintenance Guide](../../v3/README.md).

---

## Literature Sources & Media Credits

Corresponding book titles, page numbers, and poems for each landmark are listed on individual place cards, with photo sources and licenses credited on relevant pages. Items pending library verification are tracked on the [Archival Handoff Page](../../v3/handoff.html).

- **Hao River at Night** (*濠河夜景*), photographed by 大眼夹, licensed under CC BY-SA 3.0. [Original Image](https://commons.wikimedia.org/wiki/File:Hao_River_in_The_Evening.JPG)
- **Nan Dajie Street View** (*南大街街景*), photographed by 4084470 0.smil, licensed under CC BY 4.0. [Original Image](https://commons.wikimedia.org/wiki/File:Nantong_Bus_Route_G1_at_Nan_Dajie_in_Jiangsu,_China_20260219.jpg)
- **Xiaoyangkou Tidal Flat, Rudong** (*如东小洋口滩涂*), photographed by Alastair Rae, licensed under CC BY-SA 2.0. [Original Image](https://commons.wikimedia.org/wiki/File:Xiaoyangkou_(15248630404).jpg)
