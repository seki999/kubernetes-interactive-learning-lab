# Kubernetes 中文交互学习实验室 2.0

> 本项目是 Kubernetes 教学模拟器，**不会连接或操作真实 Kubernetes 集群**。所有资源、3D 架构动画、命令和配置均在浏览器本地内存中模拟执行，刷新页面或重置即可还原，不会对任何真实基础设施产生影响。

一个完全基于浏览器前端技术实现的 **Kubernetes 2.0 沉浸式交互学习平台**：无需后端服务器、无需付费 LLM API、无需真实集群，保留全部原有课程、命令、YAML、实验、故障场景、请求追踪、架构设计器和进度管理，并全面升级为集 **3D 动态架构、Alex & Ken 双人技术对话、Web Speech 语音朗读、交互实战与多题型知识检查** 于一体的云原生学习实验室。

在线体验：`https://seki999.github.io/kubernetes-interactive-learning-lab/#/`

---

## 2.0 核心升级亮点

### 1. 统一教学引擎（Teaching Engine）

位于 `src/teaching/`，通过统一教学事件总线与原有 Kubernetes 模拟领域事件总线（`eventBus`）实时联动：

- **DialogueEngine**：Alex（资深 Kubernetes 云架构师）与 Ken（软件工程师）双人真实技术对话脚本管理，支持中/英/双语切换与知识点跳转。
- **SpeechEngine**：基于 Web Speech API（`SpeechSynthesis`）实现播放/暂停/继续/停止、语速调节、双角色独立声线选择、中英/双语字幕、页面切换自动停止、首次播放需用户点击触发；浏览器不支持语音时自动优雅降级为文字同步教学。
- **TimelineEngine**：由真实语音 `onend` 事件和虚拟集群领域事件驱动步骤推进，而非死板固定延时。
- **SceneEngine & HighlightEngine**：同步驱动 3D 摄像机聚焦、组件动画、终端命令与 Monaco YAML 精确行高亮。
- **PracticeEngine**：优先验证虚拟 etcd 真实资源状态与真实命令输出，接受等价正确命令（如 `kubectl get po -A` 等价于 `kubectl get pods --all-namespaces`）。
- **QuizEngine & ProgressEngine**：支持 8 种题型（单选、多选、判断、命令输入、YAML 填空、故障分析、组件关系、虚拟集群状态验证），自动收集错题本、薄弱知识点分析、断点续学、已掌握课程标记与自定义复习计划。

### 2. 3D 动态 Kubernetes 架构（`/#/cluster`）

- 使用 **Three.js 代码生成 25 种可识别 3D 几何模型**（无外部 3D 模型资源依赖），完整覆盖：
  - 控制平面：`API Server`、`etcd`、`Scheduler`、`Controller Manager`
  - 节点与运行时：`Worker Node`、`Kubelet`、`kube-proxy`、`Container Runtime`
  - 逻辑隔离与工作负载：`Namespace`、`Pod`、`Container`（`InstancedMesh` 优化）、`Deployment`、`ReplicaSet`、`StatefulSet`、`DaemonSet`、`Job`、`CronJob`、`HPA`
  - 网络与配置存储：`Service`、`Endpoints`、`Ingress`、`ConfigMap`、`Secret`、`PV`、`PVC`
- 明确区分 **4 类连接线与粒子流**：资源所有权（实线箭头）、逻辑选择/隔离（虚线）、API 控制面通信（青色脉冲）、模拟网络流量（流动粒子）；`Namespace` 严格呈现逻辑资源隔离，与物理 `Node` 包含关系解耦。
- 支持旋转/缩放/拖动/全屏、分层显隐、爆炸视图、模型间距、透明度、组件搜索定位、摄像机自动巡游、25 组件双人语音巡讲、独立教学示例集群切换（不破坏当前实验数据），以及 **WebGL 不可用时自动降级为 2D 拓扑图**。
- 完整保留原有 **2D 拓扑图** 与 **资源列表 + 详情面板** 视图。

### 3. kubectl 交互终端升级（`/#/terminal`）

- 保留完整 xterm.js 终端、命令历史与 Tab 自动补全。
- 覆盖全部 **26 条 kubectl 命令**（22 条真实模拟执行 + 4 条诚实标注边界的未实现命令）的双人对话讲解、语法/参数/场景/架构变化/常见错误速查卡与**自动输入演示**。
- 新增 **教学模式、跟练模式、独立练习模式、考试模式**，所有命令交由真实模拟器执行并校验。

