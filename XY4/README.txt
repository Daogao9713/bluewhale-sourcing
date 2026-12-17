星玥阳科技 | XY4 · 光学与工业
适配 Daogao9713/bluewhale-sourcing 的 V3 项目，基准提交 81ee0f039cb35fab079f6fa95ec7e63161b55b0e
本包为前端增量升级。原有 Next.js、Three.js、V3 模型、纹理、工业摄影、公司资料与商标继续使用。请保留 V3 目录。

一、Windows 使用方法

先停止运行中的开发服务器。解压后，把整个 XY4 文件夹放在项目根目录中，与 package.json 同级。例如
E:\Project\global\bluewhale-sourcing\XY4\1-install.cmd

双击 1-install.cmd，看到安装完成后，在项目根目录运行 npm run dev。
也可以把项目根目录拖到解压后的 1-install.cmd 上，安装包可一直留在项目外。
需要先检查文件时，双击 3-check.cmd。它只检查，不写文件。
要恢复原版，先停止服务，双击 2-rollback.cmd，再重新启动。
如果用 Git 管理项目，建议仅提交 app、components 和 public 下本次变化的文件，XY4 工具目录可移到项目外保留。
安装只更新本地文件。原项目已有的 Node.js 及依赖可沿用。建议 Node.js 22 或 24。首次下载原仓库时，先按原项目配置环境变量和依赖。

二、终端使用方法

在项目根目录打开 PowerShell、CMD 或终端，分别执行所需命令
node XY4/upgrade.mjs check
node XY4/upgrade.mjs install
npm run dev
node XY4/upgrade.mjs rollback

如安装包在外部，给 check、install 或 rollback 追加项目目录参数。涉及空格时用双引号。
例如 node upgrade.mjs install "E:\Project\global\bluewhale-sourcing"

三、保护与恢复

安装器自动核对项目名、依赖文件、升级内容的 SHA-256 及旧版文件指纹。相同内容的重复安装会跳过。
若旧文件已有本地变更或与基准不同，安装器会列出冲突并停止。请保留你的修改，在基准版本的独立副本中安装后用 Git 比较差异。
备份存放于项目旁的 .bluewhale-sourcing-xy4-backups 文件夹。请保留该目录并使用原项目路径回滚。
回滚会恢复先前文件、清理本次新建的文件，可能留下空目录。安装后手动编辑的文件会触发保护。请先另外保存你的修改。
若安装意外中断，可先运行 rollback 再重试。执行期间请勿同时运行多个安装器。
payload.gz 包含全部升级源码和新增图片，安装时才解出，避免额外 TypeScript 文件影响生产构建。
升级工具不会推送、发布网站、修改数据库、环境变量或依赖版本。

四、体验路径

首页两侧箭头切换三组场景。“三维实验室”内可以拖动模型、缩放、调整装配距离、切换线框及剖切，或回放 CAM 型腔轨迹和天体轨道。关闭窗口会释放渲染器。
光谱区可以切换近红外、中红外、拉曼。拖动或用方向键操作曲线游标。
产品中心支持按名称、型号、关键词与分类筛选。产品详情优先使用后台资料，缺图时显示场景示意。规格表按后台已有的平面键值数据展示。
新增 /cases/[slug] 读取公开案例，新闻列表适配多语言标题和摘要字段。行业方案列出六类现场问题。
首屏浑天仪及工业背景为品牌概念图，光谱、模型、铣削和轨道供原理演示。产品规格、实物外观和技术能力以企业正式资料为准。
预览图及本次测试结果见同目录 preview 和 TESTS.txt。
