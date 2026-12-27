# 張謇詩路 · 南通漫遊

> 🌐 **言語 / Languages**: [简体中文](../../README.md) | [English](./README.en.md) | **日本語** | [한국어](./README.ko.md)

[ウェブサイトを開く](https://loveeti.top/) · [七境詩歌マップ](https://loveeti.top/v3/exhibit.html#map) · [詩歌オーディオ・映像](https://loveeti.top/v3/poetry.html) · [メンテナンスガイド](../../v3/README.md)

**『張謇詩路（ちょうけんしろ）』**は、清末の状元・実業家である張謇の漢詩・文章、南通の地方文献、そして現在の名所旧跡をひとつのインタラクティブマップ上に統合したデジタル・ヒューマニティーズ（人文情報学）サイトです。一首の詩からゆかりの土地を辿ることも、現在のスポットから対応する文献書目やページ番号を逆引きすることもできます。サイト内の**「江海閲潮生」**は、2026年南通市公共図書館地方文献展のオンラインガイドとして制作されています。

---

## はじめに（主要コンテンツ入口）

| 入口 | できること |
| --- | --- |
| [南通七境トップページ](https://loveeti.top/) | 水墨画風のイントロ演出から入り、地域やテーマ別に立ち寄り先を選択。ファーストビューから七境詩歌マップを直接開けます。 |
| [七境詩歌マップ](https://loveeti.top/v3/exhibit.html#map) | 街路地図とエリア概念図を切り替えながら、全56か所のスポット・無形文化遺産・郷土料理・アクセス情報を検索。スポット詳細には詩文・書目・ページ番号が紐づき、地図ナビ起動や共有も可能です。 |
| [江海本棚（書架）](https://loveeti.top/v3/exhibit.html#books) | 書名・地名・地域から展示文献を検索し、書籍から関連スポットへジャンプできます。 |
| [詩歌オーディオ・映像](https://loveeti.top/v3/poetry.html) | 原詩の閲覧、朗読音声の再生、対応する詩画ショートフィルム・読書ノート・関係図の鑑賞ができます。 |
| [モーション版『状元公・張謇と巡る南通』](https://loveeti.top/v3/jianghai/index.html) | 一本の綿糸で紡ぐ全31ページのWebGLインタラクティブ展示。ページめくりや章ジャンプ、スポット名クリックでのマップ直行に対応しています。 |
| [プロモーション映像『一線江海』](https://loveeti.top/v3/film.html) | 無形文化遺産・文化観光・人文・食文化・新都市の5章構成で南通を紹介（素材出典・ライセンス表記付き）。 |
| [プレゼン版『詩句を大地に根づかせる』](https://loveeti.top/talk/) | 外部紹介用のWebスライド（全15ページ、約8〜10分）。矢印キーで進行、`P` でスピーカーノート、`F` で全画面、`C` で素材クレジット、`H` で全ショートカット一覧を表示します。 |
| [八首詩歌アーカイブ](https://loveeti.top/v3/shilu.html#archive) · [クラシック詩歌マップ](https://loveeti.top/v3/research.html) | 詩題や地名からさらに深く読み進め、関係図の手がかりをクリックして原詩と対照できます。 |
| [私の詩路パスポート](https://loveeti.top/v3/#passport) | 南通七境（海門・通州・如皋・如東・海安・啓東・崇川）の訪問スタンプや観察カードを記録。七境すべてを集めると「私のデジタル江海印象」を生成できます。 |
| [3Dガイド「小通（シャオトン）」](https://loveeti.top/v3/#top) | 右下の3Dキャラクター「小通」をクリックするとチャット枠の上に身を乗り出して対話します。各地点カードの「小通に聞く」からその場所について直接質問することも可能です。 |

> **ローカル保存について**：「小通」はサイト内の文献データとブラウザ内のルールに基づいて回答します。スタンプ・観察カード・旅人プロフィールは現在使用中のブラウザ（IndexedDB `zhangjian-poetry-observations-v2`）にローカル保存されます。ドメインやローカルポート番号が変わると別オリジン扱いになるため、記録を確認する際は元のアドレスからアクセスしてください。

---

## ディレクトリ構成と技術スタック

本サイトはネイティブの HTML・CSS・JavaScript（Three.js / Leaflet / ECharts）で構築されており、バックエンド不要で静的サーバーからそのまま配信できます。

```text
.
├── index.html                  # 公開ルート入口（クエリとハッシュを保持して ./v3/ へ誘導、JS無効時のフォールバック兼用）
├── v3/                         # 現行本番サイトディレクトリ（loveeti.top）
│   ├── index.html              # トップページ（水墨イントロ、七境マップ、モデルコース、詩路パスポート）
│   ├── exhibit.html            # 地方文献展デュアルマップ、スポット詳細、江海本棚、無形文化遺産・グルメ案内
│   ├── poetry.html             # 詩歌オーディオ・映像、読書ノート、年譜映像
│   ├── shilu.html              # 八首詩歌アーカイブと詩境注釈
│   ├── research.html           # クラシック詩歌マップ・人物とテーマの関係図
│   ├── film.html               # プロモーション映像『一線江海』
│   ├── handoff.html            # 図書館確認事項・資料引き継ぎページ
│   ├── jianghai/               # 全31ページの3Dモーション展示とWebGLシェーダーソース（jianghai/src/）
│   ├── js/                     # フロントエンドモジュール、文献データ、街路地図、3D「小通」制御スクリプト
│   └── README.md               # v3 ページ構成・ディープリンク仕様・保守チェックガイド
├── assets/                     # 共有アセット（朗読MP3、詩画MP4、ポスター、風景写真、Leaflet/ECharts）
├── classic/                    # 初期クラシック版シングルページ
├── film/                       # プロモーション映像への固定リダイレクト入口
├── talk/                       # 対外発表用Webスライド『詩句を大地に根づかせる』（全15ページ）
└── .github/workflows/deploy.yml # GitHub Pages 自動デプロイワークフロー
```

---

## ローカルプレビューと動作確認

GitHub からリポジトリ全体をクローンまたはダウンロードし、リポジトリのルートディレクトリで静的 HTTP サーバーを起動します。

```sh
python3 -m http.server 8879 --bind 127.0.0.1
```

ブラウザで [ローカル首页 (http://127.0.0.1:8879/v3/)](http://127.0.0.1:8879/v3/) を開きます。`v3/` 内のページは親ディレクトリ（`assets/` や `classic/` など）の画像・音声・映像・スクリプトを参照するため、ディレクトリ構造を保ったままプレビューしてください。

### 自動チェックの実行（任意）

Playwright と Chromium がインストールされている環境では、リポジトリルートから既存の QA チェックスクリプトを実行できます。

```sh
QA_URL=http://127.0.0.1:8879 node v3/qa/check-home.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-dual-map.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-culture.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-study-desk.cjs
```

### サブプロジェクトの再ビルド（任意）

- **プレゼン版スライド (`talk/`)**：`talk/src/story.js` のテキストや演出タイミングを編集後、`talk/` ディレクトリ内で `npm install && npm run build` を実行します（詳細は [talk/README.md](../../talk/README.md) を参照）。
- **モーション版展示 (`v3/jianghai/`)**：3Dシーンとシェーダーの再バンドル手順は [v3/jianghai/src/README.md](../../v3/jianghai/src/README.md) を参照してください。

---

## デプロイとリリース履歴

`main` ブランチへのプッシュは [GitHub Pages ワークフロー](../../.github/workflows/deploy.yml) によって [loveeti.top](https://loveeti.top/) に自動公開されます。

| バージョン | 記録・リリースノート |
| --- | --- |
| 2026-12-25 · 全サイトリニューアル＆新3D「小通」 | [リリースノート](../../v3/RELEASE-2026-12-25-REDESIGN.md) |
| 2026-12-24 · モーション版展示＆プロモーション映像 | [リリースノート](../../v3/RELEASE-2026-12-24-JIANGHAI.md) |
| 2026-11-24 · 「小通」ガイド導入 | [リリースノート](../../v3/RELEASE-2026-11-24-XIAOTONG.md) · [リリースタグ](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tree/production-2026-11-24-xiaotong) |
| 2026-11-24 · トップナビゲーション改善 | [リリースノート](../../v3/RELEASE-2026-11-24.md) · [直前のロールバック地点](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tree/production-2026-11-24-navigation) |
| 2026-11-22 · スポット写真＆詩歌オーディオ・映像 | [リリースノート](../../v3/RELEASE-2026-11-22.md) |
| それ以前のバージョン | [リリースタグ一覧](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tags) |

ロールバックを行う際は、対象バージョンとそれ以降のコミット差分を事前に確認し、GitHub 上の履歴を保持するため必ず新しい `git revert` コミットを作成して公開してください。ファイル配置、検証手順、ロールバック例については [メンテナンスガイド](../../v3/README.md) をご覧ください。

---

## 資料と素材クレジット

各スポットに対応する書目・ページ番号・詩文は詳細カードから確認でき、写真の出典とライセンスは関連ページに明記されています。図書館側の確認事項については [資料引き継ぎページ](../../v3/handoff.html) を参照してください。

- **濠河夜景** — 撮影：大眼夹、CC BY-SA 3.0。[元画像](https://commons.wikimedia.org/wiki/File:Hao_River_in_The_Evening.JPG)
- **南大街街景** — 撮影：4084470 0.smil、CC BY 4.0。[元画像](https://commons.wikimedia.org/wiki/File:Nantong_Bus_Route_G1_at_Nan_Dajie_in_Jiangsu,_China_20260219.jpg)
- **如東小洋口干潟（灘塗）** — 撮影：Alastair Rae、CC BY-SA 2.0。[元画像](https://commons.wikimedia.org/wiki/File:Xiaoyangkou_(15248630404).jpg)
