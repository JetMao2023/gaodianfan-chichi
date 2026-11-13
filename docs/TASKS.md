# TASKS

## 当前阶段：项目基础规范建立
- [x] GitHub 私有仓库创建并验证 ChatGPT GitHub Connector 读写权限
- [x] 建立 AGENTS.md
- [x] 建立 docs/PRD-V2.0.md
- [x] 建立 docs/ARCHITECTURE.md
- [x] 建立 docs/DECISIONS.md
- [x] 更新 README.md
- [x] 评估微信开发技术栈与本地开发环境（Issue #1，见 [技术提案](TECH-STACK-RECOMMENDATION.md)）
- [x] 建立轻量测试方案（见 [测试方案](TEST-PLAN.md)，产品用例随实现补齐）
- [x] 核对六个 Codex 基础职能窗口的职责与交接方式（见 [协作与交接规范](COLLABORATION.md)）

## 本地团队配置（2026-11-13）

- [x] 用户确认由 Windows 本地 Codex 担任唯一日常任务协调入口，[Issue #7](https://github.com/JetMao2023/gaodianfan-chichi/issues/7) 保留为总控日志。
- [x] 建立六份职能规则与统一交接模板，见 [协作规范](COLLABORATION.md)。
- [x] 五个独立职能聊天已完成初始配置，保留供专项讨论和人工复核。
- [x] 首次协作演练通过，用户批准 01 按任务启动职能子智能体作为默认模式。
- [ ] 评审 PR #14，并在获得合并授权后处理与 PR #13 的共同文档。
- [x] PR #13 的 Windows 编译及模拟器五系列首页已验证，见 [Issue #11 记录](https://github.com/JetMao2023/gaodianfan-chichi/issues/11#issuecomment-6843306732)。
- [ ] 后续按 #12 验收 PR #13 的模拟器完整流程、真机触摸和触觉、包体；正式 AppID 另待确认。

## 开发阶段
- [ ] 核心业务引擎
  - [x] 五系列候选池、等概率抽取及空池处理（含自动化用例）
  - [x] 拆封状态与重复事件处理（含取消、重新装盒和迟到事件用例）
  - [ ] 价格等级计算（待确认阈值与边界归属）
- [ ] 菜品数据与资源
  - [x] 菜品字段、分类、图片验收规范与校验模块（见 [菜品数据规范](DISH-DATA.md)）
  - [ ] 首批菜品与授权图片入库
- [ ] UI 与交互原型
- [ ] 微信平台适配
- [ ] 集成测试与真机验收
- [ ] 发布准备