### 4. YAML 实验室升级（`/#/yaml-lab`）

- 保留 Monaco Editor、实时中文校验、应用前 Diff 预览、Apply/Delete/导出功能。
- 覆盖全部 **17 种 Kubernetes 资源模板 + 完整多文档清单**，实现**语音播放同步高亮编辑器对应行** + 联动 3D 模型。
- 新增 **自动逐行讲解、YAML 填空练习、YAML 错误修复练习、从零编写 YAML 练习**。

### 5. 请求追踪器升级（`/#/traces`）

- 保留原有筛选器、模拟 HTTP 请求详情、步骤展开、重播与 JSON 导出。
- 新增 **14 大核心场景**（Pod 创建调度、Deployment、Service 选择、Rolling Update、Rollback、HPA、Pod 自愈、Node 故障、PVC-PV 绑定、Job/CronJob、StatefulSet、DaemonSet、ImagePullBackOff、CrashLoopBackOff），支持一键真实触发、3D 运行流向联动、Alex & Ken 双人讲解，以及清晰的**真实 K8s 原理 vs 浏览器模拟器简化对照**。

### 6. 课程中心与首页升级（`/#/courses`、`/#/`、`/#/progress`）

- 完整保留全部 **32 节课程、28 个实验、20 个故障场景**。
- 每节课程新增双人语音精讲、联动 3D 架构演示、可直接试跑的命令演示、关联 YAML/Trace/故障排查、多题型知识检查、已掌握标记与断点续学；支持 32 课连续播客模式。
- 首页保留原有 Kubernetes 历史时间轴与 CNCF 82% 生态数据，新增继续上次学习、今日学习任务、6 大沉浸式入口、Alex & Ken 双人技术播客演播室、错题与薄弱点、自定义复习计划。

---

## 诚实透明的模拟边界说明

为避免误导学习者，以下尚未实现或教学简化的能力在对应界面与讲解中均有明确标注，绝不伪造运行结果：

- **未实现资源**：PodDisruptionBudget（PDB）、RBAC（Role / RoleBinding / ServiceAccount）、NetworkPolicy。
- **未实现命令**：`kubectl exec`、`kubectl edit`（引导至 YAML 实验室）、`kubectl auth`、`kubectl diff`（引导至 YAML 实验室变更预览）。
- **轻量版模拟**：
  - `StatefulSet` 保留固定序号命名与同名自愈，不模拟 OrderedReady 顺序等待、`volumeClaimTemplates` 自动创建独立 PVC 与 Headless DNS 解析。
  - `Ingress` 执行后端 Service 存在性静态校验与 3D/2D 拓扑展示，不运行真实 HTTP(S) 七层代理或 TLS 终止。
  - `HPA` 与 `kubectl top` 由可控的 Metrics Simulator 驱动（非随机数，冷却窗口压缩到秒级便于教学观察）。
  - 浏览器不运行真实容器进程、Linux iptables/IPVS 或多节点 Raft 共识。

---

## 技术栈

- React 19 + TypeScript（strict）+ Vite 8（Rolldown）
- Three.js（按需代码分割加载，`InstancedMesh` 优化，DPR 上限限制与完整资源释放）
- React Router 7（`HashRouter`，兼容 GitHub Pages 无服务器静态部署，`base: './'`）
- Zustand 5（`localStorage` + `IndexedDB` 持久化）
- Tailwind CSS 4（深色 / 浅色主题切换）
- Monaco Editor + xterm.js + @xyflow/react + @dnd-kit/core + framer-motion
- Vitest 4 + React Testing Library + Playwright E2E + ESLint 10 + Prettier

## 本地开发与验证

```bash
npm install
npm run dev            # 本地开发（默认 http://localhost:5173）
npm run format:check   # Prettier 格式检查
npm run lint           # ESLint 代码检查
npm run test           # Vitest 单元测试与 100% 内容覆盖率审计
npm run build          # TypeScript 校验 + 生产构建（dist/）
npm run test:e2e       # Playwright 端到端测试（全页面验证）
```

## 部署到 GitHub Pages

仓库已内置 `.github/workflows/ci.yml` 与 `.github/workflows/deploy.yml`：

1. 在 GitHub 仓库 Settings → Pages 中将 Source 设为 **GitHub Actions**。
2. 合并到 `main` 分支后自动构建并部署到 `https://seki999.github.io/kubernetes-interactive-learning-lab/#/`。
