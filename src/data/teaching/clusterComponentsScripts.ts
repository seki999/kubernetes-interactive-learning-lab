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
  /** Round 1: Hook / real-life analogy + mechanism + analogy boundary */
  r1HostZh: string
  r1ExpertZh: string
  r1HostEn: string
  r1ExpertEn: string
  /** Round 2: How it actually runs in 3D / workflow */
  r2HostZh: string
  r2ExpertZh: string
  r2HostEn: string
  r2ExpertEn: string
  /** Round 3: Edge cases, failure modes, and common pitfalls */
  r3HostZh: string
  r3ExpertZh: string
  r3HostEn: string
  r3ExpertEn: string
  /** Round 4: Hands-on practice & crisp takeaway */
  r4HostZh: string
  r4ExpertZh: string
  r4HostEn: string
  r4ExpertEn: string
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
    r1HostZh:
      '等一下，为什么集群里不管是 kubectl、Scheduler 还是 Kubelet，全都要排着队找 API Server，它不会累垮吗？',
    r1ExpertZh:
      '把它想象成大医院的唯一总挂号台：所有人都必须先过挂号台核对身份和病历，绝不许直接冲进档案室乱改数据。但跟真挂号台不同，kube-apiserver 是无状态的，忙不过来直接多开几个副本横向扩容，而且它把认证、鉴权、准入控制（Admission）和 Schema 校验全收口在一处。',
    r1HostEn:
      'Wait a second—why do kubectl, the Scheduler, and Kubelet all line up at the API Server? Doesn’t that bottleneck everything?',
    r1ExpertEn:
      'Picture the sole reception desk at a major hospital: everyone checks in there instead of storming the records room. Unlike a human desk, though, kube-apiserver is stateless, so you scale it horizontally while keeping auth, admission control, and schema validation in one place.',
    r2HostZh: '那我敲一条命令发给它之后，3D 架构里这一圈光环到底是怎么动起来的？',
    r2ExpertZh:
      '你看顶部发光的蓝色正八面体：它先校验请求并把对象写进唯一的档案室 etcd，接着立刻通过 Watch 机制向 Scheduler 和 Controller Manager 广播变更事件，大家全靠订阅它的事件流协同干活。',
    r2HostEn:
      'So once my command hits it, what actually lights up in this 3D control plane?',
    r2ExpertEn:
      'Watch that glowing blue octahedron at the top: it validates your request, writes to etcd, and pushes Watch events out to Scheduler and Controller Manager so every component reacts in sync.',
    r3HostZh:
      '抬个杠，要是两个控制器同一毫秒改同一个对象，API Server 怎么防止数据被写串？',
    r3ExpertZh:
      '好问题！每个对象都带一个 resourceVersion 乐观锁版本号。后提交的请求只要版本号对不上，API Server 直接甩回一个 409 Conflict 让你重试，绝不默默覆盖。另外顺嘴吐槽一句，千万别把 API Server 直接裸奔暴露在公网还不加鉴权。',
    r3HostEn:
      'Fair enough, but what if two controllers update the exact same object in the same millisecond?',
    r3ExpertEn:
      'Good catch! Every object carries an optimistic-concurrency resourceVersion. If yours is stale, API Server rejects it with 409 Conflict instead of silently overwriting data—and please, never expose it publicly without strict auth.',
    r4HostZh: '听明白了，我现在怎么亲自验证一下这个总入口正在工作？',
    r4ExpertZh:
      '在终端跑一条 kubectl cluster-info 或 kubectl api-resources 就能看到控制平面入口响应。记住一句话：API Server 是整个集群的唯一无状态枢纽，负责校验、持久化把关与 Watch 广播。',
    r4HostEn: 'Got it—how can I verify this front desk is alive right now?',
    r4ExpertEn:
      'Run kubectl cluster-info or kubectl api-resources to probe the control-plane entry. Big takeaway: API Server is the stateless hub handling validation, etcd gating, and Watch fan-out.',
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
    r1HostZh:
      '凌晨机房重启后，我的 Deployment 和 Service 竟然全都在，etcd 里到底存了什么宝贝？',
    r1ExpertZh:
      '把 etcd 想象成银行的防弹保险库账本，但账本里只记“谁名下有几套房、现在什么状态”，绝不把房子和家具塞进去。真正运行中，etcd 基于 Raft 共识算法只存集群的 Spec 期望状态和 Status 观测状态，不存容器镜像和业务日志。',
    r1HostEn:
      'After a 2 AM reboot, all my Deployments and Services came right back—what on earth does etcd store?',
    r1ExpertEn:
      'Think of etcd as a vault ledger: it records who owns what and its current state, not the furniture itself. Using Raft consensus, etcd stores compact Spec and Status metadata—never container images or app logs.',
    r2HostZh:
      '我看 3D 图里那座青绿色的三层六棱柱，为什么它只和 API Server 连着线，不搭理别人？',
    r2ExpertZh:
      '这叫单一守门人设计。所有读写必须经由 API Server 落盘到 etcd，并生成递增修订号，这样权限、校验和 Watch 通知才不会绕过规则。',
    r2HostEn:
      'In 3D, that teal stacked hexagonal tower only connects to the API Server—why ignore everyone else?',
    r2ExpertEn:
      'Strict gatekeeping! Routing every write through API Server into etcd ensures monotonic revisions, validation, and Watch notifications are never bypassed.',
    r3HostZh: '难怪同事总警告我别往 ConfigMap 里塞几兆的大文件，怕的就是把 etcd 撑爆？',
    r3ExpertZh:
      '你猜对了！etcd 默认单个对象上限大约 1.5MB，老往里塞大文件会拖慢 Raft 心跳甚至引发选主抖动。生产环境一定要部署奇数个（3 或 5）etcd 节点，并且老老实实定时做 snapshot 备份。',
    r3HostEn:
      'So that’s why my teammate yelled at me for stuffing multi-megabyte files into a ConfigMap?',
    r3ExpertEn:
      'You bet! etcd caps objects around 1.5MB, and heavy writes stall Raft heartbeats and elections. Always run an odd number of members—3 or 5—and schedule regular snapshots.',
    r4HostZh: '在我们这个浏览器实验室里，etcd 也是真实跑 Raft 吗？怎么看里面存了啥？',
    r4ExpertZh:
      '诚实交代：这里用 Zustand 配合浏览器 IndexedDB 模拟持久化，不跑多节点 Raft。你可以敲 kubectl get all -A 一眼看清虚拟 etcd 里保存的全部核心对象。',
    r4HostEn:
      'Wait—is this browser lab running a real Raft cluster, and how do I inspect what’s inside?',
    r4ExpertEn:
      'Full transparency: we emulate etcd persistence with Zustand and IndexedDB, not live multi-node Raft. Run kubectl get all -A to inspect every object currently stored.',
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
    r1HostZh:
      '新 Pod 刚创建时停在 Pending，难道 Scheduler 会亲自 SSH 登录某台机器把容器拉起来？',
    r1ExpertZh:
      '哈哈，它可没那么勤快！Scheduler 更像机场的机位调度员：只负责决定“这架飞机停 3 号登机口”，绝不亲自开牵引车。它先过滤（Filtering）淘汰 CPU/内存不够、带未容忍污点或不满足 nodeSelector 的节点，再打分（Scoring）挑最优机器，最后把 spec.nodeName 写回 API Server 就收工。',
    r1HostEn:
      'When a new Pod sits in Pending, does the Scheduler SSH into a Node and launch the container itself?',
    r1ExpertEn:
      'Not a chance! Think of an airport gate dispatcher: it assigns the gate without driving the tow truck. kube-scheduler filters out nodes lacking CPU/memory or matching taints/nodeSelector, scores the rest, and writes spec.nodeName back to API Server.',
    r2HostZh: '所以真正去拉镜像启动容器的，其实是后面接棒的 Kubelet？',
    r2ExpertZh:
      '没错！你看 3D 场景里那个琥珀色罗盘：调度弧线从控制平面精准指向选中的 Worker Node，完成绑定后，那台节点上的 Kubelet 才接力干活。',
    r2HostEn:
      'So Kubelet is the one that picks up the baton and actually pulls the image?',
    r2ExpertEn:
      'Exactly! Watch the amber compass in 3D: once that scheduling arc binds a Pod to a Worker Node, that node’s Kubelet takes over.',
    r3HostZh: '要是所有机器资源都不够，或者全被打上了 NoSchedule 污点呢？它会硬塞吗？',
    r3ExpertZh:
      '绝对不硬塞。Pod 会老老实实卡在 Pending，并在 Events 里写明 FailedScheduling 原因。记住排障铁律：看到 Pending 先跑 kubectl describe pod 看 Events，别一上来就瞎重启集群。',
    r3HostEn:
      'What if every Node is out of capacity or tainted NoSchedule—does it force the Pod in anyway?',
    r3ExpertEn:
      'Never. The Pod stays Pending with a FailedScheduling event. Golden rule: always run kubectl describe pod first to read the exact predicate failure instead of blindly restarting things.',
    r4HostZh: '怎么一眼看出我当前这批 Pod 都被 Scheduler 分到哪台节点上了？',
    r4ExpertZh:
      '执行 kubectl get pods -o wide，直接盯住 NODE 那一列！本模拟器还内置了调度决策解释面板，能把过滤淘汰和打分细节全亮给你看。',
    r4HostEn:
      'How can I quickly see which Node the Scheduler picked for each of my Pods?',
    r4ExpertEn:
      'Run kubectl get pods -o wide and check the NODE column! Our simulator also includes a Scheduler Decision Explainer showing exact filtering and scoring steps.',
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
    r1HostZh:
      '我手滑删了一个线上 Pod，两秒后又凭空冒出一个新的，是哪个“幕后大佬”在兜底？',
    r1ExpertZh:
      '就是 Controller Manager！把它想成房间里的恒温空调：你设定 24 度（期望状态），它不断测室温（当前状态），偏了就立刻制冷或制热。它内部打包了 Deployment、ReplicaSet、Node、Endpoint、PVC 等几十个控制循环，靠 Reconcile 闭环持续纠偏；不过和空调不同，每个控制器靠 ownerReferences 和标签选择器划清领地，互不踩脚。',
    r1HostEn:
      'I accidentally deleted a production Pod and a fresh one popped up two seconds later—who’s pulling the strings?',
    r1ExpertEn:
      'That’s Controller Manager! Picture a thermostat: you set 24 degrees (desired state) and it continuously corrects drift. It bundles loops like Deployment, ReplicaSet, Node, Endpoint, and PVC controllers—each scoped cleanly by ownerReferences and label selectors so they don’t clash.',
    r2HostZh: '难怪 3D 控制平面最右边那个靛蓝双环一直在转，它就是“永不停歇的对账循环”？',
    r2ExpertZh:
      '一针见血！Kubernetes 采用的是水平触发（Level-triggered）对账，而不是只执行一次的命令脚本。就算中间漏掉某条通知，下一轮巡检核对实际状态与期望状态，依然能稳稳收敛。',
    r2HostEn:
      'So that spinning indigo torus-knot on the right symbolizes the never-ending reconciliation loop?',
    r2ExpertEn:
      'Spot on! Because Kubernetes controllers are level-triggered rather than fire-and-forget scripts, even if a transient event is missed, the next reconciliation pass converges right back to desired state.',
    r3HostZh:
      '那如果我同时手改 ReplicaSet 副本数又保留 Deployment 配置，两个控制器会打架吗？',
    r3ExpertZh:
      '会的，而且 Deployment 一定会赢！你刚把 ReplicaSet 改小，Deployment Controller 下一秒就按自己的 spec.replicas 给你拉回来。所以永远修改最顶层的声明对象，别绕过老大改小弟。',
    r3HostEn:
      'Wait—if I manually edit a ReplicaSet’s replicas while its Deployment says otherwise, do they fight?',
    r3ExpertEn:
      'Oh yeah, and the Deployment wins every time! It immediately reconciles the ReplicaSet right back. Always update the top-level declarative object instead of fighting its child controller.',
    r4HostZh: '我想看看这些控制器此刻把副本数对齐得怎么样，敲哪条命令？',
    r4ExpertZh:
      '跑 kubectl get deployments,replicasets，对比 DESIRED、CURRENT 和 READY 列，一眼看穿控制器调谐结果。',
    r4HostEn:
      'Which command lets me check how well those controllers have aligned replicas right now?',
    r4ExpertEn:
      'Run kubectl get deployments,replicasets and compare DESIRED, CURRENT, and READY columns.',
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
    r1HostZh: '控制平面光负责发号施令，那真正出 CPU、出内存跑业务容器的苦力是谁？',
    r1ExpertZh:
      '当然是 Worker Node！控制平面像总部大脑，Worker Node 就是一线工厂车间。每台车间底座上标配三位常驻员工：管容器启停的 Kubelet、管网络转发的 kube-proxy，以及真正跑容器进程的 Container Runtime。',
    r1HostEn:
      'If the Control Plane just gives orders, who supplies the actual CPU and RAM to run our apps?',
    r1ExpertEn:
      'The Worker Nodes! If the Control Plane is HQ, Worker Nodes are the factory floor. Each Node runs three local essentials: Kubelet, kube-proxy, and the Container Runtime.',
    r2HostZh: '如果我要给一台节点升级内核，cordon 和 drain 经常被搞混，到底差在哪？',
    r2ExpertZh:
      'cordon 像在车间门口挂“暂停接新单”牌子（Ready,SchedulingDisabled），正在干活的 Pod 不会被赶走；drain 则是既挂牌子，又把现有受控 Pod 优雅疏散到其他健康节点。',
    r2HostEn:
      'People constantly mix up cordon and drain before node maintenance—what’s the actual difference?',
    r2ExpertEn:
      'Cordon hangs a "no new orders" sign (SchedulingDisabled) while leaving running Pods alone. Drain hangs that sign AND gracefully evicts managed Pods onto healthy Nodes.',
    r3HostZh:
      '等一下，要是这台节点直接断电宕机，上面跑着的裸 Pod 会被自动搬去别的节点吗？',
    r3ExpertZh:
      '不会！没有 Deployment 或 StatefulSet 撑腰的孤立 Pod，节点一挂它就彻底凉了。这也是生产环境严禁直接裸跑单 Pod 的核心原因。',
    r3HostEn:
      'Wait—if a Node suddenly loses power, do standalone naked Pods automatically migrate elsewhere?',
    r3ExpertEn:
      'Nope! Without a Deployment or StatefulSet watching over it, a naked Pod dies with the Node. That’s why production workloads always sit behind controllers.',
    r4HostZh: '来检查一下我们当前虚拟集群里有几台工作节点、状态健康吗？',
    r4ExpertZh:
      '执行 kubectl get nodes -o wide，能看到每台 Node 的 Ready 状态、可调度标志以及版本信息。',
    r4HostEn: 'Let’s check how many Worker Nodes we have and whether they’re healthy.',
    r4ExpertEn:
      'Run kubectl get nodes -o wide to inspect Ready conditions and scheduling status across every Node.',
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
    r1HostZh:
      'Scheduler 把 Pod 分配到 node-1 以后，是谁在机器上收到工单并把容器拉起来的？',
    r1ExpertZh:
      '每台节点上的“车间主任”——Kubelet！它盯着 API Server，一看有 Pod 的 nodeName 写了自家名字，立刻通过 CRI（Container Runtime Interface）通知容器运行时拉镜像、建沙箱、起进程。',
    r1HostEn:
      'Once the Scheduler assigns a Pod to node-1, who actually receives that work order on the host?',
    r1ExpertEn:
      'Kubelet—the floor manager on every Node! It watches API Server for Pods bound to its Node, then calls the Container Runtime over CRI to pull images and start containers.',
    r2HostZh: '它把容器拉起来就撒手不管了吗，还是后面也要一直盯梢？',
    r2ExpertZh:
      '哪能撒手！它既要定时执行 Liveness 和 Readiness 健康探针，还要每隔几秒向 API Server 发节点心跳和 Pod 状态报告。看 3D 里节点左前方的天蓝方块，那条青色连线就是它和 API Server 的实时心跳。',
    r2HostEn: 'Does Kubelet walk away once the container starts, or keep watching it?',
    r2ExpertEn:
      'Never walks away! It runs Liveness and Readiness probes and sends Node heartbeats and Pod statuses back to API Server—that’s the cyan pulse from the sky-blue cube on every Node.',
    r3HostZh:
      '我们经常见到的 ImagePullBackOff 和 CrashLoopBackOff，也是 Kubelet 报出来的？',
    r3ExpertZh:
      '完全正确！镜像拉不到或者容器进程反复崩溃退出，Kubelet 都会按指数退避策略重试，并把准确原因写进 Pod.status 和 Events，帮你一眼定位是镜像问题还是代码崩了。',
    r3HostEn: 'So ImagePullBackOff and CrashLoopBackOff are reported by Kubelet too?',
    r3ExpertEn:
      'You bet! Whenever image pulls fail or a container exits repeatedly, Kubelet backs off exponentially and writes the exact diagnosis into Pod.status and Events.',
    r4HostZh: '想看 node-1 上 Kubelet 上报的容量和已分配 Pod，敲什么命令最直观？',
    r4ExpertZh:
      '执行 kubectl describe node node-1，容量、Allocatable、Conditions 以及当前运行 Pod 清单一览无余。',
    r4HostEn: 'What’s the clearest command to inspect what Kubelet reports for node-1?',
    r4ExpertEn:
      'Run kubectl describe node node-1 to see capacity, allocatable resources, conditions, and running Pods.',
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
    r1HostZh:
      '等一下，Service 那个虚拟 ClusterIP 根本没绑在任何网卡上，数据包发过去怎么没丢？',
    r1ExpertZh:
      '靠的就是每台节点上的交通协管员——kube-proxy！但别被名字骗了，它可不是站在路中间一个个手搬包裹的笨代理。现代集群里它监听 Service 和 Endpoints 变化，直接把转发规则写进 Linux 内核的 iptables 或 IPVS（有些集群甚至用 Cilium eBPF 取代），真正的数据包全在内核态高速直达健康 Pod。',
    r1HostEn:
      'Wait a second—a Service’s ClusterIP isn’t bound to any real NIC, so how do packets not get dropped?',
    r1ExpertEn:
      'Thank kube-proxy! Don’t let the word "proxy" fool you, though: instead of forwarding every packet in userspace, it watches Services and Endpoints and programs kernel-level iptables or IPVS rules (or eBPF in newer stacks) so traffic flies straight to ready Pods.',
    r2HostZh:
      '如果在 3D 架构里，一个 Pod 的 Readiness 探针突然失败了，kube-proxy 会怎么反应？',
    r2ExpertZh:
      'Endpoint Controller 立刻把不健康的 Pod 从 Endpoints 剔除，kube-proxy 收到通知马上更新内核规则，新请求就不会再打到那个故障实例上。',
    r2HostEn: 'If a Pod suddenly fails its Readiness probe, how does kube-proxy react?',
    r2ExpertEn:
      'Endpoint Controller removes it from Endpoints, and kube-proxy immediately updates forwarding rules so new traffic skips the unhealthy Pod.',
    r3HostZh: '那我们这个浏览器模拟器里，kube-proxy 真的改了我电脑的 iptables 吗？',
    r3ExpertZh:
      '当然不会！浏览器沙箱也不可能碰你的操作系统内核。这里我们在 3D 拓扑中展示每台 Node 上的紫色菱形网络代理和流量粒子动画，帮你建立准确的心智模型。',
    r3HostEn:
      'Hold on—does this browser simulator touch real iptables rules on my computer?',
    r3ExpertEn:
      'Definitely not! Browser sandboxes can’t touch your OS kernel. Here we model kube-proxy’s placement and packet flows visually to build the exact right mental model.',
    r4HostZh: '怎么查看 kube-proxy 正在监听的 Service 和后端地址清单？',
    r4ExpertZh:
      '执行 kubectl get svc,endpoints -A，只要 Endpoints 里有健康 IP，说明这条服务转发链就是通畅的。',
    r4HostEn: 'How do I check the Services and backend addresses kube-proxy watches?',
    r4ExpertEn:
      'Run kubectl get svc,endpoints -A—populated Endpoints confirm your service path has healthy targets.',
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
    r1HostZh:
      '听说 Kubernetes 早就“弃用 Docker”了，那我写的 Dockerfile 和镜像岂不是全废了？',
    r1ExpertZh:
      '这可是云原生圈流传最广的谣言！打个比方，手机统一换成 Type-C 接口（CRI 标准），只是拔掉了多余的转接头（dockershim），你的充电线（OCI 镜像）照样完美兼容。Kubernetes 通过 CRI 直接驱动 containerd 或 CRI-O，链路更短、内存开销更小。',
    r1HostEn:
      'Wait—didn’t Kubernetes "deprecate Docker"? Does that mean my Dockerfiles and images are useless?',
    r1ExpertEn:
      'Biggest myth in cloud native! Think of switching to USB-C (the CRI standard): Kubernetes only dropped an extra adapter layer (dockershim). Standard OCI images built with Docker run seamlessly on containerd or CRI-O with less overhead.',
    r2HostZh: '那在 3D 节点底座上，Kubelet 和 Container Runtime 之间怎么分工？',
    r2ExpertZh:
      'Kubelet 负责读懂 Kubernetes 的 PodSpec，然后下指令给青色运行时模块；Container Runtime 才真正调用 Linux Namespaces 和 Cgroups 隔离出容器进程与文件系统。',
    r2HostEn:
      'On each Worker Node in 3D, how do Kubelet and the Container Runtime split the work?',
    r2ExpertEn:
      'Kubelet translates PodSpecs into CRI calls, while the Container Runtime creates Linux namespaces and cgroups to isolate actual container processes.',
    r3HostZh: '以后登录真实节点排障，没有 docker ps 了该用什么命令看底层容器？',
    r3ExpertZh:
      '记住 crictl！比如 crictl ps 和 crictl images，它是专为 CRI 运行时准备的命令行工具。不过在我们这个纯前端模拟器里，是用 Kubelet 状态机来模拟拉镜像与启动阶段的。',
    r3HostEn:
      'On a real node without docker ps, what command do I use to inspect low-level containers?',
    r3ExpertEn:
      'Use crictl—like crictl ps and crictl images—built specifically for CRI runtimes. Inside our browser lab, a Kubelet state machine simulates image pulls and startup states.',
    r4HostZh: '来瞅一眼当前模拟运行时拉起来的 Pod 状态吧！',
    r4ExpertZh:
      '执行 kubectl get pods -A，观察每个 Pod 从 Pending、ContainerCreating 到 Running 的最终结果。',
    r4HostEn: 'Let’s check the Pods launched by our simulated runtime right now.',
    r4ExpertEn: 'Run kubectl get pods -A to verify every Pod’s phase across namespaces.',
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
    r1HostZh:
      '开发、测试、运维共用一套集群，Namespace 是不是像把几台物理服务器圈出来分给不同部门？',
    r1ExpertZh:
      '千万别这么理解！Namespace 更像同一栋写字楼里的不同部门工号前缀，而不是独立大楼。它是纯逻辑的资源命名隔离范围：同一 Namespace 的 Pod 可以分散跑在不同物理 Node 上，同一台 Node 也能混跑多个 Namespace 的 Pod。',
    r1HostEn: 'Hold on—does a Namespace carve out physical servers for separate teams?',
    r1ExpertEn:
      'Not at all! Think of department folders in one office building rather than separate buildings. Namespace is purely logical scoping: Pods from one Namespace span multiple Nodes, and one Node hosts Pods from many Namespaces.',
    r2HostZh:
      '难怪 3D 架构里 Namespace 是用青色透明线框和虚线连接工作负载，压根没框住物理 Node！',
    r2ExpertZh:
      '观察真仔细！Node 和 PersistentVolume 属于集群级资源，天生不在任何 Namespace 里；Deployment、Pod、Service 才归属具体命名空间，不同命名空间里可以放心起同名叫 web 的服务。',
    r2HostEn:
      'That’s why the 3D view renders Namespace as a cyan wireframe with dashed logical links instead of wrapping physical Nodes!',
    r2ExpertEn:
      'Sharp eye! Nodes and PVs are cluster-scoped and live outside Namespaces, whereas Deployments, Pods, and Services are namespaced so teams won’t collide on names.',
    r3HostZh: '那把应用放进不同 Namespace 后，网络和安全就自动彻底隔离了吧？',
    r3ExpertZh:
      '这可是高频踩坑点！默认情况下，跨 Namespace 的 Pod 照样能互相网络访问。真要做到网络与权限隔离，必须额外搭配 NetworkPolicy、RBAC 和 ResourceQuota。',
    r3HostEn:
      'Wait—once apps live in separate Namespaces, are their networks automatically firewalled off?',
    r3ExpertEn:
      'Classic trap! By default, Pods across different Namespaces can still reach each other freely. True isolation requires pairing Namespaces with NetworkPolicy, RBAC, and ResourceQuota.',
    r4HostZh: '怎么查看当前集群已经建了哪些命名空间？',
    r4ExpertZh:
      '敲一条 kubectl get namespaces（简写 get ns），就能看到 default 和 learning-lab 等全部逻辑分区。',
    r4HostEn: 'How do I list all existing Namespaces in the cluster?',
    r4ExpertEn:
      'Run kubectl get namespaces—or kubectl get ns—to view every logical partition.',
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
    r1HostZh:
      'Kubernetes 既然是编排容器的，干嘛不直接调度单个容器，非要多包一层叫 Pod 的“豌豆荚”？',
    r1ExpertZh:
      '因为现实里主业务容器经常需要紧耦合的搭档——比如日志采集或代理 Sidecar。把它们装进同一间“合租房（Pod）”里，就能共享同一个 IP（直接用 localhost 互访）和共享存储卷，调度时同生共死、绝不拆散。当然，平时最常见的一间房里只住 1 个容器。',
    r1HostEn:
      'If Kubernetes orchestrates containers, why wrap them inside a "Pod" instead of scheduling bare containers?',
    r1ExpertEn:
      'Real apps often need tightly coupled helpers like log shippers or proxies. Putting them in one "shared apartment" (Pod) lets them share one IP over localhost and shared volumes while scheduling together atomically—though single-container Pods are still the most common.',
    r2HostZh: '看 3D 节点上浮着的一颗颗胶囊舱，颜色有绿有黄还有红，都是在实时变化吗？',
    r2ExpertZh:
      '对！绿色代表 Running 健康运行，琥珀色代表 Pending 等待调度，红色闪烁则意味着 ImagePullBackOff 或 CrashLoopBackOff 故障；胶囊里嵌着的小方块就是实际运行的 Container。',
    r2HostEn:
      'Those capsules floating above each Node in 3D change between green, amber, and red—is that live status?',
    r2ExpertEn:
      'You bet! Green means Running, amber means Pending, and pulsing red flags failures like ImagePullBackOff or CrashLoopBackOff—with nested cubes inside representing Containers.',
    r3HostZh: '如果一个 Pod 崩了被控制器重建，新 Pod 还会沿用原来的 IP 地址吗？',
    r3ExpertZh:
      '不会！Pod 天生是“宠物不是牛，不对——是牛群不是宠物”的易耗品。重建出的新 Pod 会分到全新 IP，所以代码里永远别硬编码 Pod IP，一定要通过 Service 访问。',
    r3HostEn:
      'If a Pod crashes and gets replaced by a controller, does the new Pod keep the old IP?',
    r3ExpertEn:
      'Nope—Pods are ephemeral cattle, not pets. A recreated Pod gets a brand-new IP, so never hardcode Pod IPs; always connect through a Service.',
    r4HostZh: '来盘点一下整个集群里正在运行的全部 Pod 吧！',
    r4ExpertZh:
      '执行 kubectl get pods -A，记住忘记加 -A 或 -n 时默认只查 default 命名空间哦。',
    r4HostEn: 'Let’s list every Pod running across the cluster.',
    r4ExpertEn:
      'Run kubectl get pods -A—and remember without -A or -n, kubectl only looks in the default Namespace.',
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
    r1HostZh: '容器资源配置里总写 requests 和 limits，听起来像一回事，到底有什么区别？',
    r1ExpertZh:
      '打个比方：requests 是你订餐厅时保底预留的 4 人桌（Scheduler 调度看这个），limits 是餐厅允许你最多加凳子坐 6 人的红线（运行时内核看这个）。但要注意边界：CPU 超限只是降速节流（Throttling），内存超限可是直接触发 OOMKilled 干掉进程！',
    r1HostEn:
      'Containers always have both requests and limits—aren’t those basically the same thing?',
    r1ExpertEn:
      'Think of booking a table: requests are the guaranteed seats the Scheduler reserves, while limits are the hard ceiling at runtime. Watch the difference: exceeding CPU limits throttles you, while exceeding memory limits triggers OOMKilled!',
    r2HostZh:
      '那我偷个懒，把 Nginx 前端和 MySQL 数据库塞进同一个 Pod 的两个容器里行不行？',
    r2ExpertZh:
      '千万别！前端要随流量弹到 10 份，数据库可不想跟着复制 10 份。多容器 Pod 只适合紧耦合的 Sidecar 或 InitContainer 协作，独立服务请各自建独立的 Deployment/StatefulSet。',
    r2HostEn:
      'Can I save effort by putting Nginx and MySQL as two containers inside the same Pod?',
    r2ExpertEn:
      'Please don’t! Web tiers and databases scale at totally different rhythms. Multi-container Pods are strictly for tightly coupled sidecars or init containers.',
    r3HostZh: '顺便问一句，同一个 Pod 里的两个容器能不能同时监听 80 端口？',
    r3ExpertZh:
      '不行，直接端口冲突报错！因为它们共享同一套网络命名空间，就像一台电脑上不能跑两个都抢 80 端口的程序。',
    r3HostEn: 'Quick check: can two containers in the same Pod both listen on port 80?',
    r3ExpertEn:
      'No—instant port collision! Because they share one network namespace, ports must be unique inside a Pod.',
    r4HostZh: '怎么查看某个 Pod 内部容器的镜像、资源配额和挂载目录？',
    r4ExpertZh:
      '跑 kubectl describe pod diagnostics -n learning-lab，Containers 区块把配置写得清清楚楚。',
    r4HostEn:
      'How can I inspect the containers, resource requests, and mounts inside a Pod?',
    r4ExpertEn:
      'Run kubectl describe pod diagnostics -n learning-lab to read the full Containers section.',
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
    r1HostZh:
      '上线新版本既不能停服，出了 Bug 又想三秒回滚，Deployment 凭什么能做到这么丝滑？',
    r1ExpertZh:
      '把 Deployment 想成剧场总导演，它不亲自盯每个演员（Pod），而是同时雇佣新旧两位领班（ReplicaSet）。发版时新领班按 maxSurge 招新人，旧领班按 maxUnavailable 慢慢清旧人；演砸了总导演一挥手，旧领班带着原班人马瞬间返场！',
    r1HostEn:
      'Zero-downtime releases AND three-second rollbacks—how does Deployment pull that off?',
    r1ExpertEn:
      'Think of Deployment as a theater director who manages versioned stage managers (ReplicaSets) instead of individual actors (Pods). During a rollout, the new ReplicaSet scales up per maxSurge while the old scales down per maxUnavailable—and if a bug hits, the old ReplicaSet scales right back up.',
    r2HostZh: '在 3D 视图里，我能看到这三级“总导演 → 领班 → 演员”的链条吗？',
    r2ExpertZh:
      '当然！看左侧蓝色魔方通过实线所有权箭头指向翠绿 ReplicaSet，再指向每个 Pod。你一改镜像，就会看到新旧两代 ReplicaSet 交替接棒的实时动画。',
    r2HostEn:
      'Can I actually see that three-tier Deployment → ReplicaSet → Pod chain in 3D?',
    r2ExpertEn:
      'Absolutely! Follow the solid ownership arrows from the blue Deployment cube to the emerald ReplicaSet and out to Pods.',
    r3HostZh:
      '要是新版本镜像 Tag 写错了根本拉不下来，Deployment 会把在线的健康旧 Pod 全删光吗？',
    r3ExpertZh:
      '不会！因为新 Pod 始终没法 Ready，受 maxUnavailable 保护滚动更新会自动刹停，旧版本健康副本继续扛流量，留足时间让你从容执行 kubectl rollout undo。',
    r3HostEn:
      'What if I push a broken image tag—will Deployment wipe out all my healthy old Pods?',
    r3ExpertEn:
      'Nope! Since new Pods never turn Ready, maxUnavailable halts the rollout automatically so healthy old Pods keep serving while you run kubectl rollout undo.',
    r4HostZh: '来实战一下，怎么查看和弹性扩容当前的 Deployment？',
    r4ExpertZh:
      '执行 kubectl get deployments -A，也可以试着敲 kubectl scale deployment learning-web -n learning-lab --replicas=4 亲眼看 3D 扩容！',
    r4HostEn: 'How can I inspect and scale a Deployment right now?',
    r4ExpertEn:
      'Run kubectl get deployments -A, or scale learning-web to 4 replicas to watch live 3D reconciliation.',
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
    r1HostZh: '既然大家日常都直接写 Deployment，那 ReplicaSet 是不是已经是个过时的摆设？',
    r1ExpertZh:
      '绝对不是摆设！它就像军乐队的点名教官：只负责数“带这个标签的队员够不够 3 个，少了补、多了撤”。Deployment 之所以能保留每次发布的版本历史，靠的就是背后这一排按 Revision 编号存下来的 ReplicaSet。',
    r1HostEn:
      'If everyone writes Deployments nowadays, is ReplicaSet basically obsolete?',
    r1ExpertEn:
      'Far from it! Think of ReplicaSet as a roll-call sergeant ensuring an exact count of label-matching Pods stays alive. Deployment’s revision history and instant rollbacks exist precisely because it keeps past ReplicaSets around.',
    r2HostZh: '它怎么认出哪些 Pod 归自己管，不会把隔壁服务的 Pod 错算进来吧？',
    r2ExpertZh:
      '靠 spec.selector 标签选择器加上 ownerReferences。顺便教你个老手排障神技：线上某个 Pod 抽风，你可以用 kubectl label 改掉它的标签让它脱离 ReplicaSet，教官会立刻补建一个新健康 Pod 顶班，同时保留故障 Pod 现场供你慢慢查！',
    r2HostEn:
      'How does it know which Pods belong to it without grabbing another app’s Pods?',
    r2ExpertEn:
      'Via spec.selector and ownerReferences. Pro debugging trick: change a misbehaving Pod’s label so ReplicaSet immediately spawns a healthy replacement while leaving the broken Pod isolated for forensic inspection!',
    r3HostZh: '那如果我把滚动更新后的旧 ReplicaSet 手动全删了会怎样？',
    r3ExpertZh:
      '你等于把“时光机存档”删了！以后想用 kubectl rollout undo 回滚到那个版本就再也回不去了。',
    r3HostEn:
      'What happens if I manually delete old zero-replica ReplicaSets after a rollout?',
    r3ExpertEn:
      'You just deleted your save-game checkpoints—kubectl rollout undo won’t be able to roll back to those revisions anymore.',
    r4HostZh: '怎么查看当前集群里各个版本的 ReplicaSet 状态？',
    r4ExpertZh:
      '敲 kubectl get rs -A，DESIRED、CURRENT 和 READY 三列对齐就说明副本数已经稳稳收敛。',
    r4HostEn: 'How do I check every ReplicaSet revision in the cluster?',
    r4ExpertEn: 'Run kubectl get rs -A and verify DESIRED, CURRENT, and READY match.',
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
    r1HostZh:
      'Deployment 好用是好用，为什么部署 MySQL 主从或 Kafka 时大家总喊着要换 StatefulSet？',
    r1ExpertZh:
      '无状态 Web 像商场里的共享充电宝，坏一个随便换个随机编号的就行；但数据库像带固定座次和专属档案柜的高管——0 号是主库、1 号是从库，删掉 mysql-0 后重建出来必须依然叫 mysql-0，并重新接回它自己的那块磁盘。',
    r1HostEn:
      'Deployments are awesome—so why do folks insist on StatefulSet for MySQL or Kafka?',
    r1ExpertEn:
      'Stateless web Pods are interchangeable rental scooters; databases are executives with assigned offices and locked filing cabinets. Delete mysql-0 and StatefulSet recreates mysql-0 with the exact same ordinal identity and sticky disk.',
    r2HostZh: '我看 3D 图里洋红色的 StatefulSet 直接连着 Pod，中间竟然没有 ReplicaSet？',
    r2ExpertZh:
      '观察到位！StatefulSet 直接管理带固定序号的 Pod，不经过 ReplicaSet，这样才能精准维护每个序号的唯一身份与存储映射。',
    r2HostEn:
      'In 3D, the magenta StatefulSet links straight to Pods with no ReplicaSet in between?',
    r2ExpertEn:
      'Good eye! StatefulSet owns its ordinal Pods directly so it can preserve per-index identity and storage bindings.',
    r3HostZh: '诚实问一句：真实集群和当前浏览器模拟器里的 StatefulSet 行为完全一样吗？',
    r3ExpertZh:
      '必须透明说清边界：真实 K8s 默认按 OrderedReady 等 0 号 Ready 再起 1 号，还支持 volumeClaimTemplates 和 Headless DNS；当前模拟器提供轻量版，完整保留固定序号命名与同名自愈，但一次调谐会齐步补齐缺失序号，也不模拟 Headless DNS 解析。',
    r3HostEn:
      'Honest question: does StatefulSet in this browser simulator behave identically to real Kubernetes?',
    r3ExpertEn:
      'Let’s be transparent: real K8s defaults to OrderedReady startup, volumeClaimTemplates, and Headless DNS. Our lightweight simulator models stable ordinal naming and same-name self-healing, without sequential waits or Headless DNS.',
    r4HostZh: '怎么检查我们示例集群里的 mysql StatefulSet 和它的有序 Pod？',
    r4ExpertZh:
      '执行 kubectl get statefulsets -A，再去对照 mysql-0 和 mysql-1 的命名，一眼就能记住它的核心特质。',
    r4HostEn: 'How can I inspect our sample mysql StatefulSet and its ordinal Pods?',
    r4ExpertEn:
      'Run kubectl get statefulsets -A and verify the mysql-0 and mysql-1 Pod names.',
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
    r1HostZh:
      '我想在每台服务器上都跑一个 Fluent Bit 日志采集器，用 Deployment 把副本数写成节点数不就行了吗？',
    r1ExpertZh:
      '听起来像捷径，实际全是坑！第一，Scheduler 很可能把俩副本全塞进同一台机器；第二，明天新扩容 3 台服务器你还得手动改数字。DaemonSet 就像每层楼标配 1 个消防栓：不写副本数，新加一台合格节点自动补 1 个，节点下线自动清掉。',
    r1HostEn:
      'Why not just use a Deployment with replicas equal to my Node count for a Fluent Bit log agent?',
    r1ExpertEn:
      'Sounds clever until it bites you! First, the Scheduler might place two Pods on one Node; second, adding Nodes forces manual edits. DaemonSet is like one fire extinguisher per floor—no replica count, automatic coverage on every eligible Node.',
    r2HostZh: '那如果某台 GPU 节点打了污点，DaemonSet 还会强行往上放吗？',
    r2ExpertZh:
      '不会硬闯。它同样遵守 nodeSelector 和 Taint/Toleration，只有满足条件的节点才会获得专属 Pod。',
    r2HostEn: 'What if a GPU Node has a Taint—does DaemonSet force a Pod onto it anyway?',
    r2ExpertEn:
      'Nope! DaemonSet respects nodeSelector and Taint/Toleration, targeting only eligible Nodes.',
    r3HostZh: '既然它这么自动，我能再给 DaemonSet 挂一个 HPA 按流量扩缩容吗？',
    r3ExpertZh:
      '想得美，HPA 会直接拒绝！因为 DaemonSet 的目标永远是“每节点恰好 1 个”，副本数由节点数决定，不归流量指标管。',
    r3HostEn: 'Can I attach an HPA to autoscale a DaemonSet under heavy log traffic?',
    r3ExpertEn:
      'HPA will flat-out reject it! DaemonSet replica count is locked to eligible Nodes, not traffic metrics.',
    r4HostZh: '怎么验证当前集群里的 DaemonSet 确实每台节点各放了一个？',
    r4ExpertZh: '执行 kubectl get daemonsets -A，对比 DESIRED 和节点总数，瞬间一目了然。',
    r4HostEn: 'How can I verify our DaemonSet placed one Pod per Node?',
    r4ExpertEn:
      'Run kubectl get daemonsets -A and compare DESIRED against your Node count.',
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
    r1HostZh:
      '后端 Pod 动不动就重建换 IP，前端总不能每小时改一次配置文件吧，Service 怎么破局？',
    r1ExpertZh:
      '把 Service 想成餐厅的前台总机号码，或者食堂的分餐员：不管后厨厨师换了谁、站在哪个灶台，顾客永远只拨同一个稳定号码（ClusterIP + DNS 名称）。不同的是，Service 不认名字认标签，通过 spec.selector 动态把流量分发给所有健康的后端 Pod。',
    r1HostEn:
      'Backend Pods constantly change IPs—how does Service keep frontend apps from breaking every hour?',
    r1ExpertEn:
      'Picture a restaurant’s main phone number or a cafeteria attendant: cooks swap shifts behind the scenes, yet customers call one unchanging number (ClusterIP + DNS). Service matches healthy backend Pods purely via spec.selector labels.',
    r2HostZh: '等一下，这么说 Service 根本不管后端是 Deployment 还是裸 Pod？',
    r2ExpertZh:
      '完全不管！只要在同一个 Namespace 里、标签匹配且处于 Ready 状态，就会自动进入负载均衡池。看 3D 右侧紫色双锥：虚线代表逻辑选择，金黄色流动粒子代表模拟流量经 Endpoints 流向健康 Pod。',
    r2HostEn:
      'Wait—so Service doesn’t even care whether backends come from a Deployment or a standalone Pod?',
    r2ExpertEn:
      'Not one bit! Any Ready Pod in the same Namespace matching the selector joins the pool. Watch the purple octahedron in 3D: dashed lines show selection, golden particles show traffic.',
    r3HostZh: 'ClusterIP、NodePort 和 LoadBalancer 三种类型老记混，生产上怎么选？',
    r3ExpertZh:
      '集群内部微服务互调默认用 ClusterIP；测试或自建机房对外暴露可用 NodePort；公有云四层对外暴露用 LoadBalancer；如果几十个 Web 站要按域名和路径共享入口，就在 Service 前面再加一层 Ingress。',
    r3HostEn:
      'ClusterIP, NodePort, LoadBalancer—what’s the quick rule of thumb in production?',
    r3ExpertEn:
      'ClusterIP for internal calls, NodePort for quick node-port access, LoadBalancer for cloud L4 exposure, and add Ingress in front when routing HTTP hosts and paths.',
    r4HostZh: '现在来看一眼集群里的 Service 类型和端口映射吧！',
    r4ExpertZh: '执行 kubectl get svc -A，留意 TYPE、CLUSTER-IP 和 PORT(S) 三列。',
    r4HostEn: 'Let’s check the Service types and ports running right now.',
    r4ExpertEn: 'Run kubectl get svc -A and inspect TYPE, CLUSTER-IP, and PORT(S).',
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
    r1HostZh:
      '线上排查“Service 建好了却访问超时”，为什么老运维第一件事不是看 Service，而是查 Endpoints？',
    r1ExpertZh:
      '因为 Service 只是门牌号，Endpoints 才是实时更新的“今天真正在岗的员工电话本”！如果电话本是空的，拨总机当然打不通——九成是因为 selector 标签写错了一个字母，或者 Pod 还没通过 Readiness 检查。',
    r1HostEn:
      'When a Service times out in production, why do veteran engineers check Endpoints before anything else?',
    r1ExpertEn:
      'Because Service is just the front door while Endpoints is the live roster of who is actually on shift! An empty roster immediately points to a selector typo or unready Pods.',
    r2HostZh: '这个“电话本”需要我自己手写维护吗？',
    r2ExpertZh:
      '只要 Service 写了 selector，Endpoint Controller 就会自动生成同名 Endpoints 并实时增删 Pod IP。Pod 一不健康，3D 里那根流量连线立马断开。',
    r2HostEn: 'Do I have to maintain that Endpoints roster by hand?',
    r2ExpertEn:
      'Not when your Service has a selector—Endpoint Controller maintains a same-named Endpoints object automatically, dropping unhealthy Pods right away.',
    r3HostZh: '听说新版 Kubernetes 都在推 EndpointSlice，Endpoints 是不是要被淘汰了？',
    r3ExpertZh:
      '问到点子上了！大集群里一个 Service 背后挂几千个 Pod 时，每次变动广播一整张巨型电话本太费带宽，EndpointSlice 把它按每片约 100 个地址拆开。本模拟器用 Endpoints 直观演示原理，核心思想完全一脉相承。',
    r3HostEn: 'I heard modern clusters prefer EndpointSlice—why the change?',
    r3ExpertEn:
      'Great question! With thousands of Pods behind one Service, broadcasting one giant Endpoints object floods the network. EndpointSlice shards them into ~100-endpoint chunks. Our simulator uses Endpoints to keep the core concept crystal clear.',
    r4HostZh: '来核对一下我们集群里 learning-web 的后端电话本是不是满员在岗？',
    r4ExpertZh:
      '执行 kubectl get endpoints -A，只要 ENDPOINTS 列不是 <none>，说明后端 Pod 已经成功接轨。',
    r4HostEn: 'Let’s verify learning-web’s Endpoints roster isn’t empty.',
    r4ExpertEn:
      'Run kubectl get endpoints -A—anything other than <none> confirms live backend Pods are hooked up.',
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
    r1HostZh:
      '公司有 20 个 Web 应用，难道要买 20 个公网 LoadBalancer IP 吗？钱包可受不了！',
    r1ExpertZh:
      '这时候就该请出商场总大门指示牌——Ingress！它共用一个对外入口，按访问的域名（host）和 URL 路径（path）把 HTTP/HTTPS 请求分发到集群里不同的 Service，既省钱又方便统一挂 TLS 证书。',
    r1HostEn: 'With 20 web apps, do we really have to pay for 20 cloud LoadBalancer IPs?',
    r1ExpertEn:
      'That’s what Ingress saves you from! Like a shopping mall directory at one main entrance, it routes HTTP/HTTPS traffic by host and path to distinct Services while centralizing TLS.',
    r2HostZh: '等一下，我只要提交一份 Ingress YAML，流量是不是马上就能自动转发了？',
    r2ExpertZh:
      '慢着！这可是经典大坑：Ingress 本身只是一张“路由规则纸条”，集群里必须装着真正的 Ingress Controller（比如 NGINX Ingress 或 Traefik）去读纸条并配置反向代理，否则写得再漂亮也不会生效。',
    r2HostEn:
      'Wait—the moment I apply an Ingress YAML, does traffic automatically start routing?',
    r2ExpertEn:
      'Hold on—classic trap! An Ingress object is just a rule sheet. Without an Ingress Controller like NGINX or Traefik running in the cluster to enforce it, nothing routes.',
    r3HostZh: '那在我们这个纯前端模拟器里，Ingress 能真转发浏览器请求吗？',
    r3ExpertZh:
      '坦白说：不能。我们的模拟 Ingress Controller 只做静态校验（检查 rules 和 defaultBackend 引用的 Service 存不存在，缺了就 3D 标红并在 Events 报警）和拓扑展示，不做真实七层代理或 TLS 终止。',
    r3HostEn: 'Does Ingress in this browser lab actually proxy live HTTP traffic?',
    r3ExpertEn:
      'Transparently: no. Our simulated Ingress Controller validates that referenced backend Services exist—flashing red in 3D if missing—without running a real L7 proxy or TLS termination.',
    r4HostZh: '怎么查看当前 Ingress 的域名、路径规则和后端校验状态？',
    r4ExpertZh:
      '敲 kubectl describe ingress learning-web-ingress -n learning-lab，规则与后端健康状况一目了然。',
    r4HostEn: 'How can I inspect our Ingress rules and backend validation status?',
    r4ExpertEn:
      'Run kubectl describe ingress learning-web-ingress -n learning-lab to inspect hosts, paths, and backend status.',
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
    r1HostZh:
      '同一份镜像要上开发、测试、生产三套环境，难道每次改个日志级别都要重新打 Docker 镜像？',
    r1ExpertZh:
      '当然不用！ConfigMap 就像游戏机的外插配置卡带：程序本体镜像一份通用，环境参数全抽离到 ConfigMap 里，Pod 通过环境变量或 Volume 文件挂进去即可。',
    r1HostEn:
      'Do I really have to rebuild my container image every time a log level changes between staging and prod?',
    r1ExpertEn:
      'Never! ConfigMap is like a swappable settings cartridge: keep one immutable image and inject environment-specific settings via env vars or mounted volumes.',
    r2HostZh: '那我在线改了 ConfigMap，正在跑着的 Pod 会秒级自动生效吗？',
    r2ExpertZh:
      '看你怎么挂的！如果是环境变量（env/envFrom），容器启动时就焊死了，必须重建 Pod 才生效；如果是普通 Volume 挂载（非 subPath），Kubelet 会周期同步更新文件，但应用代码本身也得支持热重载。',
    r2HostEn:
      'When I update a ConfigMap live, do running Pods pick up the new value immediately?',
    r2ExpertEn:
      'Depends on how it’s wired! Env vars are frozen at startup until Pod restart. Normal Volume mounts (without subPath) sync periodically via Kubelet, though your app still has to reload the file.',
    r3HostZh: '图省事，把数据库密码顺手塞进 ConfigMap 行不行？',
    r3ExpertZh:
      '绝对不行！ConfigMap 是明文公开的普通便签，密码、Token、私钥必须放进 Secret，并配好最小权限 RBAC 和静态加密。',
    r3HostEn: 'Can I be lazy and toss a database password into a ConfigMap?',
    r3ExpertEn:
      'Hard no! ConfigMaps are plain sticky notes. Passwords, tokens, and keys belong in Secrets with RBAC and encryption at rest.',
    r4HostZh: '来看看集群里目前挂载了哪些 ConfigMap？',
    r4ExpertZh:
      '执行 kubectl get configmaps -A，注意 Pod 只能直接引用同一 Namespace 下的 ConfigMap。',
    r4HostEn: 'Let’s inspect the ConfigMaps in our cluster right now.',
    r4ExpertEn:
      'Run kubectl get configmaps -A—and remember Pods can only reference ConfigMaps in their own Namespace.',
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
    r1HostZh:
      '我看 Secret YAML 里的 data 是一串看不懂的字符，是不是 Kubernetes 已经帮我强加密了？',
    r1ExpertZh:
      '醒醒，那只是 Base64 编码！就好比把密码装在透明塑料袋里，任何人跑一句 base64 -d 一秒还原。Secret 真正的安全优势在于：能单独配置更严格的 RBAC 权限、挂载到 Pod 时走内存 tmpfs 不落盘，并由管理员开启 etcd 静态加密。',
    r1HostEn:
      'The data inside Secret YAML looks scrambled—so Kubernetes encrypted it for me, right?',
    r1ExpertEn:
      'Wake-up call: that’s just Base64 encoding—like putting a password in a clear ziplock bag! Secret’s real protection comes from dedicated RBAC, in-memory tmpfs mounts, and etcd encryption at rest.',
    r2HostZh: '那团队协作时，能把 Secret YAML 提交到 Git 仓库统一管理吗？',
    r2ExpertZh:
      '千万别把明文或 Base64 的 Secret 直接推到 Git！生产里大家常用 Sealed Secrets、SOPS 或 External Secrets Operator，从 Vault 或云 KMS 动态同步进集群。',
    r2HostEn: 'So should we never commit raw Secret YAML into Git?',
    r2ExpertEn:
      'Never! Production teams use Sealed Secrets, SOPS, or External Secrets Operator pulling from Vault or cloud KMS.',
    r3HostZh:
      '3D 底部那颗玫红色三棱柱就是 Secret，如果 Pod 引用了不存在的 Secret 会怎样？',
    r3ExpertZh:
      'Pod 会卡在 ContainerCreating 死活起不来，describe pod 的 Events 里会清清楚楚提示 secret not found。',
    r3HostEn: 'What happens if a Pod tries to mount a Secret that doesn’t exist yet?',
    r3ExpertEn:
      'It stalls in ContainerCreating, and kubectl describe pod calls out the missing Secret right in Events.',
    r4HostZh: '来查查看集群里有哪些 Secret 及其类型？',
    r4ExpertZh:
      '执行 kubectl get secrets -A，可以看到 Opaque、TLS 等类型和条目数，记住默认不会直接打印出密钥明文。',
    r4HostEn: 'Let’s list the Secrets and their types in the cluster.',
    r4ExpertEn:
      'Run kubectl get secrets -A to see types like Opaque and data counts without exposing values.',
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
    r1HostZh:
      '容器一重启，里面写的文件全蒸发了，PersistentVolume 是怎么让数据活得比 Pod 更久的？',
    r1ExpertZh:
      '把 PV 想成大厦地下室的独立储物间：租户（Pod）搬走或换人，储物间和里面的箱子纹丝不动。PV 是集群级供给资源，生命周期完全独立于 Pod，底层对接云盘、NFS 或分布式存储。',
    r1HostEn:
      'Container files vanish on restart—how does a PersistentVolume keep data alive longer than a Pod?',
    r1ExpertEn:
      'Think of a PV as a storage locker in the basement: tenants (Pods) come and go, but the locker stays put. PVs are cluster-scoped storage supply with lifecycles completely independent of Pods.',
    r2HostZh: '那业务开发每次部署应用，都要自己去定义底层的 PV 吗？',
    r2ExpertZh:
      '不需要！管理员或 StorageClass 负责“供房”（PV），开发者只管填“租房申请单”（PVC）。一旦 StorageClass、访问模式和容量达标，控制器自动一对一绑定（Bound）。',
    r2HostEn: 'Do app developers need to create a PV every time they deploy an app?',
    r2ExpertEn:
      'Nope! Admins or StorageClasses supply PVs; developers only file a PVC claim, and the controller binds them 1-to-1.',
    r3HostZh: '要是哪天手抖把 PVC 删掉了，PV 里存着的核心数据会瞬间清空吗？',
    r3ExpertZh:
      '全看 ReclaimPolicy（回收策略）！Delete 会联动销毁底层云盘，Retain 则保留数据等你人工抢救。记住：生产数据库存储卷千万配成 Retain！',
    r3HostEn:
      'If someone accidentally deletes the PVC, is the data inside the PV wiped instantly?',
    r3ExpertEn:
      'Depends on reclaimPolicy! Delete wipes the backing disk, whereas Retain preserves data for recovery. Always use Retain for critical databases.',
    r4HostZh: '来瞧瞧集群里有哪些可用的 PV 以及绑定情况？',
    r4ExpertZh:
      '敲一条 kubectl get pv（不用加 -n，因为 PV 是集群级资源），就能看到容量、访问模式和 Bound 状态。',
    r4HostEn: 'How do I check available and bound PVs across the cluster?',
    r4ExpertEn: 'Run kubectl get pv—no -n flag needed since PVs are cluster-scoped.',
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
    r1HostZh: '为什么不能让 Pod 直接挂 PV，非要在中间多插一张叫 PVC 的申请单？',
    r1ExpertZh:
      '为了解耦！就像你在公司提“我要一台 16G 内存笔记本”的申领单（PVC），不用关心 IT 是从戴尔还是联想仓库调货（PV）。这样同一份应用 YAML 搬到 AWS、阿里云或自建机房都不用改底层磁盘代码。',
    r1HostEn:
      'Why not let a Pod mount a PV directly instead of adding a PVC claim in the middle?',
    r1ExpertEn:
      'Decoupling! A PVC is your IT request saying "I need 2Gi of storage" without caring if it’s EBS, Ceph, or NFS—so your app manifest stays portable across clouds.',
    r2HostZh:
      '可我建的 PVC 老是卡在 Pending，连带着挂载它的 Pod 也启动不了，常见凶手是谁？',
    r2ExpertZh:
      '核对三件套：storageClassName 名字拼对了吗？accessModes 对得上吗？申请容量是不是超过了所有空闲 PV 的上限？三项只要缺一项，PVC 就会一直亮着琥珀色 Pending 灯。',
    r2HostEn: 'Why do PVCs keep getting stuck in Pending and blocking my Pod?',
    r2ExpertEn:
      'Check the big three: storageClassName, accessModes, and requested capacity vs available PVs. Any single mismatch leaves the PVC stuck Pending.',
    r3HostZh: '两个不同 Namespace 里的 Pod 能不能省事共用同一张 PVC？',
    r3ExpertZh:
      '不行！PVC 是命名空间级资源，只能被同一 Namespace 里的 Pod 挂载；而且如果是 ReadWriteOnce（RWO）块存储，跨节点的多个 Pod 也不能同时读写同一块卷。',
    r3HostEn: 'Can Pods in two different Namespaces share one PVC to save space?',
    r3ExpertEn:
      'No—PVCs are namespaced, and ReadWriteOnce (RWO) volumes can’t be mounted read-write across multiple Nodes at once.',
    r4HostZh: '来检查一下示例集群里的 learning-data PVC 绑好没有？',
    r4ExpertZh:
      '运行 kubectl get pvc -A，看到 STATUS 是 Bound 且 VOLUME 指向 learning-data-pv 就大功告成了！',
    r4HostEn: 'Let’s verify whether our learning-data PVC is Bound.',
    r4ExpertEn: 'Run kubectl get pvc -A and confirm STATUS is Bound to learning-data-pv.',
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
    r1HostZh: '我写了个一次性数据清洗脚本，直接放进 Deployment 跑完自动退出不行吗？',
    r1ExpertZh:
      '千万别！Deployment 是个强迫症老板，你脚本刚干完活正常退出，它以为你摸鱼挂了，立马把你无限重启！批处理任务应该交给 Job：像请搬家公司，搬完指定次数（completions）验收合格就收工，绝不反复返工。',
    r1HostEn:
      'Can I drop a one-off data migration script into a Deployment and let it exit when done?',
    r1ExpertEn:
      'Disaster waiting to happen! Deployment expects containers to run forever and will restart your finished script endlessly. Job is like hiring movers: finish the target completions, exit Succeeded, and stop.',
    r2HostZh: '那 completions 和 parallelism 这两个数字怎么配合？',
    r2ExpertZh:
      'completions 是总共要成功干完几趟活，parallelism 是同时最多派几个工人一起干。比如 completions=4、parallelism=2，Job 就会两两并发、分批搞定全部 4 趟。',
    r2HostEn: 'How do completions and parallelism work together?',
    r2ExpertEn:
      'Completions is total successful runs needed; parallelism caps how many Pods run simultaneously. With completions=4 and parallelism=2, it processes two at a time until four succeed.',
    r3HostZh: '万一脚本本身有 Bug 每次都报错退出，Job 会把整个集群塞满尸体 Pod 吗？',
    r3ExpertZh:
      '不会！它有 backoffLimit 最大重试次数安全阀，撞线就停手并把 Job 标为 Failed（BackoffLimitExceeded）。另外记得把 restartPolicy 设为 OnFailure 或 Never，千万不能是 Always。',
    r3HostEn:
      'What if my script has a bug and crashes every time—will Job retry forever?',
    r3ExpertEn:
      'No—backoffLimit acts as a circuit breaker and marks the Job Failed once exhausted. Also remember to set restartPolicy to Never or OnFailure, never Always.',
    r4HostZh: '来看看我们集群里的 initial-data-check 批处理任务跑完没？',
    r4ExpertZh:
      '执行 kubectl get jobs -A，看 COMPLETIONS 列是否已经达到目标值（比如 2/2）。',
    r4HostEn: 'Let’s check if our initial-data-check Job has finished.',
    r4ExpertEn: 'Run kubectl get jobs -A and verify COMPLETIONS hit its target like 2/2.',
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
    r1HostZh: '每天凌晨 3 点备份数据库，CronJob 是直接按点创建 Pod，还是先创 Job？',
    r1ExpertZh:
      '它像一位自带闹钟的项目经理：闹钟一响就派发一张 Job 任务单，具体怎么重试、怎么算完成全交给 Job 去管。所以 3D 里你能看到清晰的 CronJob → Job → Pod 三级所有权链条。',
    r1HostEn:
      'For nightly 3 AM backups, does CronJob spawn Pods directly or create a Job first?',
    r1ExpertEn:
      'Like a manager with an alarm clock, CronJob creates a Job on schedule and lets Job handle retries and completions—forming a clean CronJob → Job → Pod ownership chain.',
    r2HostZh:
      '如果上一个定时任务卡慢了还没跑完，下一轮闹钟又响了，会不会堆出一堆重复任务？',
    r2ExpertZh:
      '这就靠 concurrencyPolicy 把关！Allow 允许并排跑，Forbid 直接跳过本次避免撞车，Replace 则果断掐掉旧的跑新的。维护窗口期还能把 suspend 设为 true 一键静音。',
    r2HostEn:
      'What if the previous run is still crawling along when the next schedule fires?',
    r2ExpertEn:
      'Control overlaps with concurrencyPolicy: Allow runs concurrently, Forbid skips the new one, and Replace cancels the old one. Plus suspend: true pauses everything without deleting the YAML.',
    r3HostZh: '上线新 CronJob 前我不想苦等半夜 3 点，怎么马上手动测一次？',
    r3ExpertZh:
      '老手秘籍：kubectl create job test-run --from=cronjob/<名字>！它立刻借用 CronJob 的模板拉起一个临时 Job，几秒钟就能验收逻辑。',
    r3HostEn:
      'How do I test a brand-new CronJob right now without staying up until 3 AM?',
    r3ExpertEn:
      'Pro trick: run kubectl create job test-run --from=cronjob/<name> to spin up an immediate one-off Job from that CronJob template.',
    r4HostZh: '来看一看示例集群里 periodic-report 的定时计划吧！',
    r4ExpertZh:
      '执行 kubectl get cronjobs -A，核对 SCHEDULE 表达式、SUSPEND 状态和当前 ACTIVE 任务数。',
    r4HostEn: 'Let’s inspect the periodic-report CronJob schedule in our cluster.',
    r4ExpertEn:
      'Run kubectl get cronjobs -A to check its SCHEDULE, SUSPEND flag, and ACTIVE count.',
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
    r1HostZh:
      '大促秒杀流量暴涨 5 倍，凌晨又跌回谷底，HPA 是怎么帮运维免去半夜起床手动扩容的？',
    r1ExpertZh:
      '把 HPA 想成超市的智能收银台经理：看见排队人数（CPU/内存/RPS 指标）冲破阈值，马上加开收银通道，客流散去再关掉多余窗口省电。核心公式很直白：期望副本数 = ceil(当前副本数 × 当前指标 / 目标指标)，并死死卡在 minReplicas 和 maxReplicas 之间。',
    r1HostEn:
      'During flash sales and quiet nights, how does HPA save engineers from 3 AM manual scaling?',
    r1ExpertEn:
      'Picture a smart supermarket manager opening extra checkout lanes when queues spike and closing them when traffic fades. Formula: desiredReplicas = ceil(currentReplicas * currentMetric / targetMetric), clamped between minReplicas and maxReplicas.',
    r2HostZh: '很多人配完 HPA 却发现 TARGETS 一栏老显示 <unknown>，最常见漏了什么？',
    r2ExpertZh:
      '九成是因为目标容器没写 resources.requests.cpu！没填分母（requests），HPA 根本没法算出“当前 CPU 利用率百分比”。',
    r2HostEn: 'Why do so many people configure HPA only to see <unknown> under TARGETS?',
    r2ExpertEn:
      'Nine times out of ten they forgot resources.requests.cpu on the container! Without a denominator, HPA cannot calculate utilization percentage.',
    r3HostZh: '万一流量偶尔抖了一下，HPA 会不会神经质地一秒扩容、下一秒又缩容（抖动）？',
    r3ExpertZh:
      '不会！它自带 10% 容忍死区和缩容稳定窗口（stabilizationWindowSeconds），宁可快扩慢缩。顺便透明说明：本模拟器用可控 Metrics Simulator 驱动 HPA，并把冷却窗口压缩到秒级，方便你亲眼复现完整伸缩过程。',
    r3HostEn: 'What if traffic blips for a second—does HPA flap wildly up and down?',
    r3ExpertEn:
      'No! It uses a 10% tolerance deadband plus scale-down stabilization windows—scale up fast, scale down cautiously. In our lab, deterministic Metrics Simulator profiles and second-scale windows make the whole loop easy to observe.',
    r4HostZh: '怎么查看当前 HPA 规则和可控指标的实时联动？',
    r4ExpertZh:
      '执行 kubectl get hpa -A 和 kubectl top pods -A，还可以去 Deployment 详情的负载模拟面板拉高 CPU，亲眼看 3D Pod 阵列动态扩容！',
    r4HostEn: 'How can I inspect HPA and watch live autoscaling in action?',
    r4ExpertEn:
      'Run kubectl get hpa -A and kubectl top pods -A—then spike CPU in the Metrics Simulator to watch 3D Pods scale live!',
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
      id: `${baseId}-1-q1`,
      speaker: 'ken',
      phase: 'question',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.r1HostZh,
      en: spec.r1HostEn,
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
      id: `${baseId}-2-a1`,
      speaker: 'alex',
      phase: 'principle',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.r1ExpertZh,
      en: spec.r1ExpertEn,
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
      id: `${baseId}-3-q2`,
      speaker: 'ken',
      phase: 'scenario',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.r2HostZh,
      en: spec.r2HostEn,
      highlightComponents: [spec.id, ...spec.relatedComponents.slice(0, 2)],
      cameraTarget: spec.cameraTarget,
    },
    {
      id: `${baseId}-4-a2`,
      speaker: 'alex',
      phase: 'demo',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.r2ExpertZh,
      en: spec.r2ExpertEn,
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
      id: `${baseId}-5-q3`,
      speaker: 'ken',
      phase: 'followup',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.r3HostZh,
      en: spec.r3HostEn,
      highlightComponents: [spec.id],
      cameraTarget: spec.cameraTarget,
    },
    {
      id: `${baseId}-6-a3`,
      speaker: 'alex',
      phase: 'deep-dive',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.r3ExpertZh,
      en: spec.r3ExpertEn,
      highlightComponents: [spec.id, ...spec.relatedComponents],
      cameraTarget: spec.cameraTarget,
    },
    {
      id: `${baseId}-7-q4`,
      speaker: 'ken',
      phase: 'practice',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.r4HostZh,
      en: spec.r4HostEn,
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
      id: `${baseId}-8-a4`,
      speaker: 'alex',
      phase: 'summary',
      topic: spec.nameZh,
      topicEn: spec.name,
      zh: spec.r4ExpertZh,
      en: spec.r4ExpertEn,
      highlightComponents: [spec.id],
      cameraTarget: spec.cameraTarget,
    },
  ]

  return {
    id: baseId,
    refId: spec.id,
    category: 'cluster',
    title: spec.nameZh,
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
 * Full guided 3D cluster tour combining all 25 components sequentially in strict Ken->Alex Q&A pairs.
 */
export const FULL_CLUSTER_GUIDED_TOUR_SCRIPT: TeachingScript = {
  id: 'cluster-full-guided-tour',
  refId: 'full-cluster',
  category: 'cluster',
  title: 'Kubernetes 25 大核心组件全景 3D 播客巡游',
  titleEn: 'Complete 25-Component 3D Kubernetes Podcast Tour',
  summary:
    '由好奇主持人 Ken 与风趣专家 Alex 带领，用生动类比和真实机制逐一拆解 3D 集群全部 25 个核心组件。',
  summaryEn:
    'Curious host Ken and witty expert Alex walk through all 25 3D Kubernetes components with analogies and real mechanics.',
  simulationScopeNoteZh:
    '控制平面代理（API Server / etcd / Scheduler / Controller Manager / Kubelet / kube-proxy / Container Runtime）以架构教学模型展示；工作负载与网络存储由浏览器虚拟集群实时驱动。',
  simulationScopeNoteEn:
    'Control-plane and node daemons are teaching models while workload/network/storage resources reflect live virtual cluster state.',
  steps: CLUSTER_COMPONENT_SPECS.flatMap((spec) => {
    const script = CLUSTER_COMPONENT_SCRIPTS[spec.id]
    // 2 tight Q&A pairs (4 steps = two 4-line podcast groups) per component
    return [script.steps[0], script.steps[1], script.steps[4], script.steps[5]]
  }),
}
