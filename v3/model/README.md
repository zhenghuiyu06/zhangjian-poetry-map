# 小通的模型

照头像原图重新捏的一只狼：36,148 个三角面、51 根骨头、一张 2048 的颜色贴图。页面加载的是 `../assets/xiaotong-wolf.glb`（约 0.87 MB），动作在 `../js/xiaotong-motion.mjs`。

| 文件 | 做什么 |
| --- | --- |
| `sdf.py` | 距离场小工具：椭球、变粗细的管子、毛尖、软并软减、抽网格、磨平 |
| `sculpt.py` | 捏形状、定颜色。改长相改这里 |
| `bake.py` | 高模减面、展 UV，把颜色、细节法线、遮蔽烤成贴图 |
| `rig.py` | 摆骨骼、算权重，写出 GLB |
| `pack.mjs` | 量化和压缩 GLB |
| `avatar.py` | 渲染 `xiaotong-wolf-avatar.webp`、`xiaotong-head.webp` 两张备用图 |
| `vendor.mjs` | 页面用到的 three.js 部件清单，用 esbuild 打成 `../vendor/xiaotong-webgl.mjs` |

重新生成（Python 3.11 以上，另需 Node）：

```sh
pip install numpy numba scipy scikit-image opencv-python pillow xatlas fast-simplification embreex
mkdir -p out && python3 bake.py .0095 2048
python3 rig.py 1024 out/site_raw.glb && node pack.mjs out/site_raw.glb out/site.glb
```

`bake.py` 在两核机器上跑两分多钟。`sculpt.py` 里球衣号码用到系统字体 Noto Sans CJK Black。

动作脚本不依赖 three.js，只往骨头上写位置和旋转。`CLIPS` 是整套动作（站着踩球、带球跑、射门、欢呼、被拎起来、趴在窗沿），`OVER` 是盖在上面的动作（挥手、说话、想事情、打瞌睡、看输入框）。耳朵、尾巴和脸边的毛由弹簧自己晃，不用手调。
