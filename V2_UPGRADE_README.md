# 星玥阳科技官网「东方工业美学 V2.0」深度升级包

本升级包在 V1 基础上完成了 **P0 级三维机械重构、单一常驻 WebGL 七幕连续滚动、真实工业概念摄影资产整合与安装脚本安全修复**，零新增第三方 npm 依赖（直接兼容现有 Next.js 16 + React 19 + Tailwind CSS v4 + Three.js）。

## 一、一键安装与一键回滚

1. **解压到 `bluewhale-sourcing` 仓库根目录**（与 `package.json` 同级）。
2. **执行一键安装脚本**（自动备份原文件，并将 `@import "../styles/oriental-industrial.css";` 正确插入到 `app/globals.css` 顶部 `@import` 区域，且绝不覆盖你原有的 `lib/validation/url.ts`）：
   ```bash
   node install-oriental-v2.mjs
   ```
3. **如需回滚**，直接运行安装时自动生成的回滚脚本：
   ```bash
   node rollback-oriental-v2.mjs
   ```

## 二、本包已包含的真实视觉与源码资产

### 1. 真实工业概念摄影（`public/photography/`，WebP 优化版）
- `public/photography/energy/thermal-power-field.webp`（第四幕汽轮机转子与紫色光学扫描线）
- `public/photography/coal/nc300-coal-conveyor.webp`（NC-300 入炉煤皮带光学监测）
- `public/photography/pipeline/nc500-pulverized-pipe.webp`（NC-500 风粉管道监测）
- `public/photography/lubrication/nc700-oil-bearing.webp`（NC-700 润滑油与精密齿轮微距）

### 2. 真实 PBR 程序化材质贴图（`public/textures/`）
- `public/textures/brushed-metal/albedo.png` & `roughness.png`
- `public/textures/copper/brushed.png`
- `public/textures/rice-paper/fiber.png`
- `public/textures/carbon/weave.png`

### 3. V2.0 核心架构文件
- `components/oriental/experience/ExperienceCanvas.tsx`：单一常驻 WebGL 画布、WebGL Context Lost 降级与完整 GPU 资源释放。
- `components/oriental/experience/IndustrialExperience.tsx`：Scene 01–07 连续滚动叙事总装，零强制滚动劫持，实时拉取 `/api/products`、`/api/cases`、`/api/news` 与懒加载 `FloatingAI`。
- `components/oriental/experience/PerformanceManager.ts`：高配桌面 / 办公电脑 / 移动端三级 DPR 与粒子预算。
- `components/oriental/materials/pbrMaterials.ts`：PMREM 程序化摄影棚 HDRI 环境反射、激光雕刻刻度环纹理、拉丝铝、阳极氧化钛、工业铜与镀膜光学玻璃。
- `components/oriental/scenes/ArmillaryAssembly.ts`：三层独立机械环、轴承座与锁紧螺母、12 颗六角螺栓、8 叶片光阑、多层透镜、铜质绕组，采用 `EdgesGeometry(22°)` 真实 CAD 轮廓线。
- `components/oriental/scenes/CamSimulation3D.ts`：三维 CNC 主轴、旋转立铣刀、虎钳夹具、工作台与 G00/G01/精加工三维路径及实时坐标 HUD。
- `components/oriental/scenes/UniverseScene3D.ts`：GPU 星空粒子、`InstancedMesh` 工业星球光点、自定义 GLSL 菲涅耳大气层着色器与行星轨道。
- `components/oriental/ui/AdaptiveOrientalHeader.tsx`：随章节明暗自适应切换的直角导航栏、顶部进度细线与产品目录展开面板。
- `lib/oriental/safe-image.ts`：独立图片 URL 安全守卫，避免与现有 `lib/validation/url.ts` 冲突。

## 三、透明说明：需在本地环境完成的验收项

由于当前生成环境未开启联网且无完整 `bluewhale-sourcing` 依赖树，以下几项无法在打包前直接执行，请安装后在本地完成验收：
1. 运行 `npx tsc --noEmit && npm run lint && npm run build` 确认类型检查与生产构建通过。
2. 启动 `npm run dev` 后，在 `1920×1080`、`1440×900`、`768×1024`、`390×844` 分辨率下检查滚动镜头衔接与控制台无报错。
3. 后续如有真实企业实拍产品图或 Blender `.glb` 精密机械模型，直接替换 `public/photography/` 对应图片或在 `ArmillaryAssembly.ts` 中接入 `GLTFLoader` 即可。
