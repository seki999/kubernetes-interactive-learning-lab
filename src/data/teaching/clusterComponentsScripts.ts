import type {
  CameraTarget,
  TeachingAnimationType,
  TeachingScript,
  TeachingStep,
} from '@/teaching/types'

export interface ClusterComponentGuideSpec {
  id: string
  name: string
  nameZh: string
  layer:
    | 'control-plane'
    | 'node-runtime'
    | 'workload'
    | 'network'
    | 'config-storage'
    | 'namespace'
  color: string
  geometryLabel: string
  cameraTarget: CameraTarget
  animationType: TeachingAnimationType
  command: string
  scenarioZh: string
  scenarioEn: string
  questionZh: string
  questionEn: string
  principleZh: string
  principleEn: string
  demoZh: string
  demoEn: string
  followupZh: string
  followupEn: string
  deepDiveZh: string
  deepDiveEn: string
  practicePromptZh: string
  practicePromptEn: string
  summaryZh: string
  summaryEn: string
  simulationNoteZh?: string
  simulationNoteEn?: string
  relatedComponents: string[]
}

export const CLUSTER_COMPONENT_SPECS: ClusterComponentGuideSpec[] = [
  {
    id: 'api-server',
    name: 'API Server',
    nameZh: 'API Server（集群统一入口）',
    layer: 'control-plane',
    color: '#0284c7',
    geometryLabel: '正八面体核心与轨道环',
    cameraTarget: { position: [0, 14, 16], lookAt: [0, 9.5, -2] },
    animationType: 'api-sync',
    command: 'kubectl cluster-info',
    scenarioZh:
      '在生产集群里，不论你是敲 kubectl、提交 CI/CD YAML，还是集群内部组件同步状态，第一站全都汇聚到 API Server。',
    scenarioEn:
      'In production, whether you run kubectl, submit CI/CD manifests, or let internal controllers sync state, every request lands at the API Server first.',
    questionZh:
      'Alex，为什么不能让 Scheduler 或 Kubelet 直接读写 etcd 呢？全部经过 API Server 不会成为瓶颈吗？',
    questionEn:
      'Alex, why not let the Scheduler or Kubelet read and write etcd directly? Does routing everything through the API Server become a bottleneck?',
    principleZh:
      'API Server 是唯一被允许直接访问 etcd 的组件，它统一负责认证、鉴权、准入控制（Admission）和 Schema 校验，并把变更以 Watch 事件流推送给所有订阅者。它本身是无状态的，可以水平扩展多副本。',
    principleEn:
      'The API Server is the sole gatekeeper to etcd. It centralizes authentication, authorization, admission control, and schema validation, then fans out Watch events. Because it is stateless, you scale it horizontally.',
    demoZh:
      '看 3D 控制平面中央发光的蓝色正八面体：API Server 接收请求后，立即向 etcd 写入，再通过青色 API 脉冲把 Watch 事件广播给 Scheduler 和 Controller Manager。',
    demoEn:
      'Watch the glowing blue octahedron in the control plane: after receiving a request, API Server writes to etcd and broadcasts cyan Watch pulses to Scheduler and Controller Manager.',
    followupZh: '那乐观锁和 resourceVersion 也是 API Server 负责协调的吗？',
    followupEn:
      'Does the API Server also coordinate optimistic concurrency and resourceVersion?',
    deepDiveZh:
      '没错！每个对象都带 resourceVersion，并发修改时 API Server 会校验版本冲突并返回 409 Conflict，避免控制器互相覆盖。常见误区是把 API Server 当作普通业务网关暴露公网而缺少鉴权保护。',
    deepDiveEn:
      'Exactly. Every object carries a resourceVersion so concurrent updates detect conflicts with 409 Conflict instead of clobbering each other. A common mistake is exposing the API Server publicly without strict auth.',
    practicePromptZh:
      '在终端执行 kubectl cluster-info 或 kubectl api-resources，验证模拟 API Server 响应。',
    practicePromptEn:
      'Run kubectl cluster-info or kubectl api-resources to inspect the simulated API Server.',
    summaryZh:
      'API Server 是 Kubernetes 控制平面的无状态枢纽，统一处理校验、持久化入口和 Watch 事件分发。',
    summaryEn:
      'API Server is the stateless control-plane hub enforcing validation, persistence access, and Watch fan-out.',
    simulationNoteZh:
      '本模拟器在浏览器内存模拟 REST 路径、Schema 校验与 resourceVersion，不包含真实 TLS 证书握手与 RBAC 鉴权。',
    simulationNoteEn:
      'The browser simulator models REST paths, schema validation, and resourceVersion in memory without real TLS handshakes or RBAC.',
    relatedComponents: ['etcd', 'scheduler', 'controller-manager', 'kubelet'],
  },
  {
    id: 'etcd',
    name: 'etcd',
    nameZh: 'etcd（分布式键值存储）',
    layer: 'control-plane',
    color: '#0f766e',
    geometryLabel: '三层六棱柱数据库塔',
    cameraTarget: { position: [-6, 13, 14], lookAt: [-5, 9.5, -2] },
    animationType: 'api-sync',
    command: 'kubectl get all -A',
    scenarioZh:
      '凌晨机房重启了控制平面节点，集群恢复后所有 Deployment、Service 和 Secret 依然完好无损，背后的功臣就是 etcd。',
    scenarioEn:
      'After a control-plane reboot at 2 AM, every Deployment, Service, and Secret is still intact thanks to etcd.',
    questionZh:
      'Ken 在想，etcd 里存的到底是容器镜像和日志，还是只存集群的配置与状态元数据？',
    questionEn:
      'Wait—does etcd store container images and logs, or only cluster configuration and state metadata?',
    principleZh:
      'etcd 只保存集群的期望状态（Spec）和最新观测状态（Status）等小型元数据，基于 Raft 共识算法保证强一致性，绝不存放业务大文件或容器日志。',
    principleEn:
      'etcd only stores compact metadata—desired specs and observed statuses—using Raft consensus for strong consistency, never container images or application logs.',
    demoZh:
      '看左侧的青绿色三层六棱柱：它只和 API Server 通过高频双向连线通信，所有资源增删改都在这里落盘生成新版本。',
    demoEn:
      'Look at the teal stacked hexagonal tower on the left: it only talks to the API Server, persisting every create, update, and delete with monotonic revisions.',
    followupZh: '难怪集群里大家总提醒不要往 ConfigMap 或 Secret 塞几兆的大文件！',
    followupEn:
      'That explains why teams warn against stuffing multi-megabyte files into ConfigMaps or Secrets!',
    deepDiveZh:
      '正是如此，etcd 默认单个对象限制约 1.5MB，频繁大对象写入会导致 Raft 心跳延迟甚至选举抖动。生产环境必须定期做 etcd snapshot 备份，并部署奇数个（3 或 5）节点。',
    deepDiveEn:
      'Right—etcd defaults to roughly 1.5MB per object. Large frequent writes can stall Raft heartbeats. Always deploy an odd number of etcd members (3 or 5) with scheduled snapshots.',
    practicePromptZh:
      '在终端执行 kubectl get all -A 查看当前虚拟 etcd 中保存的全部核心对象。',
    practicePromptEn:
      'Run kubectl get all -A to inspect resources persisted in virtual etcd.',
    summaryZh:
      'etcd 是 Kubernetes 的唯一事实来源（Source of Truth），通过 Raft 提供强一致持久化存储。',
    summaryEn:
      'etcd is Kubernetes single source of truth, delivering strongly consistent Raft-backed persistence.',
    simulationNoteZh:
      '本模拟器使用 Zustand + IndexedDB 模拟 etcd 持久化，不运行真实 Raft 多节点共识协议。',
    simulationNoteEn:
      'This simulator emulates etcd persistence using Zustand + IndexedDB rather than a real multi-node Raft cluster.',
    relatedComponents: ['api-server'],
  },
  {
    id: 'scheduler',
    name: 'Scheduler',
    nameZh: 'kube-scheduler（调度器）',
    layer: 'control-plane',
    color: '#d97706',
    geometryLabel: '琥珀色棱锥调度罗盘',
    cameraTarget: { position: [5, 13, 14], lookAt: [5, 9.5, -2] },
    animationType: 'schedule',
    command: 'kubectl get pods -o wide',
    scenarioZh:
      '当你创建一个新 Pod，它一开始并没有决定跑在哪台机器上，而是停在 Pending 状态等待调度器“指派工位”。',
    scenarioEn:
      'When a new Pod is created, it starts Pending with no host assigned until kube-scheduler picks a Node for it.',
    questionZh: '调度器是直接 SSH 登录节点把容器启动起来吗？',
    questionEn:
      'Does the Scheduler SSH into the chosen Node and start the container itself?',
    principleZh:
      '不是！调度器只做“决策”不做“启动”。它先经过预选（Filtering，过滤掉资源不足、有未容忍污点或不满足 nodeSelector 的节点），再经过优选（Scoring）打分，最后把 spec.nodeName 写回 API Server 完成绑定。',
    principleEn:
      'No! The Scheduler only decides, never starts containers. It runs Filtering (resources, taints, nodeSelector) then Scoring, and binds the Pod by writing spec.nodeName back to the API Server.',
    demoZh:
      '观察右侧琥珀色调度罗盘：当新 Pod 诞生时，调度弧线从控制平面指向最优 Worker Node，随后节点上的 Kubelet 才接手拉镜像。',
    demoEn:
      'Watch the amber scheduling prism: when a Pod appears, a scheduling arc connects to the best Worker Node, after which that node Kubelet pulls the image.',
    followupZh: '如果所有节点的 CPU 或内存都不够，或者节点都被打上了 NoSchedule 污点呢？',
    followupEn:
      'What if no Node has enough CPU/memory or every Node has an untolerated NoSchedule taint?',
    deepDiveZh:
      'Pod 会一直卡在 Pending，并在 Events 里记录 FailedScheduling 原因。排障第一步永远是 kubectl describe pod 看 Events，而不是盲目重启集群。',
    deepDiveEn:
      'The Pod stays Pending with a FailedScheduling event. Always run kubectl describe pod first to read the exact scheduling predicate failure.',
    practicePromptZh:
      '运行 kubectl get pods -o wide，观察每个 Pod 被 Scheduler 绑定到的 NODE 列。',
    practicePromptEn:
      'Run kubectl get pods -o wide and check the NODE column assigned by the Scheduler.',
    summaryZh: 'Scheduler 负责通过过滤与打分为未调度 Pod 选择最佳 Node，并写入绑定结果。',
    summaryEn:
      'Scheduler filters and scores candidate Nodes for unscheduled Pods and writes the binding back to API Server.',
    simulationNoteZh:
      '本模拟器实现了 CPU/内存 requests 检查、unschedulable、nodeSelector、Taint/Toleration 和简化亲和性打分，并提供调度决策解释面板。',
    simulationNoteEn:
      'The simulator implements CPU/memory requests, unschedulable, nodeSelector, Taint/Toleration, and simplified scoring with an explainer panel.',
    relatedComponents: ['api-server', 'worker-node', 'pod'],
  },
  {
    id: 'controller-manager',
    name: 'Controller Manager',
    nameZh: 'kube-controller-manager（控制器管理器）',
    layer: 'control-plane',
    color: '#4f46e5',
    geometryLabel: '靛蓝双环控制闭环',
    cameraTarget: { position: [10, 13, 14], lookAt: [10, 9.5, -2] },
    animationType: 'self-heal',
    command: 'kubectl get deployments,replicasets',
    scenarioZh:
      '你不小心删掉了一个线上 Pod，但两秒后一个新的 Pod 自动顶了上来。这个“永不疲倦的巡检员”就是 Controller Manager。',
    scenarioEn:
      'You accidentally delete a production Pod, yet two seconds later a replacement spins up automatically—that tireless watchdog is Controller Manager.',
    questionZh: '它内部是不是运行了很多个不同的控制器，怎么保证它们不会打架？',
    questionEn:
      'Does it run dozens of controllers inside? How do they avoid stepping on each other?',
    principleZh:
      '它把 Deployment、ReplicaSet、Node、Endpoint、Job、PVC 等数十个控制循环打包运行。每个控制器都遵循“观察当前状态 → 对比期望状态 → 调谐差异”的 Reconcile 闭环，通过 ownerReferences 和标签明确分工。',
    principleEn:
      'It bundles control loops—Deployment, ReplicaSet, Node, Endpoint, Job, PVC—each running a watch-diff-reconcile loop cleanly scoped by ownerReferences and label selectors.',
    demoZh:
      '看控制平面最右侧旋转的靛蓝双环：它代表 Kubernetes 永不停歇的 Reconcile 调谐循环，持续把实际状态拉向期望状态。',
    demoEn:
      'Look at the spinning indigo torus-knot on the right: it symbolizes the continuous Reconcile loop driving actual state toward desired state.',
    followupZh: '所以说 Kubernetes 的“声明式 API”本质上是靠控制器循环兜底的！',
    followupEn:
      'So Kubernetes declarative API is really powered under the hood by these reconciliation loops!',
    deepDiveZh:
      '一针见血！命令式脚本执行一次就结束了，而控制器水平触发（Level-triggered）地不断核对状态，即使错过中间某条事件，下一轮对账仍能收敛到正确结果。',
    deepDiveEn:
      'Spot on. Imperative scripts run once and forget, whereas level-triggered controllers reconcile current vs desired state so missed intermediate events still converge.',
    practicePromptZh:
      '执行 kubectl get deployments,replicasets 观察控制器的副本对齐结果。',
    practicePromptEn:
      'Run kubectl get deployments,replicasets to inspect controller reconciliation results.',
    summaryZh:
      'Controller Manager 托管核心控制循环，通过持续调谐实现自愈、扩缩容、发布和绑定。',
    summaryEn:
      'Controller Manager hosts core control loops enabling self-healing, scaling, rollouts, and bindings.',
    relatedComponents: ['api-server', 'deployment', 'replicaset', 'endpoints'],
  },
  {
    id: 'worker-node',
    name: 'Worker Node',
    nameZh: 'Worker Node（工作节点）',
    layer: 'node-runtime',
    color: '#0369a1',
    geometryLabel: '科技蓝计算底座平台',
    cameraTarget: { position: [0, 7, 18], lookAt: [0, 1.5, 2] },
    animationType: 'focus',
    command: 'kubectl get nodes -o wide',
    scenarioZh:
      '不论是在云端虚拟机还是自建物理机房，真正提供 CPU、内存并运行业务容器的机器就是 Worker Node。',
    scenarioEn:
      'Whether a cloud VM or bare-metal server, the Worker Node provides CPU, memory, and runtime capacity to execute application containers.',
    questionZh: '如果一台 Worker Node 突然断电或者被标记为 cordon，上面的 Pod 会怎样？',
    questionEn:
      'What happens to running Pods if a Worker Node loses power or gets cordoned?',
    principleZh:
      'cordon 只把节点设为不可调度（SchedulingDisabled），不会驱逐已有 Pod；而 drain 或节点失联变为 NotReady 后，Node Controller 会驱逐受控制器管理的 Pod 并在健康节点上重建。',
    principleEn:
      'Cordon marks a Node unschedulable without evicting running Pods, whereas drain or a NotReady failure triggers eviction and rescheduling of controller-managed Pods onto healthy Nodes.',
    demoZh:
      '看 3D 场景中部的蓝色平台底座：每台 Node 上清晰挂载了 Kubelet、kube-proxy 和 Container Runtime 三个节点代理，并承载调度到该节点的 Pod。',
    demoEn:
      'Inspect the blue compute platforms in the middle layer: each Worker Node hosts Kubelet, kube-proxy, and Container Runtime alongside the Pods scheduled onto it.',
    followupZh: '那单个没有 Deployment 保护的孤立 Pod，在节点挂掉后会被自动迁走吗？',
    followupEn:
      'Will a standalone naked Pod without a Deployment automatically migrate if its Node fails?',
    deepDiveZh:
      '不会！孤立 Pod 死了就彻底没了。这也是生产环境严禁直接裸跑单 Pod，必须使用 Deployment / StatefulSet / DaemonSet 的根本原因。',
    deepDiveEn:
      'No! A naked Pod is gone for good when its Node dies. That is why production workloads always use Deployment, StatefulSet, or DaemonSet.',
    practicePromptZh:
      '执行 kubectl get nodes -o wide 查看当前虚拟集群所有 Node 的健康状态与容量。',
    practicePromptEn:
      'Run kubectl get nodes -o wide to inspect Node readiness and capacity.',
    summaryZh:
      'Worker Node 是承载 Pod 的物理或虚拟计算节点，包含 Kubelet、kube-proxy 和容器运行时。',
    summaryEn:
      'Worker Nodes provide compute capacity for Pods and run Kubelet, kube-proxy, and a Container Runtime.',
    relatedComponents: ['kubelet', 'kube-proxy', 'container-runtime', 'pod'],
  },
  {
    id: 'kubelet',
    name: 'Kubelet',
    nameZh: 'Kubelet（节点代理）',
    layer: 'node-runtime',
    color: '#0ea5e9',
    geometryLabel: '节点边缘天蓝立方代理',
    cameraTarget: { position: [-4, 5, 13], lookAt: [-4, 1.8, 3] },
    animationType: 'api-sync',
    command: 'kubectl describe node node-1',
    scenarioZh:
      'Scheduler 把 Pod 绑定到 node-1 之后，是谁监听到这个绑定并真正让容器跑起来的？答案就是每台节点上的 Kubelet。',
    scenarioEn:
      'Once the Scheduler binds a Pod to node-1, Kubelet is the node-local agent that notices the assignment and brings the containers up.',
    questionZh: 'Kubelet 是直接自己跑容器，还是通过接口调用底层容器运行时？',
    questionEn:
      'Does Kubelet run containers itself, or delegate via an interface to a Container Runtime?',
    principleZh:
      'Kubelet 通过标准的 CRI（Container Runtime Interface）通知 containerd 等运行时拉取镜像、创建沙箱和启动容器，并定期执行 Liveness/Readiness 探针、向 API Server 上报 Pod 和节点心跳状态。',
    principleEn:
      'Kubelet calls the Container Runtime over CRI to pull images and start containers, runs Liveness/Readiness probes, and reports Pod and Node status back to the API Server.',
    demoZh:
      '看每个 Worker Node 前左角的天蓝方块：它通过青色 API 通信线与顶部 API Server 保持心跳同步，并向下驱动本机的 Container Runtime。',
    demoEn:
      'See the sky-blue agent cube on each Worker Node: it maintains cyan API heartbeats with the API Server and drives the local Container Runtime.',
    followupZh:
      'ImagePullBackOff 和 CrashLoopBackOff 这类容器级错误也是 Kubelet 上报的吗？',
    followupEn: 'Are ImagePullBackOff and CrashLoopBackOff reported by Kubelet too?',
    deepDiveZh:
      '对！拉镜像失败会触发指数退避的 ImagePullBackOff，容器启动后反复退出会进入 CrashLoopBackOff。这些详细状态都由 Kubelet 写入 Pod.status.containerStatuses。',
    deepDiveEn:
      'Yes! Image pull failures back off into ImagePullBackOff, and repeatedly exiting containers enter CrashLoopBackOff—all reported by Kubelet into Pod.status.',
    practicePromptZh:
      '执行 kubectl describe node node-1，观察节点条件与已调度 Pod 列表。',
    practicePromptEn:
      'Run kubectl describe node node-1 to view Node conditions and allocated Pods.',
    summaryZh:
      'Kubelet 是每个 Node 上的核心守护进程，负责把 PodSpec 转化为真实运行的容器并上报状态。',
    summaryEn:
      'Kubelet is the primary node agent translating PodSpecs into running containers and reporting health.',
    relatedComponents: ['api-server', 'worker-node', 'container-runtime', 'pod'],
  },
  {
    id: 'kube-proxy',
    name: 'kube-proxy',
    nameZh: 'kube-proxy（节点网络代理）',
    layer: 'node-runtime',
    color: '#8b5cf6',
    geometryLabel: '紫色菱形网络转发节点',
    cameraTarget: { position: [4, 5, 13], lookAt: [4, 1.8, 3] },
    animationType: 'traffic-flow',
    command: 'kubectl get svc,endpoints -A',
    scenarioZh:
      'Service 拿到了一个虚拟 ClusterIP，但系统里并没有哪张网卡绑定了这个 IP，请求为什么能准确转到后端 Pod？靠的就是 kube-proxy。',
    scenarioEn:
      'A Service gets a virtual ClusterIP that is not bound to any real NIC—kube-proxy makes traffic to that ClusterIP reach healthy backend Pods.',
    questionZh:
      '也就是说，每个请求都要先经过 kube-proxy 进程转发一次吗？那性能会不会很差？',
    questionEn:
      'Does every packet pass through the kube-proxy userspace process? Wouldn’t that hurt performance?',
    principleZh:
      '现代集群默认使用 iptables 或 IPVS（甚至 Cilium eBPF 替代）模式：kube-proxy 监听 Service 和 Endpoints 变化，在内核态维护路由/负载均衡规则，真正的数据包转发完全在内核态完成。',
    principleEn:
      'Modern clusters use iptables or IPVS (or eBPF replacements): kube-proxy watches Service/Endpoints and programs kernel-level forwarding rules so packets stay in kernel space.',
    demoZh:
      '看 Worker Node 右前方的紫色菱形：它接收来自 Service 与 Endpoints 的后端列表更新，把虚拟流量分发到本机或跨节点的健康 Pod。',
    demoEn:
      'Look at the purple diamond on each Worker Node: it synchronizes Service/Endpoints updates and distributes traffic across ready backend Pods.',
    followupZh: '如果一个 Pod 的 Readiness 探针失败了，kube-proxy 会怎么处理？',
    followupEn: 'What happens when a Pod fails its Readiness probe?',
    deepDiveZh:
      'Endpoint Controller 会把它从 Endpoints 移除，kube-proxy 随即更新转发规则不再把新流量导给它，从而避免把用户请求打到尚未就绪的实例上。',
    deepDiveEn:
      'Endpoint Controller removes that Pod from Endpoints, and kube-proxy immediately updates forwarding rules so new traffic avoids the unready Pod.',
    practicePromptZh:
      '执行 kubectl get svc,endpoints -A 检查 Service 与 Endpoints 的对应关系。',
    practicePromptEn:
      'Run kubectl get svc,endpoints -A to verify Service-to-Endpoints mapping.',
    summaryZh:
      'kube-proxy 在每个节点上维护 Service 虚拟 IP 到健康 Pod IP 的内核转发规则。',
    summaryEn:
      'kube-proxy programs per-node forwarding rules mapping Service virtual IPs to ready Pod IPs.',
    simulationNoteZh:
      '本模拟器展示 kube-proxy 的拓扑位置与流量动画，不操作真实 Linux iptables/IPVS 内核规则。',
    simulationNoteEn:
      'This simulator visualizes kube-proxy placement and traffic flows without programming real Linux iptables/IPVS rules.',
    relatedComponents: ['service', 'endpoints', 'worker-node', 'pod'],
  },
  {
    id: 'container-runtime',
    name: 'Container Runtime',
    nameZh: 'Container Runtime（容器运行时）',
    layer: 'node-runtime',
    color: '#06b6d4',
    geometryLabel: '青色圆角运行时基座',
    cameraTarget: { position: [0, 4.5, 13], lookAt: [0, 1.6, 3] },
    animationType: 'create',
    command: 'kubectl get pods -A',
    scenarioZh:
      'Kubernetes 本身并不实现 Linux Namespace 和 Cgroups 隔离，真正拉镜像、起进程的是底层容器运行时（如 containerd、CRI-O）。',
    scenarioEn:
      'Kubernetes itself does not create Linux namespaces or cgroups; the Container Runtime (such as containerd or CRI-O) pulls images and spawns containers.',
    questionZh: '以前不是都说 Docker 吗？为什么 Kubernetes 后来移除 dockershim 了？',
    questionEn: 'Didn’t everyone use Docker? Why did Kubernetes remove dockershim?',
    principleZh:
      '为了解耦具体实现，Kubernetes 定义了 CRI 标准接口。containerd 和 CRI-O 原生实现 CRI，链路更短、内存开销更小；你用 Docker 构建的 OCI 镜像依然完全兼容，可以直接在 containerd 上运行。',
    principleEn:
      'Kubernetes standardized on CRI. containerd and CRI-O speak CRI natively with less overhead, while standard OCI images built with Docker still run seamlessly.',
    demoZh:
      '观察每个 Worker Node 上的青色运行时模块：Kubelet 通过 CRI 驱动它创建 Pod 沙箱并拉起内部的 Container 进程。',
    demoEn:
      'See the cyan runtime dock on each Worker Node: Kubelet drives it over CRI to create Pod sandboxes and launch container processes.',
    followupZh:
      '所以“弃用 Docker”其实只是弃用 dockershim 适配层，不是不能用 Dockerfile 了！',
    followupEn:
      'So removing Docker support only meant dropping dockershim—Dockerfiles and OCI images still work fine!',
    deepDiveZh:
      '完全正确！这是一个流传最广的误解。生产排障时在节点上常用 crictl 替代 docker ps 查看底层容器与镜像。',
    deepDiveEn:
      'Exactly—one of the most common misconceptions. On nodes you simply use crictl instead of docker ps to inspect CRI containers.',
    practicePromptZh:
      '执行 kubectl get pods -A，观察由模拟 Kubelet + 运行时拉起的 Pod 状态。',
    practicePromptEn:
      'Run kubectl get pods -A to inspect Pods started by the simulated Kubelet and runtime.',
    summaryZh:
      'Container Runtime 通过 CRI 接口负责镜像拉取与容器进程隔离执行，兼容所有 OCI 镜像。',
    summaryEn:
      'Container Runtime pulls OCI images and isolates container processes via the CRI standard.',
    simulationNoteZh:
      '浏览器无法运行真实 Linux 容器运行时，本模拟器用 Kubelet 状态机模拟镜像拉取与启动生命周期。',
    simulationNoteEn:
      'Browsers cannot run Linux container runtimes; the simulator models image pull and startup states via a Kubelet state machine.',
    relatedComponents: ['kubelet', 'worker-node', 'container', 'pod'],
  },
  {
    id: 'namespace',
    name: 'Namespace',
    nameZh: 'Namespace（命名空间）',
    layer: 'namespace',
    color: '#0891b2',
    geometryLabel: '逻辑隔离虚线围栏',
    cameraTarget: { position: [-10, 10, 18], lookAt: [0, 4, 0] },
    animationType: 'focus',
    command: 'kubectl get namespaces',
    scenarioZh:
      '研发、测试和监控团队共用一套 Kubernetes 集群，大家都要部署一个叫 web 的 Service，如何避免命名冲突并分权管理？答案是 Namespace。',
    scenarioEn:
      'Dev, QA, and observability teams share one cluster and all want a Service named web—Namespaces prevent naming collisions and organize ownership.',
    questionZh: 'Namespace 是不是像虚拟机一样，把某几台物理 Node 单独圈给一个团队？',
    questionEn:
      'Does a Namespace physically carve out a subset of Worker Nodes for a team?',
    principleZh:
      '绝对不是！Namespace 是纯逻辑的资源隔离范围，同一 Namespace 的 Pod 可以分散调度到不同物理 Node，不同 Namespace 的 Pod 也可以跑在同一台 Node 上。Node 和 PV 属于集群级资源，不在任何 Namespace 里。',
    principleEn:
      'Not at all! A Namespace is purely logical scoping. Pods from one Namespace can span multiple Nodes, and one Node can host Pods from many Namespaces. Nodes and PVs are cluster-scoped.',
    demoZh:
      '注意看 3D 视图中的透明青色逻辑光框与虚线连接：Namespace 表达的是逻辑分组归属，和物理 Node 底座是完全正交的两个维度。',
    demoEn:
      'Notice the translucent cyan logical aura and dashed links in 3D: Namespaces represent logical grouping, completely orthogonal to physical Worker Nodes.',
    followupZh: '那不同 Namespace 之间的 Pod 默认能互相网络通信吗？',
    followupEn:
      'Can Pods in different Namespaces communicate over the network by default?',
    deepDiveZh:
      '默认可以！Namespace 只提供名称隔离，并不自动阻断网络。真正需要网络隔离时必须配合 NetworkPolicy，需要权限隔离则要配合 RBAC 和 ResourceQuota。',
    deepDiveEn:
      'Yes by default! Namespaces scope names, not network traffic. Combine them with NetworkPolicy, RBAC, and ResourceQuota for true multi-tenancy.',
    practicePromptZh: '执行 kubectl get namespaces，查看集群中的逻辑命名空间列表。',
    practicePromptEn:
      'Run kubectl get namespaces to inspect logical Namespaces in the cluster.',
    summaryZh: 'Namespace 提供逻辑资源命名隔离与管理边界，与物理 Node 包含关系相互独立。',
    summaryEn:
      'Namespaces provide logical resource scoping and management boundaries, independent of physical Node placement.',
    relatedComponents: ['api-server', 'pod', 'deployment', 'service'],
  },
  {
    id: 'pod',
    name: 'Pod',
    nameZh: 'Pod（最小调度单元）',
    layer: 'workload',
    color: '#10b981',
    geometryLabel: '圆角胶囊舱（内含容器）',
    cameraTarget: { position: [2, 6, 14], lookAt: [0, 3.2, 2] },
    animationType: 'create',
    command: 'kubectl get pods -A',
    scenarioZh:
      '在 Kubernetes 里，你不能直接调度一个孤零零的容器，必须把它放进 Pod 这个“共享房间”里，连同网络 IP 和存储卷一起调度。',
    scenarioEn:
      'In Kubernetes you never schedule a bare container directly—you wrap it in a Pod that shares a single network IP and mounted volumes.',
    questionZh: '为什么不直接用容器作为最小单位，还要多套一层 Pod 概念？',
    questionEn: 'Why introduce a Pod wrapper instead of scheduling containers directly?',
    principleZh:
      '真实业务经常需要主容器 + Sidecar 辅助容器（如日志采集、代理）紧密协作。Pod 让它们共享同一个 Network Namespace（用 localhost 互通）和共享 Volume，同时作为原子单元同生共死、同节点调度。',
    principleEn:
      'Real apps often pair a main container with sidecars (log shippers, proxies). A Pod lets them share one network namespace (localhost) and volumes while scheduling together atomically.',
    demoZh:
      '看 3D 节点上方的绿色胶囊舱：胶囊颜色实时反映 Pod 阶段（绿色 Running、琥珀 Pending、红色异常），里面嵌套的小方块就是运行中的 Container。',
    demoEn:
      'Look at the capsules above the Nodes: color reflects live Pod phase (green Running, amber Pending, red error), and nested cubes inside represent Containers.',
    followupZh: '如果 Pod 挂了重启，它的 IP 会变吗？',
    followupEn: 'If a Pod is replaced after failing, does its IP address change?',
    deepDiveZh:
      '同一个 Pod 内的容器重启时 IP 保持不变；但一旦 Pod 被删除重建，新 Pod 会分配全新的 IP。因此永远不要硬编码 Pod IP，而要通过 Service 访问。',
    deepDiveEn:
      'Container restarts inside the same Pod keep its IP, but a recreated Pod gets a brand-new IP. Never hardcode Pod IPs—always connect via a Service.',
    practicePromptZh:
      '执行 kubectl get pods -A 查看集群中所有 Pod 的状态与所在命名空间。',
    practicePromptEn: 'Run kubectl get pods -A to inspect all Pods and their phases.',
    summaryZh:
      'Pod 是 Kubernetes 最小可调度与部署单元，为内部容器提供共享网络与存储环境。',
    summaryEn:
      'Pod is the smallest deployable Kubernetes unit providing shared networking and storage for containers.',
    relatedComponents: ['container', 'worker-node', 'replicaset', 'service'],
  },
  {
    id: 'container',
    name: 'Container',
    nameZh: 'Container（容器实例）',
    layer: 'workload',
    color: '#34d399',
    geometryLabel: 'Pod 内部发光子立方体',
    cameraTarget: { position: [2, 5.5, 11], lookAt: [0, 3.2, 2] },
    animationType: 'focus',
    command: 'kubectl describe pod diagnostics -n learning-lab',
    scenarioZh:
      'Pod 内部真正运行 Nginx、MySQL 或业务代码的进程，是每个按照容器镜像启动的 Container。',
    scenarioEn:
      'Inside each Pod, the actual Nginx, MySQL, or application processes execute as Containers launched from OCI images.',
    questionZh: 'Container 上的 requests 和 limits 到底有什么区别？配错了会怎样？',
    questionEn:
      'What is the real difference between container requests and limits, and what happens if they are misconfigured?',
    principleZh:
      'requests 是调度期承诺的“最低保底资源”，决定 Scheduler 能不能把 Pod 放到某台节点；limits 是运行期天花板，CPU 超限会被节流（Throttling），内存超限则会直接触发 OOMKilled。',
    principleEn:
      'Requests guarantee minimum capacity during scheduling; limits cap runtime usage—exceeding CPU limits causes throttling, while exceeding memory limits triggers OOMKilled.',
    demoZh:
      '放大观察 Pod 胶囊内部嵌着的亮绿小立方体，它们代表 Pod.spec.containers 中定义的各个业务容器。',
    demoEn:
      'Zoom into the bright green mini-cubes nested inside each Pod capsule—they represent each container defined in Pod.spec.containers.',
    followupZh: '那一个 Pod 里应该把 Web 和数据库两个容器塞在一起吗？',
    followupEn: 'Should we pack both a web server and a database container into one Pod?',
    deepDiveZh:
      '千万别这么做！Web 和数据库扩缩容节奏完全不同，合在一个 Pod 会导致耦合。多容器 Pod 只适用于紧耦合的 Sidecar/InitContainer 协作场景。',
    deepDiveEn:
      'Never! Web and database tiers scale independently. Multi-container Pods are meant strictly for tightly coupled sidecars or init containers.',
    practicePromptZh:
      '运行 kubectl describe pod diagnostics -n learning-lab 查看容器镜像、requests 和挂载点。',
    practicePromptEn:
      'Run kubectl describe pod diagnostics -n learning-lab to inspect container specs and mounts.',
    summaryZh:
      'Container 是 Pod 内真正执行应用镜像的隔离进程，通过 requests/limits 和探针保障稳定性。',
    summaryEn:
      'Containers run the actual application images inside a Pod, guarded by requests, limits, and probes.',
    relatedComponents: ['pod', 'container-runtime', 'configmap', 'secret'],
  },
  {
    id: 'deployment',
    name: 'Deployment',
    nameZh: 'Deployment（无状态应用发布）',
    layer: 'workload',
    color: '#2563eb',
    geometryLabel: '蓝色多层编排魔方',
    cameraTarget: { position: [-8, 8, 16], lookAt: [-6, 5.5, 0] },
    animationType: 'rolling-update',
    command: 'kubectl get deployments -A',
    scenarioZh:
      '上线新版本既要保证服务不中断，又希望出了 Bug 能 3 秒一键回滚到上一版，这就是 Deployment 最拿手的场景。',
    scenarioEn:
      'Shipping a new release with zero downtime and instant rollback when a bug appears is Deployment core superpower.',
    questionZh: 'Deployment 是直接创建和管理 Pod 的吗？',
    questionEn: 'Does a Deployment create and manage Pods directly?',
    principleZh:
      '不是直接管 Pod，而是通过管理新旧两代 ReplicaSet 间接管 Pod！滚动更新时，Deployment 创建新版本 ReplicaSet，按 maxSurge 和 maxUnavailable 逐步拉起新副本、缩减旧副本，同时保留旧 ReplicaSet 以便秒级回滚。',
    principleEn:
      'No—it manages versioned ReplicaSets! During a rolling update, Deployment creates a new ReplicaSet, scales it up while scaling the old one down per maxSurge/maxUnavailable, and retains old ReplicaSets for fast rollback.',
    demoZh:
      '看左侧蓝色编排方块通过实线所有权连线指向 ReplicaSet，再由 ReplicaSet 指向各个 Pod，构成经典的 Deployment → ReplicaSet → Pod 三级链条。',
    demoEn:
      'Follow the solid ownership arrows from the blue Deployment cube to ReplicaSet and then to Pods—the classic three-tier ownership chain.',
    followupZh:
      '如果新版本镜像写错了拉不下来，Deployment 会把旧版本的健康 Pod 全删光吗？',
    followupEn:
      'If the new image tag is broken, will Deployment delete all healthy old Pods?',
    deepDiveZh:
      '不会！因为新 Pod 始终无法 Ready，受 maxUnavailable 保护，滚动更新会自动卡住，旧版本健康 Pod 依然对外提供服务，你可以立刻执行 kubectl rollout undo 回滚。',
    deepDiveEn:
      'No! Because new Pods never become Ready, maxUnavailable stops the rollout so old healthy Pods keep serving while you run kubectl rollout undo.',
    practicePromptZh:
      '执行 kubectl get deployments -A 或尝试扩容 kubectl scale deployment learning-web -n learning-lab --replicas=4。',
    practicePromptEn:
      'Run kubectl get deployments -A or scale learning-web to observe live 3D reconciliation.',
    summaryZh:
      'Deployment 通过管理多版本 ReplicaSet，实现无状态应用的声明式发布、扩缩容与回滚。',
    summaryEn:
      'Deployment orchestrates versioned ReplicaSets for declarative scaling, rolling updates, and rollbacks.',
    relatedComponents: ['replicaset', 'pod', 'hpa', 'service'],
  },
  {
    id: 'replicaset',
    name: 'ReplicaSet',
    nameZh: 'ReplicaSet（副本控制器）',
    layer: 'workload',
    color: '#16a34a',
    geometryLabel: '翠绿网格编队框架',
    cameraTarget: { position: [-4, 7.5, 15], lookAt: [-2.5, 5.2, 0] },
    animationType: 'scale',
    command: 'kubectl get rs -A',
    scenarioZh:
      '期望运行 3 个 Pod，但某台机器故障掉线导致只剩 2 个，是谁第一时间补建第 3 个 Pod 的？就是 ReplicaSet。',
    scenarioEn:
      'When 3 replicas are desired and a node failure drops you to 2, ReplicaSet immediately spawns the missing 3rd Pod.',
    questionZh: '既然日常都用 Deployment，我们还有必要理解 ReplicaSet 吗？',
    questionEn:
      'If we always create Deployments, why do we still need to understand ReplicaSet?',
    principleZh:
      '非常有必要！排查滚动更新卡住、查看历史 Revision（deployment.kubernetes.io/revision）以及理解 Pod 名字后缀（如 web-7d4b8c-xyz）的由来，全都要落到 ReplicaSet 上。',
    principleEn:
      'Absolutely! Debugging stalled rollouts, reading revision history, and understanding Pod naming hashes all trace back to ReplicaSets.',
    demoZh:
      '在 3D 架构里，翠绿的 ReplicaSet 节点位于 Deployment 与 Pod 之间，版本升级时你可以看到新旧两个 ReplicaSet 交替接管副本数。',
    demoEn:
      'In 3D, the emerald ReplicaSet sits between Deployment and Pods—during a rollout you can watch old and new ReplicaSets hand off replicas.',
    followupZh: 'ReplicaSet 是怎么知道哪些 Pod 归自己管的？',
    followupEn: 'How does a ReplicaSet know which Pods belong to it?',
    deepDiveZh:
      '靠 spec.selector 标签选择器加上 ownerReferences！如果手动修改了某个 Pod 的标签让它不再匹配 selector，ReplicaSet 会立刻新起一个 Pod 补齐数量，而被改标签的 Pod 则变为“孤儿”方便你保留现场排障。',
    deepDiveEn:
      'Through spec.selector and ownerReferences! Changing a Pod label so it stops matching causes ReplicaSet to spawn a replacement while leaving the original Pod isolated for debugging.',
    practicePromptZh:
      '运行 kubectl get rs -A 查看每个 ReplicaSet 的 DESIRED、CURRENT 和 READY 副本数。',
    practicePromptEn:
      'Run kubectl get rs -A to compare DESIRED, CURRENT, and READY counts.',
    summaryZh:
      'ReplicaSet 负责按标签选择器维持精确数量的 Pod 副本，是 Deployment 滚动更新的底层载体。',
    summaryEn:
      'ReplicaSet maintains exact Pod replica counts via label selectors and underpins Deployment rollouts.',
    relatedComponents: ['deployment', 'pod', 'controller-manager'],
  },
  {
    id: 'statefulset',
    name: 'StatefulSet',
    nameZh: 'StatefulSet（有状态应用）',
    layer: 'workload',
    color: '#db2777',
    geometryLabel: '洋红有序编号柱阵',
    cameraTarget: { position: [-8, 7, 14], lookAt: [-7, 4.5, 4] },
    animationType: 'create',
    command: 'kubectl get statefulsets -A',
    scenarioZh:
      '部署 MySQL 主从、Redis 集群或 Kafka 时，每个实例需要固定名称、稳定网络标识和独立数据盘，不能像无状态 Web 一样随意换名字。',
    scenarioEn:
      'Databases like MySQL, Redis, or Kafka need stable identities, predictable hostnames, and dedicated disks rather than interchangeable Pods.',
    questionZh: 'StatefulSet 管理的 Pod 为什么叫 mysql-0、mysql-1，而不是随机哈希后缀？',
    questionEn:
      'Why are StatefulSet Pods named mysql-0 and mysql-1 instead of random hashes?',
    principleZh:
      '固定有序序号赋予每个实例稳定的网络身份（配合 Headless Service 形成固定 DNS）和一对一绑定的持久化存储，删掉 mysql-0 后重建出来依然叫 mysql-0 并重新挂回原来的数据。',
    principleEn:
      'Ordinal indices give each instance a stable identity (and DNS with a Headless Service) plus sticky persistent storage—deleting mysql-0 recreates mysql-0 with the same identity.',
    demoZh:
      '看洋红色的有序柱体：StatefulSet 直接拥有其带序号的 Pod（中间不经过 ReplicaSet），确保身份与存储绑定稳定。',
    demoEn:
      'Look at the magenta monoliths: StatefulSet directly owns its ordinal Pods with no intermediate ReplicaSet.',
    followupZh: '在真实集群和我们当前这个浏览器模拟器里，StatefulSet 行为有没有区别？',
    followupEn:
      'Is there any difference between real Kubernetes StatefulSet and this browser simulator?',
    deepDiveZh:
      '非常好的问题！真实 Kubernetes 默认按 OrderedReady 逐个等待前一个 Pod Ready 再启动下一个，并支持 volumeClaimTemplates 自动为每个副本生成独立 PVC；本模拟器实现的是轻量版，会保留固定序号命名和同名自愈，但一次调谐会齐步补建缺失序号，也不模拟 Headless DNS 解析。',
    deepDiveEn:
      'Great question! Real Kubernetes defaults to OrderedReady startup and volumeClaimTemplates per replica. Our browser simulator models stable ordinal naming and self-healing in a lightweight way without ordered waits or Headless DNS.',
    practicePromptZh:
      '执行 kubectl get statefulsets -A 并观察 mysql-0 / mysql-1 Pod 的命名规律。',
    practicePromptEn:
      'Run kubectl get statefulsets -A and verify the ordinal mysql-0 / mysql-1 Pods.',
    summaryZh: 'StatefulSet 为有状态应用提供稳定序号身份与持久存储关联，直接管理 Pod。',
    summaryEn:
      'StatefulSet provides stable ordinal identities and sticky storage for stateful applications.',
    simulationNoteZh:
      '轻量版模拟：支持固定序号命名、扩缩容和同名自愈，不模拟 OrderedReady 有序启动、volumeClaimTemplates 与 Headless DNS。',
    simulationNoteEn:
      'Lightweight simulation: supports stable ordinal naming, scaling, and self-healing; omits OrderedReady, volumeClaimTemplates, and Headless DNS.',
    relatedComponents: ['pod', 'service', 'pvc'],
  },
  {
    id: 'daemonset',
    name: 'DaemonSet',
    nameZh: 'DaemonSet（每节点常驻代理）',
    layer: 'workload',
    color: '#ea580c',
    geometryLabel: '橙色全节点覆盖环',
    cameraTarget: { position: [-3, 7, 15], lookAt: [-2, 4.5, 4] },
    animationType: 'create',
    command: 'kubectl get daemonsets -A',
    scenarioZh:
      '运维团队希望集群里的每一台服务器——包括以后新扩容进来的机器——都自动跑一个 Fluent Bit 日志采集 Agent 或监控 Exporter。',
    scenarioEn:
      'Ops wants every server in the cluster—including future newly added Nodes—to automatically run a Fluent Bit log collector or node exporter.',
    questionZh: '为什么不用 Deployment 把 replicas 写成节点数呢？',
    questionEn:
      'Why not just use a Deployment with replicas equal to the number of Nodes?',
    principleZh:
      '因为集群节点数量会动态增减，而且普通 Deployment 可能把多个副本调度到同一台机器。DaemonSet 不设副本数，它的目标是“每个符合条件的 Node 恰好运行 1 个 Pod”。',
    principleEn:
      'Node counts change dynamically and a Deployment might place two Pods on the same Node. DaemonSet ignores replica counts and guarantees exactly one Pod per eligible Node.',
    demoZh:
      '观察橙色环形 DaemonSet：它通过所有权实线向每一台健康的 Worker Node 各派发一个 node-agent Pod。',
    demoEn:
      'Watch the orange DaemonSet ring: solid ownership links dispatch exactly one node-agent Pod onto every eligible Worker Node.',
    followupZh:
      '如果某台节点打了污点或者不满足 nodeSelector，DaemonSet 还会强行往上放吗？',
    followupEn: 'What if a Node has a Taint or lacks a required nodeSelector label?',
    deepDiveZh:
      '不会强行放置。DaemonSet 同样尊重 nodeSelector 和 Taint/Toleration；而且注意 HPA 无法对 DaemonSet 进行扩缩容，因为它的副本数完全由匹配节点数决定。',
    deepDiveEn:
      'It respects nodeSelector and Taint/Toleration—and note that HPA rejects DaemonSet targets because replica count is strictly governed by eligible Nodes.',
    practicePromptZh:
      '执行 kubectl get daemonsets -A，对比 DESIRED 与当前集群 Node 数量。',
    practicePromptEn:
      'Run kubectl get daemonsets -A and compare DESIRED against cluster Node count.',
    summaryZh:
      'DaemonSet 确保每个符合调度条件的 Node 恰好运行一个常驻 Pod，适合日志、监控与网络插件。',
    summaryEn:
      'DaemonSet ensures every eligible Node runs exactly one Pod—ideal for logging, monitoring, and CNI agents.',
    relatedComponents: ['worker-node', 'pod', 'controller-manager'],
  },
  {
    id: 'service',
    name: 'Service',
    nameZh: 'Service（稳定服务发现入口）',
    layer: 'network',
    color: '#7c3aed',
    geometryLabel: '紫色双锥负载均衡器',
    cameraTarget: { position: [9, 7.5, 16], lookAt: [7, 5, 1] },
    animationType: 'traffic-flow',
    command: 'kubectl get svc -A',
    scenarioZh:
      '后端 Pod 随时会被扩容、缩容、重启换 IP，前端应用不可能每次都改配置文件里的 IP 地址，因此需要 Service 提供不变的入口。',
    scenarioEn:
      'Backend Pods come and go with ephemeral IPs—frontend services cannot rewrite configs every restart, so Service provides a stable virtual endpoint.',
    questionZh: 'Service 是通过 Deployment 名字来绑定后端的吗？',
    questionEn: 'Does a Service bind to backends by Deployment name?',
    principleZh:
      '不是！Service 完全解耦于 Deployment，它只看 spec.selector 标签选择器！只要同一命名空间里某个 Ready 的 Pod 拥有匹配的 labels，它就会被纳入该 Service 的负载均衡池。',
    principleEn:
      'No! Service is completely decoupled from Deployments—it matches Pods purely via spec.selector labels in the same Namespace.',
    demoZh:
      '看右侧紫色双锥 Service：虚线表示逻辑选择关系，金黄色流动粒子代表模拟流量经由 Service 和 Endpoints 分发到健康 Pod。',
    demoEn:
      'See the purple Service octahedron: dashed lines show logical selection while golden particles visualize simulated traffic flowing through Endpoints to healthy Pods.',
    followupZh: '那 ClusterIP、NodePort 和 LoadBalancer 三种类型怎么选？',
    followupEn: 'How do I choose between ClusterIP, NodePort, and LoadBalancer?',
    deepDiveZh:
      '集群内部微服务互调默认用 ClusterIP；测试或自建机房对外暴露可用 NodePort；公有云对外提供生产四层入口常用 LoadBalancer，而 HTTP/HTTPS 域名路由则通常在 Service 前面加 Ingress。',
    deepDiveEn:
      'Use ClusterIP for internal traffic, NodePort for node-port exposure, LoadBalancer for cloud L4 ingress, and add Ingress in front for HTTP host/path routing.',
    practicePromptZh:
      '执行 kubectl get svc -A 查看现有 Service 类型、ClusterIP 与端口映射。',
    practicePromptEn:
      'Run kubectl get svc -A to inspect Service types, ClusterIPs, and ports.',
    summaryZh:
      'Service 通过标签选择器为动态变化的 Pod 集合提供稳定虚拟 IP、DNS 名称与负载均衡。',
    summaryEn:
      'Service provides stable virtual IPs, DNS, and load balancing over dynamically changing Pod sets via label selectors.',
    relatedComponents: ['endpoints', 'pod', 'ingress', 'kube-proxy'],
  },
  {
    id: 'endpoints',
    name: 'Endpoints',
    nameZh: 'Endpoints（后端地址清单）',
    layer: 'network',
    color: '#a855f7',
    geometryLabel: '薰衣草紫中继球组',
    cameraTarget: { position: [11, 7, 14], lookAt: [9.5, 4.8, 1] },
    animationType: 'traffic-flow',
    command: 'kubectl get endpoints -A',
    scenarioZh:
      '线上排查“Service 存在却访问不通”时，老手的第一反应不是看 Service 自己，而是立刻查它的 Endpoints 列表是不是空的。',
    scenarioEn:
      'When debugging an unreachable Service, seasoned engineers check its Endpoints list first to see if it is empty.',
    questionZh: 'Endpoints 是我手动创建的吗，还是 Kubernetes 自动维护的？',
    questionEn:
      'Do I create Endpoints manually, or does Kubernetes maintain them automatically?',
    principleZh:
      '只要 Service 定义了 selector，Endpoint Controller 就会自动创建一个同名 Endpoints 对象，实时写入所有匹配标签且处于 Ready 状态的 Pod IP 与端口。',
    principleEn:
      'Whenever a Service defines a selector, the Endpoint Controller maintains a same-named Endpoints object listing every matching Ready Pod IP and port.',
    demoZh:
      '看 Service 旁边的薰衣草紫中继球：当某个 Pod 变成 NotReady 或标签不匹配时，Endpoints 连线会立即断开，流量不再发往故障实例。',
    demoEn:
      'Watch the lavender relay spheres beside Service: if a Pod becomes unready or loses its label, its Endpoint link drops immediately so traffic avoids it.',
    followupZh: '听说新版本 Kubernetes 都在推 EndpointSlice，和 Endpoints 是什么关系？',
    followupEn:
      'I heard newer Kubernetes clusters use EndpointSlice—how does that relate to Endpoints?',
    deepDiveZh:
      '超大规模集群中一个 Service 背后可能有上万个 Pod，把所有地址塞进单个 Endpoints 对象会导致网络广播风暴；EndpointSlice 把它们分片（默认每片 100 个）。本模拟器用 Endpoints 直观演示核心原理。',
    deepDiveEn:
      'At huge scale, thousands of Pods in one Endpoints object cause heavy watch fan-out; EndpointSlice shards them (~100 per slice). This simulator uses Endpoints to teach the core concept clearly.',
    practicePromptZh: '执行 kubectl get endpoints -A，确认 learning-web 的后端地址非空。',
    practicePromptEn:
      'Run kubectl get endpoints -A to verify learning-web has populated backend addresses.',
    summaryZh:
      'Endpoints 记录 Service 当前所有就绪后端 Pod 的实际 IP 与端口，是排查服务不通的关键切入点。',
    summaryEn:
      'Endpoints track currently ready backend Pod IPs and ports for a Service—the #1 place to debug unreachable services.',
    relatedComponents: ['service', 'pod', 'kube-proxy'],
  },
  {
    id: 'ingress',
    name: 'Ingress',
    nameZh: 'Ingress（七层 HTTP 路由入口）',
    layer: 'network',
    color: '#6366f1',
    geometryLabel: '靛紫七层网关拱门',
    cameraTarget: { position: [9, 9.5, 16], lookAt: [7.5, 7.2, 1] },
    animationType: 'traffic-flow',
    command: 'kubectl get ingress -A',
    scenarioZh:
      '公司有 20 个 Web 服务，如果每个都买一个公网 LoadBalancer IP 成本太高。用 Ingress 就能共用一个入口，按域名和 URL 路径分发到不同 Service。',
    scenarioEn:
      'With 20 web apps, buying 20 cloud LoadBalancers is wasteful—Ingress shares one entry point and routes by HTTP host and path to different Services.',
    questionZh: '只要我提交了一份 Ingress YAML，外部流量就能自动通了吗？',
    questionEn:
      'Once I apply an Ingress YAML, does external HTTP traffic automatically start working?',
    principleZh:
      '关键点来了：Ingress 只是“路由规则声明”，集群里必须运行对应的 Ingress Controller（如 NGINX Ingress、Traefik）去读取这些规则并真正配置反向代理，否则规则不会生效。',
    principleEn:
      'Crucial distinction: Ingress is only a routing rule declaration. You must also run an Ingress Controller (like NGINX or Traefik) to enforce those rules.',
    demoZh:
      '看右上方的靛紫拱门：金色虚线流向后端 Service。如果 Ingress 引用的 Service 名字拼错了，拱门会高亮红色告警。',
    demoEn:
      'Look at the indigo gateway arch: golden links point to backend Services, and the arch flashes red if a referenced backend Service is missing.',
    followupZh: '那我们这个模拟器里的 Ingress 能真正转发浏览器 HTTP 请求吗？',
    followupEn:
      'Does Ingress in this browser simulator actually proxy real HTTP traffic?',
    deepDiveZh:
      '不能。这里我们严格保持诚实：模拟器的 Ingress Controller 只做静态校验（检查 rules 和 defaultBackend 引用的 Service 是否存在并在 Events 报错）和拓扑可视化，不做真实七层代理或 TLS 终止。',
    deepDiveEn:
      'No—being transparent, our simulated Ingress Controller validates referenced backend Services and visualizes routes in 2D/3D, without real HTTP proxying or TLS termination.',
    practicePromptZh:
      '执行 kubectl describe ingress learning-web-ingress -n learning-lab 查看 host、path 与后端校验状态。',
    practicePromptEn:
      'Run kubectl describe ingress learning-web-ingress -n learning-lab to inspect rules and backend validation.',
    summaryZh:
      'Ingress 声明七层 HTTP/HTTPS 域名与路径路由规则，配合 Ingress Controller 将流量导向后端 Service。',
    summaryEn:
      'Ingress declares L7 HTTP/HTTPS host and path routing rules targeting cluster Services.',
    simulationNoteZh:
      '本模拟器仅执行 Ingress 静态规则校验（检测 backend Service 是否存在）与架构可视化，不执行真实 HTTP 代理转发或 TLS 终止。',
    simulationNoteEn:
      'Simulator performs static backend Service validation and topology visualization only; no real HTTP proxying or TLS termination.',
    relatedComponents: ['service', 'endpoints', 'pod'],
  },
  {
    id: 'configmap',
    name: 'ConfigMap',
    nameZh: 'ConfigMap（非敏感配置）',
    layer: 'config-storage',
    color: '#f59e0b',
    geometryLabel: '琥珀色配置文档板',
    cameraTarget: { position: [-6, 4, 15], lookAt: [-5, 0.5, 6] },
    animationType: 'focus',
    command: 'kubectl get configmaps -A',
    scenarioZh:
      '同一份容器镜像要依次部署到开发、预发和生产环境，不能每换一个环境就重新打包镜像，所以把非敏感配置抽离到 ConfigMap。',
    scenarioEn:
      'The same container image moves across dev, staging, and prod without rebuilding by externalizing non-sensitive settings into a ConfigMap.',
    questionZh: '更新 ConfigMap 之后，已经运行中的 Pod 会立刻自动生效吗？',
    questionEn:
      'When I update a ConfigMap, do running Pods immediately see the new values?',
    principleZh:
      '取决于挂载方式！通过环境变量（env/envFrom）注入的配置在容器启动时固定，必须重建 Pod 才会更新；而以普通 Volume 挂载（非 subPath）的配置文件，Kubelet 会周期同步更新，但应用本身仍需支持热重载。',
    principleEn:
      'It depends! Values injected via env/envFrom stay frozen until Pod restart. Volume mounts (without subPath) sync periodically via Kubelet, though the app must still reload the file.',
    demoZh:
      '看底部配置存储层的琥珀色文档板：虚线标明哪些 Pod 挂载引用了这份配置，而且二者必须处于同一 Namespace。',
    demoEn:
      'Look at the amber slab in the config/storage tier: dashed links indicate which Pods mount it within the same Namespace.',
    followupZh: '数据库密码能顺手放进 ConfigMap 吗？',
    followupEn: 'Can I toss database passwords into a ConfigMap for convenience?',
    deepDiveZh:
      '绝对不行！ConfigMap 明文存放在 etcd 且权限往往较宽，敏感凭据必须放进 Secret（并配合静态加密与最小 RBAC 或外部密钥管理系统）。',
    deepDiveEn:
      'Never! ConfigMaps are for non-sensitive settings. Passwords, tokens, and keys belong in Secrets (with encryption at rest and strict RBAC or external secret managers).',
    practicePromptZh: '执行 kubectl get configmaps -A 查看当前命名空间中的配置项。',
    practicePromptEn: 'Run kubectl get configmaps -A to inspect existing ConfigMaps.',
    summaryZh: 'ConfigMap 以键值对解耦容器镜像与非敏感配置，支持环境变量和卷挂载注入。',
    summaryEn:
      'ConfigMap decouples non-sensitive configuration from container images via env vars or volume mounts.',
    relatedComponents: ['pod', 'secret', 'namespace'],
  },
  {
    id: 'secret',
    name: 'Secret',
    nameZh: 'Secret（敏感数据载体）',
    layer: 'config-storage',
    color: '#e11d48',
    geometryLabel: '玫红加密保险棱柱',
    cameraTarget: { position: [-2, 4, 15], lookAt: [-1, 0.5, 6] },
    animationType: 'focus',
    command: 'kubectl get secrets -A',
    scenarioZh:
      'API Token、TLS 证书和镜像仓库拉取凭据都需要安全注入容器，而不是硬编码进代码或镜像里。',
    scenarioEn:
      'API tokens, TLS certificates, and registry credentials must be injected securely instead of baked into source code or images.',
    questionZh: 'Secret YAML 里的 data 看起来像乱码，是不是已经自动加密了？',
    questionEn:
      'The data field in Secret YAML looks scrambled—is it automatically encrypted?',
    principleZh:
      '这是经典误区！YAML 里的 data 只是 Base64 编码，任何人执行 base64 -d 都能一秒还原。Secret 的真正价值在于 K8s 可以对它单独配置 RBAC 权限、以内存 tmpfs 挂载避免落盘，并由管理员开启 etcd EncryptionConfiguration 静态加密。',
    principleEn:
      'Classic misconception! Secret YAML data is only Base64-encoded—trivially decoded. Its real security comes from dedicated RBAC, tmpfs in-memory mounts, and etcd Encryption at Rest.',
    demoZh:
      '观察底部玫红色的加密棱柱：它通过虚线挂载关联到需要使用凭据的 Pod，与 ConfigMap 明确区分安全等级。',
    demoEn:
      'See the rose-red vault prism below: dashed reference links connect it to Pods consuming credentials, visually distinct from ConfigMaps.',
    followupZh: '那我们写 YAML 时可以把 Secret 提交到 Git 仓库吗？',
    followupEn: 'Should we commit Secret YAML files directly into Git?',
    deepDiveZh:
      '千万别直接提交明文或 Base64 的 Secret 到 Git！生产通常结合 Sealed Secrets、SOPS 或 External Secrets Operator 从 Vault/云 KMS 动态同步。',
    deepDiveEn:
      'Never commit raw or Base64 Secrets to Git! Production teams use Sealed Secrets, SOPS, or External Secrets Operator backed by Vault/KMS.',
    practicePromptZh:
      '运行 kubectl get secrets -A 查看当前集群中的 Secret 类型与条目数。',
    practicePromptEn: 'Run kubectl get secrets -A to view Secret types and data counts.',
    summaryZh:
      'Secret 承载敏感凭据，Base64 仅是编码而非加密，生产需配合 RBAC 与静态加密。',
    summaryEn:
      'Secret holds sensitive data; Base64 is encoding not encryption, so pair it with RBAC and encryption at rest.',
    relatedComponents: ['pod', 'configmap', 'namespace'],
  },
  {
    id: 'pv',
    name: 'PV',
    nameZh: 'PersistentVolume（集群持久化存储卷）',
    layer: 'config-storage',
    color: '#059669',
    geometryLabel: '深绿大容量存储圆筒',
    cameraTarget: { position: [5, 3.5, 15], lookAt: [5, -0.2, 6] },
    animationType: 'pvc-bind',
    command: 'kubectl get pv',
    scenarioZh:
      '容器本身的文件系统会随 Pod 销毁而清空。为了保存数据库和上传文件，运维或存储系统在集群里提供独立生命周期的 PersistentVolume。',
    scenarioEn:
      'Container filesystems vanish when Pods die, so cluster admins or storage provisioners provide PersistentVolumes with independent lifecycles.',
    questionZh: '业务开发者每次部署应用都要自己写 PV 吗？',
    questionEn:
      'Do app developers need to author a PV every time they deploy an application?',
    principleZh:
      '不需要！PV 是集群级资源，属于“供给侧”；开发者只需要写 PVC（需求侧）申请空间。PV 和 PVC 一旦满足 StorageClass、accessModes 和容量条件就会一对一绑定（Bound）。',
    principleEn:
      'No! PV is cluster-scoped supply; developers only author namespace-scoped PVCs (demand). Once StorageClass, accessModes, and capacity match, they bind 1-to-1.',
    demoZh:
      '看底部右侧深绿色的圆柱存储鼓：当 PVC 匹配成功时，会从 PVC 向 PV 建立稳定的绑定连接，即使 Pod 重建，数据依然留在 PV 里。',
    demoEn:
      'Look at the green storage drum at the bottom right: once matched, a solid binding links PVC to PV so data outlives any Pod restart.',
    followupZh: 'PVC 被删掉之后，PV 里的数据会立刻被清空吗？',
    followupEn: 'If a PVC is deleted, is data inside the PV wiped immediately?',
    deepDiveZh:
      '取决于 ReclaimPolicy（回收策略）：Retain 会保留数据等人工清理，Delete 则会联动删除底层云盘。生产核心数据库务必使用 Retain 防止手滑删库。',
    deepDiveEn:
      'That depends on reclaimPolicy: Retain preserves data for manual recovery, while Delete removes the backing volume. Critical databases should use Retain.',
    practicePromptZh:
      '执行 kubectl get pv 观察 PV 的容量、访问模式、StorageClass 和绑定状态。',
    practicePromptEn:
      'Run kubectl get pv to inspect PV capacity, access modes, StorageClass, and claim status.',
    summaryZh: 'PV 是集群级持久化存储资源，生命周期独立于 Pod，与 PVC 一对一绑定。',
    summaryEn:
      'PV is cluster-scoped persistent storage whose lifecycle is independent of Pods and binds 1-to-1 with PVCs.',
    relatedComponents: ['pvc', 'pod'],
  },
  {
    id: 'pvc',
    name: 'PVC',
    nameZh: 'PersistentVolumeClaim（持久化存储申请）',
    layer: 'config-storage',
    color: '#14b8a6',
    geometryLabel: '蓝绿存储声明棱柱',
    cameraTarget: { position: [2, 4, 15], lookAt: [2, 0.5, 6] },
    animationType: 'pvc-bind',
    command: 'kubectl get pvc -A',
    scenarioZh:
      '开发者只需要声明“我要一块 2Gi、支持 ReadWriteOnce 的本地存储”，而不用关心底层是 AWS EBS、Ceph 还是 NFS——这份申请单就是 PVC。',
    scenarioEn:
      'Developers declare “I need 2Gi of ReadWriteOnce storage” without caring whether it is EBS, Ceph, or NFS—that claim is a PVC.',
    questionZh: '为什么我的 PVC 创建后一直停在 Pending，连带着挂载它的 Pod 也启动不了？',
    questionEn: 'Why is my PVC stuck Pending, blocking the Pod that mounts it?',
    principleZh:
      'PVC Controller 会按 storageClassName、accessModes 和容量请求去寻找可用 PV。只要三者任一项不满足（比如申请 10Gi 但空闲 PV 只有 5Gi，或者 StorageClass 名字拼错），PVC 就会一直 Pending。',
    principleEn:
      'The PVC Controller matches storageClassName, accessModes, and requested capacity against available PVs. Any mismatch leaves the PVC Pending.',
    demoZh:
      '观察蓝绿色的 PVC 棱柱：上面连向挂载它的 Pod，下面连向已绑定的 PV；若未绑定，会呈现琥珀色等待告警。',
    demoEn:
      'See the teal PVC prism: dashed reference up to its Pod, solid bind down to its PV—or amber pulse if still Pending.',
    followupZh: '两个不同 Namespace 的 Pod 能共享同一个 PVC 吗？',
    followupEn: 'Can Pods in two different Namespaces share the same PVC?',
    deepDiveZh:
      '不能！PVC 是命名空间级资源，只能被同一 Namespace 内的 Pod 挂载；而且如果访问模式是 ReadWriteOnce（RWO），跨节点的多个 Pod 也不能同时读写同一块卷。',
    deepDiveEn:
      'No! PVCs are namespaced and only mountable by Pods in the same Namespace, and ReadWriteOnce volumes cannot be mounted read-write across multiple Nodes simultaneously.',
    practicePromptZh:
      '执行 kubectl get pvc -A，确认 learning-data 已与 learning-data-pv 成功 Bound。',
    practicePromptEn:
      'Run kubectl get pvc -A and check that learning-data is Bound to learning-data-pv.',
    summaryZh:
      'PVC 将应用的存储需求与底层存储实现解耦，通过控制器与匹配的 PV 一对一绑定。',
    summaryEn:
      'PVC decouples application storage requests from backing infrastructure and binds 1-to-1 to a matching PV.',
    relatedComponents: ['pv', 'pod', 'namespace'],
  },
  {
    id: 'job',
    name: 'Job',
    nameZh: 'Job（一次性批处理任务）',
    layer: 'workload',
    color: '#8b5cf6',
    geometryLabel: '紫罗兰任务立方块',
    cameraTarget: { position: [2, 7.5, 15], lookAt: [2, 5.2, 4] },
    animationType: 'create',
    command: 'kubectl get jobs -A',
    scenarioZh:
      '数据迁移、报表导出或一次性初始化校验脚本，运行成功后就应该正常退出，不需要像 Web 服务那样 24 小时常驻。',
    scenarioEn:
      'Data migrations, report exports, and one-off checks should run to completion and exit cleanly rather than staying alive forever.',
    questionZh: '如果把批处理脚本放进 Deployment 里跑会怎样？',
    questionEn: 'What happens if I put a batch script inside a Deployment?',
    principleZh:
      'Deployment 期望容器永远运行，脚本一退出就会被无限重启！而 Job 专门面向“有限次成功完成”的任务：它按 completions（目标成功次数）、parallelism（并行度）和 backoffLimit（最大重试次数）管理短生命周期 Pod。',
    principleEn:
      'A Deployment restarts exited containers endlessly! Job runs short-lived Pods until completions succeed, respecting parallelism and backoffLimit.',
    demoZh:
      '看紫罗兰色 Job 方块：它创建工作 Pod，执行成功后 Pod 进入 Succeeded，Job 达到目标 completions 即标记为 Complete。',
    demoEn:
      'Watch the violet Job cube: it spawns worker Pods that exit Succeeded until the Job hits its completions target and marks Complete.',
    followupZh: '如果任务脚本一直报错退出，Job 会无限重试把集群撑爆吗？',
    followupEn: 'If the batch script keeps crashing, will Job retry forever?',
    deepDiveZh:
      '不会！达到 spec.backoffLimit 后，Job Controller 会停止重试并把 Job 标记为 Failed（BackoffLimitExceeded）。记得把容器 restartPolicy 设为 Never 或 OnFailure，不能是 Always。',
    deepDiveEn:
      'No! Once spec.backoffLimit is reached, Job Controller stops creating Pods and marks the Job Failed. Always set restartPolicy to Never or OnFailure.',
    practicePromptZh: '运行 kubectl get jobs -A 查看 initial-data-check 的完成进度。',
    practicePromptEn:
      'Run kubectl get jobs -A to inspect initial-data-check completion counts.',
    summaryZh: 'Job 可靠地运行一次性批处理任务，直到达到指定成功次数或触达重试上限。',
    summaryEn:
      'Job reliably drives batch Pods to a target number of completions or stops at backoffLimit.',
    relatedComponents: ['cronjob', 'pod', 'scheduler'],
  },
  {
    id: 'cronjob',
    name: 'CronJob',
    nameZh: 'CronJob（定时任务计划）',
    layer: 'workload',
    color: '#9333ea',
    geometryLabel: '深紫时钟圆环',
    cameraTarget: { position: [6, 7.5, 15], lookAt: [5, 5.2, 4] },
    animationType: 'create',
    command: 'kubectl get cronjobs -A',
    scenarioZh:
      '每天凌晨 3 点备份数据、每 5 分钟汇总一次经营报表，这正是 Linux crontab 在 Kubernetes 里的云原生升级版——CronJob。',
    scenarioEn:
      'Nightly 3 AM backups or 5-minute summary reports are handled by CronJob—Kubernetes cloud-native upgrade to Linux crontab.',
    questionZh: 'CronJob 是直接创建 Pod，还是先创建 Job 再由 Job 创建 Pod？',
    questionEn:
      'Does CronJob create Pods directly, or create a Job which then creates Pods?',
    principleZh:
      'CronJob 只负责按 schedule 定时创建 Job（不直接管 Pod），再由 Job Controller 负责重试与完成度统计，完美复用了 Job 的可靠性。',
    principleEn:
      'CronJob only spawns Jobs on schedule; Job Controller then manages Pod retries and completions—cleanly composing responsibilities.',
    demoZh:
      '看深紫时钟圆环：当计划触发或手工 kubectl create job --from=cronjob/... 触发时，所有权链条呈现 CronJob → Job → Pod 三级展开。',
    demoEn:
      'Watch the purple clock torus: each trigger spawns a Job, creating a clean CronJob → Job → Pod ownership chain.',
    followupZh: '如果上一次定时任务还没跑完，下一次时间又到了怎么办？',
    followupEn:
      'What if the previous run has not finished when the next schedule arrives?',
    deepDiveZh:
      '用 concurrencyPolicy 控制！Allow 允许并发、Forbid 跳过本次触发、Replace 终止旧任务启动新任务；同时用 suspend: true 可以随时一键暂停调度而不必删除配置。',
    deepDiveEn:
      'Control it via concurrencyPolicy: Allow, Forbid (skip overlap), or Replace (cancel old). Use suspend: true to pause schedules safely without deleting the manifest.',
    practicePromptZh:
      '执行 kubectl get cronjobs -A 查看 periodic-report 的计划表达式与暂停状态。',
    practicePromptEn:
      'Run kubectl get cronjobs -A to inspect periodic-report schedule and suspend state.',
    summaryZh: 'CronJob 按 Cron 表达式周期创建 Job，并管理并发策略与历史清理。',
    summaryEn:
      'CronJob creates Jobs on a Cron schedule while governing concurrency policy and job history.',
    relatedComponents: ['job', 'pod', 'controller-manager'],
  },
  {
    id: 'hpa',
    name: 'HPA',
    nameZh: 'HorizontalPodAutoscaler（水平自动扩缩容）',
    layer: 'workload',
    color: '#06b6d4',
    geometryLabel: '青蓝双翼弹性仪表棱柱',
    cameraTarget: { position: [-10, 8.5, 16], lookAt: [-8, 6.2, 0] },
    animationType: 'scale',
    command: 'kubectl get hpa -A',
    scenarioZh:
      '大促秒杀流量瞬间暴涨 5 倍，凌晨又回落到低谷。靠人工半夜起床敲 kubectl scale 既慢又容易误操作，HPA 可以按指标自动弹性伸缩。',
    scenarioEn:
      'Flash-sale traffic surges 5x then drops overnight—instead of waking humans to run kubectl scale, HPA automatically scales replicas from live metrics.',
    questionZh: 'HPA 计算期望副本数的公式是什么？需要什么前置条件？',
    questionEn:
      'How does HPA calculate desired replicas, and what prerequisite is required?',
    principleZh:
      '核心公式是 desiredReplicas = ceil(currentReplicas × currentMetric / targetMetric)，并限制在 minReplicas 与 maxReplicas 之间。最常见前置条件是：目标 Pod 容器必须配置 resources.requests.cpu，否则无法算出 CPU 利用率百分比！',
    principleEn:
      'desiredReplicas = ceil(currentReplicas * currentMetric / targetMetric), clamped between minReplicas and maxReplicas. Crucial prerequisite: containers must set resources.requests.cpu to compute utilization percentages!',
    demoZh:
      '看左侧青蓝弹性棱柱：逻辑虚线指向 Deployment（scaleTargetRef）。当你在负载模拟面板把 CPU 调高到 140%，HPA 立刻计算新副本数驱动 3D Pod 阵列动态扩容。',
    demoEn:
      'See the cyan gauge prism linked by a dashed target line to Deployment: raise CPU load in the Metrics Simulator and watch HPA dynamically scale the 3D Pod array.',
    followupZh: '流量刚一波动就疯狂缩容又扩容（抖动）怎么办？',
    followupEn: 'How does HPA avoid flapping up and down on brief traffic spikes?',
    deepDiveZh:
      'HPA 内置容忍区间（默认 10% 抖动不触发）以及缩容稳定窗口（stabilizationWindowSeconds）和扩缩容速率策略（behavior）。注意本模拟器为了教学可复现性，把稳定窗口压缩到秒级并由可控负载画像驱动，而非随机数字。',
    deepDiveEn:
      'HPA uses a 10% tolerance deadband plus scaleDown stabilization windows and behavior policies. Our simulator compresses windows to seconds and uses deterministic load profiles for clear teaching.',
    practicePromptZh:
      '执行 kubectl get hpa -A 与 kubectl top pods -A，观察 HPA 与可控指标的联动。',
    practicePromptEn:
      'Run kubectl get hpa -A and kubectl top pods -A to verify HPA metrics linkage.',
    summaryZh:
      'HPA 根据 CPU/内存或自定义指标自动调整 Deployment/StatefulSet 副本数，实现弹性伸缩与防抖保护。',
    summaryEn:
      'HPA automatically adjusts Deployment/StatefulSet replicas from metrics with tolerance and stabilization safeguards.',
    simulationNoteZh:
      '本模拟器采用可控 Metrics Simulator 驱动 HPA（压缩冷却时间至秒级），非真实集群 Metrics Server 实时采集。',
    simulationNoteEn:
      'Driven by the deterministic Metrics Simulator with compressed stabilization windows rather than a real Metrics Server.',
    relatedComponents: ['deployment', 'statefulset', 'pod', 'controller-manager'],
  },
]

