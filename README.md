# Learn Objective-C with TypeScript

这是一门面向 TypeScript / Web 开发者的中文 Objective-C 下午课。课程从文件与类结构出发，逐步覆盖对象、Foundation 集合、动态类型、Block、Delegate、内存所有权和 Category，最后以 `UserDirectory` 综合闯关收尾。

页面只对课程数据中具有确定答案的卡片题评分。它不包含 Objective-C 编译器，也不代表真实 iOS 工程的编译或运行验证。

## 本地构建与验证

项目通过 `.nvmrc` 使用 Node.js 24.19.0，并用 `ni` / `nr` 自动选择正确的包管理器。

```sh
nvm use
ni
nr build
nr test
open dist/learn-objective-c-with-typescript.html
```

`nr build` 会重建单文件离线课程；`nr test` 会先构建，再运行单元测试和 Chromium 端到端测试。最后一条命令会在 macOS 默认浏览器中打开已构建的离线页面。

## 源码结构

- `src/`：课程数据、状态与本地持久化、纯渲染函数、页面交互逻辑、样式和 HTML 模板。
- `scripts/`：将上述源文件内联为独立 HTML 的构建脚本。
- `tests/`：课程数据、状态、渲染与离线构建单元测试，以及真实 DOM 交互的 Playwright 测试。
- `dist/learn-objective-c-with-typescript.html`：纳入 Git 跟踪的最终单文件成品，没有运行时网络依赖，可直接离线打开。
