// 压缩 GLB：量化 + meshopt
import { createRequire } from 'module'; const rq = createRequire('/home/claude/work/talk/node/x.js');
const { NodeIO } = await import(rq.resolve('@gltf-transform/core')); const { ALL_EXTENSIONS } = await import(rq.resolve('@gltf-transform/extensions')); const f = await import(rq.resolve('@gltf-transform/functions')); const mo = await import(rq.resolve('meshoptimizer'));
await mo.MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': mo.MeshoptDecoder, 'meshopt.encoder': mo.MeshoptEncoder });
const d = await io.read(process.argv[2]); const plain = process.argv[4] === 'plain';   // plain：只量化、不用 meshopt（单文件演讲稿里不带解码器）
if (plain) await d.transform(f.quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 13, quantizeWeight: 8 }));
else await d.transform(f.reorder({ encoder: mo.MeshoptEncoder, target: 'size' }), f.quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 13, quantizeWeight: 8 }), f.meshopt({ encoder: mo.MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 13 })); await io.write(process.argv[3], d);