function buildComponentScript(spec: ClusterComponentGuideSpec): TeachingScript {
  const baseId = `cluster-component-${spec.id}`
  const steps: TeachingStep[] = [
    {
      id: `${baseId}-1-scenario`,
      speaker: 'alex',
      phase: 'scenario',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.scenarioZh,
      en: spec.scenarioEn,
      highlightComponents: [spec.id],
      cameraTarget: spec.cameraTarget,
      animation: {
        type: 'focus',
        targetComponent: spec.id,
        labelZh: `聚焦 ${spec.name}`,
        labelEn: `Focus ${spec.name}`,
      },
    },
    {
      id: `${baseId}-2-question`,
      speaker: 'ken',
      phase: 'question',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.questionZh,
      en: spec.questionEn,
      highlightComponents: [spec.id, ...spec.relatedComponents.slice(0, 1)],
      cameraTarget: spec.cameraTarget,
    },
    {
      id: `${baseId}-3-principle`,
      speaker: 'alex',
      phase: 'principle',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.principleZh,
      en: spec.principleEn,
      highlightComponents: [spec.id, ...spec.relatedComponents],
      cameraTarget: spec.cameraTarget,
      animation: {
        type: spec.animationType,
        sourceComponent: spec.id,
        targetComponent: spec.relatedComponents[0],
        labelZh: `${spec.name} 核心协作动画`,
        labelEn: `${spec.name} workflow animation`,
      },
    },
    {
      id: `${baseId}-4-demo`,
      speaker: 'alex',
      phase: 'demo',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.demoZh,
      en: spec.demoEn,
      highlightComponents: [spec.id, ...spec.relatedComponents],
      cameraTarget: spec.cameraTarget,
      command: spec.command,
      animation: {
        type: spec.animationType,
        sourceComponent: spec.id,
        targetComponent: spec.relatedComponents[0],
      },
    },
    {
      id: `${baseId}-5-followup`,
      speaker: 'ken',
      phase: 'followup',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.followupZh,
      en: spec.followupEn,
      highlightComponents: [spec.id],
      cameraTarget: spec.cameraTarget,
    },
    {
      id: `${baseId}-6-deep-dive`,
      speaker: 'alex',
      phase: 'deep-dive',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.deepDiveZh,
      en: spec.deepDiveEn,
      highlightComponents: [spec.id, ...spec.relatedComponents],
      cameraTarget: spec.cameraTarget,
    },
    {
      id: `${baseId}-7-practice`,
      speaker: 'ken',
      phase: 'practice',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: `我来动手验证一下！${spec.practicePromptZh}`,
      en: `Let me verify it hands-on! ${spec.practicePromptEn}`,
      highlightComponents: [spec.id],
      cameraTarget: spec.cameraTarget,
      command: spec.command,
      practiceTask: {
        id: `${baseId}-practice`,
        promptZh: spec.practicePromptZh,
        promptEn: spec.practicePromptEn,
        suggestedCommand: spec.command,
        acceptedCommandPatterns: [spec.command],
        verifyState: ({ resources }) => {
          const hasCluster = resources.length > 0
          return hasCluster
            ? {
                passed: true,
                messageZh: `当前虚拟集群包含 ${resources.length} 个资源对象，可结合 3D 场景与详情面板深入观察 ${spec.name}。`,
                messageEn: `Virtual cluster has ${resources.length} active resources ready to inspect for ${spec.name}.`,
              }
            : {
                passed: false,
                messageZh: '当前集群为空，请先加载完整示例或创建资源后再验证。',
                messageEn:
                  'Cluster is empty—load the showcase cluster or create resources first.',
              }
        },
      },
    },
    {
      id: `${baseId}-8-summary`,
      speaker: 'alex',
      phase: 'summary',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: `总结一下：${spec.summaryZh}`,
      en: `To summarize: ${spec.summaryEn}`,
      highlightComponents: [spec.id],
      cameraTarget: spec.cameraTarget,
    },
  ]

  return {
    id: baseId,
    refId: spec.id,
    category: 'cluster',
    title: `${spec.nameZh}`,
    titleEn: spec.name,
    summary: spec.summaryZh,
    summaryEn: spec.summaryEn,
    simulationScopeNoteZh: spec.simulationNoteZh,
    simulationScopeNoteEn: spec.simulationNoteEn,
    steps,
  }
}

