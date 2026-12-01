# 水滴四章：从 v1 原样搬来的两个文件

来源：v1 仓库 [Crithei/huanglong-poi-route-prototype](https://github.com/Crithei/huanglong-poi-route-prototype)，本地提交 `28797c5`（2026-10-27「寻泉裂隙」版，含三消开路的第一章）。复制于 2026-11-02，内容未改动。

| 文件 | v1 原路径 | 作用 | 全局名 |
| --- | --- | --- | --- |
| `follow-state.js` | `follow-state.js` | 四章状态机：解锁、互动规则、计时推进、奖励、存档校验 | `window.HuanglongJournal` |
| `water-scene.js` | `assets/water-scene.js` | Three.js 0.180.0 低多边形场景（打包产物，约 575 KB，含 Three.js） | `window.HuanglongWaterScene` |
| `THREE-LICENSE.txt` | `assets/THREE-LICENSE` | Three.js 的 MIT 许可证，随打包产物分发时必须保留 | — |

v3 的界面在 `src/features/water.js`，只调用这两个文件公开的函数，不改它们。

- `follow-state.js` 在页面启动时加载（存档校验要用）。
- `water-scene.js` 体积大，只在第一次打开章节页时加载；加载失败或浏览器不支持 WebGL 时，章节页显示二维示意，互动照常可完成。

## 要改玩法或模型时

- 改规则、文案判定：在 v1 的 `follow-state.js` 改并跑 v1 的测试（`npm test`），再复制过来；
- 改三维模型：2026-11-30 起场景源码复制到了 v3 的 `tools/water/src/`（第 1、2 章的画面已在 v3 改过，和 v1 不再相同）。在那里改，然后
  `cd tools/water && npm install && npm run build`，会重新生成本目录的 `water-scene.js`。不要再从 v1 复制 `water-scene.js` 过来覆盖。

第 1 章（穿过山林）：背后加了雪山和融雪源头，针叶林里夹秋天的白桦，林下有苔藓、草丛和飘落的叶子；棋盘格改成顺着坡面的六边形土块，三种落叶是真的叶形（阔叶、枫叶、扇形叶）；坡体侧面露出土层，坡脚有水汽。
第 2 章（走进岩层）：山顶积雪和飘雪，石灰岩层深浅交替并画出层面线，剖面上有几个溶蚀小洞；水带上 CO₂ 后裂隙里的水发青光，正在溶解的石灰岩块和析出的矿物发暖光；CO₂ 气团加了绕着转的小气泡。
