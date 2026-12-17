# 星玥阳官网 XY6–XY10 验收

在同一提交上分别核对 PR 的 Actions CI 和 GitHub combined status 中的 Vercel。预览从 Vercel 在独立标签打开。构建成功仅表示编译和构建检查通过。下列交互使用隔离样本，拦截写入、邮件、翻译和上传，不操作生产数据。

## 页面与流程

桌面 1440 px、手机 375 px 各走一次。确认商标、紫黑配色、东方装饰和直角保留，标题、按钮和键盘焦点可见，页面无整体横向滚动。

1. **XY6** 首页「按行业选择监测方案」依次进入炼油、化工、煤电、制药、烟草、农业。刷新各自锚点，确认现场问题、选型路径和准备项对应行业。从 /solutions#coal-power 进入 /power-plant#mill。开启自动导览后触摸地图、移出可视区或切换标签，等待 7 秒，工序应保持不变。「定位当前工序」应重新居中。产品链接查询失败仍能进入产品中心和咨询。
2. **XY7** 在 /products 选择两款，增至三款后第四款不可选，移除后可补选。手机在对比表区域横滑。勾选部分现场清单，打印预览核对型号及「已备」「待备」。同标签带入咨询，确认链接不含清单正文，30 分钟后过期。带入的中文清单可编辑。
3. **XY8** 在 /inquiry 切换中、日、英，测试无效邮箱、核对、返回编辑和连点。模拟 400/413 后提示应获焦且只能先返回修改。模拟 503 后可重试，内容不变时沿用同一提交键，成功进入 /inquiry/success。去重限同一进程、同一键，成功记录保留 10 分钟。跨实例、冷启动或无键请求不保证去重。邮件送达另验。
4. **XY9** 未认证调用 /api/workspace/inquiries 的 POST 不得返回记录。隔离环境登录 /workspace 的「客户询盘」，以 21 条样本验证 20+1 翻页。按公司、联系人、邮箱、产品、型号分别检索，叠加语言筛选，检查清空、无结果、打开明细及登录过期。列表不返回电话和邮箱，关键词不得进入 URL。
5. **XY10** 检查首页和 API 响应的 nosniff、SAMEORIGIN、Referrer-Policy、Permissions-Policy 和 CSP。CSP 限制嵌入来源、基址、对象及表单目标，不限制脚本来源。GET /api/health 仅保留布尔字段 ok，正常 200，数据库查询报错或异常 503，均 no-store。依赖旧 data.status 或 details 的监控需改用 HTTP 状态或 ok。健康检查只探测数据库可读性，不检查写入、邮件或登录。

## 请求边界与回归

使用 Node 22.15 以上的 22.x 或 Node 24，安装锁定依赖后运行以下命令。测试替代外部服务，无需真实凭据。

```sh
npm ci
node --experimental-strip-types --test tests/*.test.mjs
npx tsc --noEmit
npm run lint
npm run build
```

| 路径 | 整个请求体上限 |
| --- | --- |
| /api/inquiry、/api/site-assistant | 20,000 字节 |
| /api/agent | 24,000 字节 |
| /api/workspace/auth、/api/workspace/inquiries | 分别 4,096、2,048 字节 |
| /api/workspace、其下的 products、products/[id]、cases、documents、news/translate | 256 KiB |
| /api/workspace/news | 2 MiB |
| /api/workspace/media | 10 MiB + 64 KiB，单文件 10 MiB |

按实际字节计数。声明过大或分块累计超限返回 413，类型不匹配返回 415，损坏的 JSON、UTF-8 或表单返回 400。后台受保护写入先验证身份。媒体仅检查大小和 MIME 白名单，不解码验证图像。平台可能先行拒绝大请求，应用限额不代表平台可接收同等大小。
