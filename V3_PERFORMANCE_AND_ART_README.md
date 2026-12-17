# 星玥阳科技官网 V3.0 — 环境艺术与性能重构说明

本升级包专门解决 **740MB 高内存占用** 与 **纯色白底悬浮模型（Blender 预览感）** 两大核心问题，零新增第三方 npm 依赖。

## 一、一键安装与回滚

1. 解压覆盖至 `bluewhale-sourcing` 根目录（与 `package.json` 同级）。
2. 执行一键安装脚本：
   ```bash
   node install-oriental-v3.mjs
   ```
3. 如需回滚，执行自动生成的：
   ```bash
   node rollback-oriental-v3.mjs
   ```

## 二、核心重构与优化明细

### 1. 环境艺术（告别“乳白空底悬浮模型”）
新增 4 张轻量 WebP 全景环境层（全部 4 张合计仅 **213 KB**）：
- `public/environments/opening/jiangnan-industry-panorama.webp`（56 KB, 1920×823）— 江南远山晨雾 + 未来中国工业园区 + 天体轨道
- `public/environments/engineering/precision-laboratory.webp`（73 KB, 1600×900）— 精密光学与机械工程实验室
- `public/environments/energy/industrial-dusk.webp`（68 KB, 1600×900）— 工业黄昏电厂远景（该章节主动释放 WebGL 显存）
- `public/environments/cosmic/deep-space.webp`（16 KB, 1920×823）— 深空低饱和星云全景（替代高开销体积渲染）

### 2. 性能与内存专项重构
- **单一常驻 WebGL + 单活跃场景真销毁**：`RenderDirector.tsx` 同一时刻只在显存中挂载 **1 个** 三维环境（`armillary` / `cam` / `cosmic` / `none`），切换时真正调用 `geometry.dispose()` / `material.dispose()` / `texture.dispose()`，而不是仅仅隐藏 `visible = false`。
- **脏标记按需渲染（Dirty-State Rendering）**：画面静止时跳过 `renderer.render()`，阅读静态内容时 GPU 负载趋近空闲。
- **消除持续 360° 展览式自转**：浑天仪改为克制的精密仪器静止构图，仅响应轻微鼠标视差与极缓校准呼吸。
- **`InstancedMesh` 合批**：将 12 颗六角螺栓、8 根加强筋、4 个轴承锁紧螺母分别合并为单次 Draw Call。
- **可逆高度场 3D CAM**：`CamHeightfieldEnv.ts` 使用 28×20 轻量高度场网格实时呈现立铣刀局部材料去除。
- **贴图显存压缩**：激光刻度纹理减半至 `512×64`，粗糙度贴图降至 `256×256`，DPR 严格限制在 `1.5`（高配）/ `1.25`（均衡）/ `1.0`（低配移动端）。

## 三、本地真实性能验收方法（不伪造跑分）

由于本打包环境无联网权限与完整项目依赖，未执行 `npm run build` 或 Chrome 堆快照实测。安装后请在生产模式（`npm run build && npm run start`）打开浏览器控制台，直接运行：

```js
window.__UNIVERSE_PERF__
```

即可实时查看当前的 `tier`、`drawCalls`、`triangles`、`geometries`、`textures`、`activeEnvironment`、`isIdle` 与 `lastFrameMs`，并配合 Chrome DevTools 的 **Performance** 与 **Memory → Heap Snapshot** 完成前后对比验收。
