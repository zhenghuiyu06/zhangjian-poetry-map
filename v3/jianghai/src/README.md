# 动效版与宣传片的源码

`deck.js` 是网页动效版，`film.js` 是宣传片，两者共用同一套三维场景：

- `lib.js` 时间与缓动、贴图、天色；`mats.js` 布、海、天、线的着色器；`parts.js` 帆、线、云、塔、风机、船、白鹭、风筝；`post.js` 画面合成与转场。
- `worlds.js` 宣传片场景；`deckworlds.js` 动效版专用场景；`mapdata.js` 七境轮廓；`aspect.js` 图片长宽比。
- `build_html.py` 生成 `index.html`，31 页文字都在这里。

改完后在本目录打包（需要 Node）：

```sh
npm i three@0.170 esbuild
npx esbuild deck.js --bundle --minify --target=es2021 --outfile=../deck.js
```

改字之后记得更新 `../fonts/` 里的字体子集，否则新字会显示成系统字体。`film.js` 需要宣传片用到的原尺寸图片，仓库里没有放。
