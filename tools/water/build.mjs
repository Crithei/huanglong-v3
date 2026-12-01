// 打包一滴水的三维场景：src/water-scene.mjs → vendor/huanglong-water/water-scene.js（IIFE，含 Three.js，全局名 HuanglongWaterScene）
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(here, '../../vendor/huanglong-water');
await build({entryPoints: [path.join(here, 'src/water-scene.mjs')], outfile: path.join(out, 'water-scene.js'), bundle: true, minify: true, format: 'iife', target: ['es2020'], legalComments: 'eof'});
// Three.js 的 MIT 许可证已在 vendor/huanglong-water/THREE-LICENSE.txt，升级 three 版本时记得一起换
console.log('water-scene.js', fs.statSync(path.join(out, 'water-scene.js')).size, 'bytes');
