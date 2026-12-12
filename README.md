# DSH Mobile Workbench

面向 **DSH 0.3.0-rc.1** 的手机工作台。当前版本 **3.5.3**，使用独立的语义化版本号，安装包名为 `dsh-web-mobile`。

## 使用方式

工作台在宽度小于 1024px 的触屏设备上启用。底部导航提供会话列表、会话和工作区；会话页内可切换对话与轨迹，打开当前会话的下游智能体目录，并返回直接父会话。

- 日常输入限高滚动；展开编辑使用同一个编辑器，保留草稿、选区和附件。
- 工作区提供官方文件、预览和终端；轨迹与工具详情使用官方渲染器。
- 模型、权限、发送、提问和审批由 DSH 处理。
- 点顶栏上下文圆环旁的钱包图标，查看 Credits 缓存中的余额、用量与重置时间。手机底部不常驻额度，桌面布局不变。
- 输入区适配软键盘可见区和屏幕安全区；鼠标设备保持官方桌面布局。

PWA 使用深色几何终端图标；通过插件 `name` / `shortName` 配置可区分工作站与服务器的安装建议名称，也可以在会话列表顶栏的「安装名称…」中按浏览器手动改名。配置例子、两种改名方式的限制、演示与架构见 [工作台指南](WORKBENCH.md)。

移动连接失败后可探测认证过期并弹窗提醒先保存未发送内容和附件，再手动刷新；不会自动刷新或停止核心重试。此提示需要 Host 公开 `connection.state`；Access 部署配置与接口要求见[认证提示说明](WORKBENCH.md#连接失败后的认证提示)。

## 安装

使用本地构建或已发布并核实的 tarball 安装（本地升级产物不表示已发布 Release）：

```sh
dsh plugin --profile web add \
  ./dsh-web-mobile-3.5.3.tgz \
  --config.auto-install-peers=false
```

更新已运行的实例后，按正常服务方式重启并刷新页面。

## 开发与验证

需要 Node.js ^24.22.3 或 >=26.13.1 和 pnpm。

```sh
pnpm install --frozen-lockfile
pnpm verify
pnpm test:core
pnpm build
```

本机浏览器冒烟：先 `pnpm exec playwright install chromium`，构建并启动隔离 demo，再运行 `pnpm test:browser`（默认 390×844 触屏；从 `.demo-home/url.txt` 或 `DSH_BROWSER_URL` 连接）；其他视口和 helper 见[浏览器测试说明](<tests/browser/README.md>)。此测试只在本机手动运行，不加入 CI。

构建输出位于 `lib/`。源码与构建输出一并提交；开发约定见 [AGENTS.md](AGENTS.md)。rc.1 逐项适配与最终浏览器检查点见[兼容性与验收参考](docs/compatibility.md)。

## 已知限制

管理面板打开时，浮层后面的对话区和会话列表只被遮罩挡住点击，不是 inert；键盘或读屏器的焦点可能移到浮层后面。

## 来源与许可证

项目基于 [mexiaosqwq/dsh-web-mobile](https://github.com/mexiaosqwq/dsh-web-mobile)，保留原作者信息和 [MIT 许可证](LICENSE)。移动工作台使用独立版本号维护。