export const CLUSTER_COMPONENT_SCRIPTS: Record<string, TeachingScript> =
  Object.fromEntries(
    CLUSTER_COMPONENT_SPECS.map((spec) => [spec.id, buildComponentScript(spec)])
  )

/**
 * Full guided 3D cluster tour combining all 25 components sequentially for automatic narration.
 */
export const FULL_CLUSTER_GUIDED_TOUR_SCRIPT: TeachingScript = {
  id: 'cluster-full-guided-tour',
  refId: 'full-cluster',
  category: 'cluster',
  title: 'Kubernetes 25 大核心组件全景 3D 双人巡游',
  titleEn: 'Complete 25-Component 3D Kubernetes Guided Tour',
  summary:
    '由 Alex 与 Ken 带领，按控制平面 → 节点运行时 → 命名空间 → 工作负载 → 网络流量 → 配置存储的顺序逐组件讲解整个 Kubernetes 3D 架构。',
  summaryEn:
    'Alex and Ken guide you through every layer of the 3D Kubernetes architecture from Control Plane to Storage.',
  simulationScopeNoteZh:
    '控制平面代理（API Server / etcd / Scheduler / Controller Manager / Kubelet / kube-proxy / Container Runtime）以架构教学模型展示；工作负载与网络存储由浏览器虚拟集群实时驱动。',
  simulationScopeNoteEn:
    'Control-plane and node daemons are teaching models while workload/network/storage resources reflect live virtual cluster state.',
  steps: CLUSTER_COMPONENT_SPECS.flatMap((spec) => {
    const script = CLUSTER_COMPONENT_SCRIPTS[spec.id]
    // Include scenario, question, principle, demo, summary per component in the mega-tour
    return [
      script.steps[0],
      script.steps[1],
      script.steps[2],
      script.steps[3],
      script.steps[7],
    ]
  }),
}
