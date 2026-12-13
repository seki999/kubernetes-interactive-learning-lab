import { COURSES } from '@/data/courses/courses'
import { FAULTS } from '@/data/faults/faults'
import { LABS } from '@/data/labs/labs'
import type { Course } from '@/types/course'
import type {
  RichQuizQuestion,
  TeachingAnimationType,
  TeachingScript,
  TeachingStep,
} from '@/teaching/types'

export interface CourseEnrichmentMeta {
  titleEn: string
  components3d: string[]
  animationType: TeachingAnimationType
  relatedYamlId?: string
  relatedTraceId?: string
  relatedFaultId?: string
  relatedLabId?: string
  scenarioZh: string
  scenarioEn: string
  kenQuestionZh: string
  kenQuestionEn: string
  kenFollowupZh: string
  kenFollowupEn: string
  extraQuiz: RichQuizQuestion[]
}

const COURSE_META_MAP: Record<string, CourseEnrichmentMeta> = {
  'what-is-kubernetes': {
    titleEn: 'What Is Kubernetes',
    components3d: ['api-server', 'worker-node', 'pod', 'deployment'],
    animationType: 'focus',
    relatedYamlId: 'yaml-complete-cluster',
    relatedTraceId: 'pod-create-schedule',
    relatedLabId: 'create-first-pod',
    scenarioZh:
      '电商团队从 3 个 Docker 容器扩张到 300 个微服务实例，手动 SSH 重启和改 Nginx 负载均衡已经彻底崩溃，这时就需要容器编排平台 Kubernetes。',
    scenarioEn:
      'An engineering team scaling from 3 Docker containers to 300 microservices hits operational collapse with manual SSH restarts—that is why Kubernetes exists.',
    kenQuestionZh:
      'Alex，我们已经在用 Docker Compose 了，为什么公司还要引入看起来更复杂的 Kubernetes？',
    kenQuestionEn:
      'Alex, we already use Docker Compose—why adopt Kubernetes when it looks more complex?',
    kenFollowupZh: '这么说 Kubernetes 不是取代 Docker，而是站在多机集群层面编排容器？',
    kenFollowupEn:
      'So Kubernetes does not replace Docker; it orchestrates containers across a fleet of machines?',
    extraQuiz: [
      {
        id: 'c1-bool',
        type: 'boolean',
        topic: 'Kubernetes 定位',
        questionZh:
          '判断：Kubernetes 与容器镜像打包工具（如 Docker）是互斥替代关系，使用 Kubernetes 后就不再需要容器镜像。',
        questionEn:
          'True or False: Kubernetes replaces container images so you no longer build OCI images.',
        options: ['正确', '错误'],
        correctIndex: 1,
        explanationZh:
          '错误。Kubernetes 编排的对象正是符合 OCI 标准的容器镜像，二者分工互补。',
        explanationEn:
          'False. Kubernetes orchestrates OCI container images; they complement each other.',
      },
      {
        id: 'c1-cmd',
        type: 'command',
        topic: '基础探测命令',
        questionZh: '请输入一条查看集群所有工作节点的 kubectl 命令：',
        questionEn: 'Enter a kubectl command to list all cluster Nodes:',
        acceptedCommands: ['kubectl get nodes', 'kubectl get node', 'kubectl get no'],
        explanationZh:
          'kubectl get nodes（或简写 get no）用于列出集群中所有 Node 及其状态。',
        explanationEn:
          'kubectl get nodes (or get no) lists all cluster Nodes and statuses.',
      },
    ],
  },
  'kubernetes-architecture': {
    titleEn: 'Kubernetes Architecture',
    components3d: ['api-server', 'etcd', 'scheduler', 'controller-manager', 'kubelet'],
    animationType: 'api-sync',
    relatedYamlId: 'yaml-complete-cluster',
    relatedTraceId: 'pod-create-schedule',
    relatedFaultId: 'stop-node',
    scenarioZh:
      '一次普通的 kubectl apply 背后，实际上由控制平面和工作节点上的多个独立守护进程围绕 API Server 接力完成。',
    scenarioEn:
      'Behind a single kubectl apply, independent control-plane and worker-node daemons coordinate exclusively through the API Server.',
    kenQuestionZh:
      '控制平面里这么多组件，到底谁负责存数据，谁负责决定调度，谁又负责真正拉起容器？',
    kenQuestionEn:
      'Among all those control-plane components, which one stores state, which schedules Pods, and which actually starts containers?',
    kenFollowupZh: '也就是说所有组件都不直接互相私聊，全都只认 API Server 这一个中心？',
    kenFollowupEn:
      'So components never talk directly behind the scenes—everything goes through API Server?',
    extraQuiz: [
      {
        id: 'c2-rel',
        type: 'component-relation',
        topic: '控制平面协作',
        questionZh: '在 Kubernetes 架构中，唯一可以直接读写 etcd 的核心组件是哪一个？',
        questionEn:
          'Which core component is the only one allowed to read and write etcd directly?',
        options: ['kube-scheduler', 'kube-apiserver', 'kubelet', 'kube-proxy'],
        correctIndex: 1,
        explanationZh:
          '只有 API Server 直接访问 etcd，统一执行校验、并发控制与 Watch 事件广播。',
        explanationEn: 'Only kube-apiserver communicates directly with etcd.',
      },
      {
        id: 'c2-multi',
        type: 'multiple',
        topic: '控制平面组成',
        questionZh: '以下哪些属于控制平面（Control Plane）的核心组件？（多选）',
        questionEn: 'Which components belong to the Control Plane? (Select all)',
        options: ['API Server', 'etcd', 'Scheduler', 'kube-proxy'],
        correctIndices: [0, 1, 2],
        explanationZh:
          'API Server、etcd、Scheduler 和 Controller Manager 属于控制平面；kube-proxy 运行在每个 Worker Node 上。',
        explanationEn:
          'API Server, etcd, and Scheduler are Control Plane; kube-proxy runs on Worker Nodes.',
      },
    ],
  },
  'control-plane-and-nodes': {
    titleEn: 'Control Plane and Worker Nodes',
    components3d: [
      'api-server',
      'worker-node',
      'kubelet',
      'kube-proxy',
      'container-runtime',
    ],
    animationType: 'api-sync',
    relatedYamlId: 'yaml-node',
    relatedTraceId: 'node-failure',
    relatedFaultId: 'stop-node',
    scenarioZh:
      '规划生产集群拓扑时，把控制平面（大脑）和工作节点（肌肉）分离部署，既能保护控制面稳定，又方便按业务负载横向扩容工作节点。',
    scenarioEn:
      'Separating Control Plane (brain) from Worker Nodes (muscle) keeps orchestration stable while allowing effortless compute scaling.',
    kenQuestionZh:
      '如果一台 Worker Node 突然硬件宕机了，控制平面怎么发现并处理上面的业务？',
    kenQuestionEn:
      'If a Worker Node crashes abruptly, how does the Control Plane detect it and rescue workloads?',
    kenFollowupZh: '那平时维护节点之前，我应该先 cordon 还是直接关机？',
    kenFollowupEn:
      'Before planned maintenance, should I cordon/drain first instead of powering off?',
    extraQuiz: [
      {
        id: 'c3-fault',
        type: 'fault-analysis',
        topic: '节点状态排障',
        questionZh:
          '某台 Worker Node 长时间失联变为 NotReady，最先察觉心跳超时并触发驱逐流程的是？',
        questionEn:
          'When a Worker Node loses heartbeats and goes NotReady, what detects it and triggers eviction?',
        options: ['Node Controller', 'Ingress Controller', 'ConfigMap', 'kube-proxy'],
        correctIndex: 0,
        explanationZh:
          'Node Controller 监控 Kubelet 心跳超时后标记 Node NotReady 并启动 Pod 驱逐与重建。',
        explanationEn:
          'Node Controller watches Kubelet heartbeats, marks NotReady, and triggers eviction.',
      },
    ],
  },
  'pod-basics': {
    titleEn: 'Pod Basics',
    components3d: ['pod', 'container', 'worker-node', 'kubelet'],
    animationType: 'create',
    relatedYamlId: 'yaml-pod',
    relatedTraceId: 'pod-create-schedule',
    relatedLabId: 'create-first-pod',
    relatedFaultId: 'delete-pod',
    scenarioZh:
      '你想快速在集群里起一个调试工具容器或单实例 Web 容器，最小的可调度对象就是 Pod。',
    scenarioEn:
      'Whether running a diagnostic toolbox or an app instance, Pod is the atomic deployable unit in Kubernetes.',
    kenQuestionZh: '一个 Pod 里放两个容器时，它们之间通过什么地址通信？端口能冲突吗？',
    kenQuestionEn:
      'When two containers share one Pod, how do they talk and can they bind the same port?',
    kenFollowupZh: '既然 Pod 重建会换 IP，我们平时直接裸建 Pod 有什么风险？',
    kenFollowupEn:
      'Since recreated Pods get new IPs, what is the risk of creating standalone Pods?',
    extraQuiz: [
      {
        id: 'c4-yaml',
        type: 'yaml-fill',
        topic: 'Pod YAML 结构',
        questionZh: '补全下面最小 Pod 清单中的两个必填字段：',
        questionEn: 'Fill in the two required values for this minimal Pod manifest:',
        yamlTemplate: `apiVersion: ___\nkind: Pod\nmetadata:\n  name: demo\nspec:\n  containers:\n    - name: web\n      image: ___`,
        expectedFillValues: ['v1', 'nginx:1.27'],
        explanationZh:
          'Pod 属于核心 API 组 v1，且容器必须声明有效镜像（如 nginx:1.27）。',
        explanationEn:
          'Pod uses apiVersion v1 and a valid container image such as nginx:1.27.',
      },
    ],
  },
  'deployment-and-replicaset': {
    titleEn: 'Deployment and ReplicaSet',
    components3d: ['deployment', 'replicaset', 'pod', 'controller-manager'],
    animationType: 'rolling-update',
    relatedYamlId: 'yaml-deployment',
    relatedTraceId: 'deployment-create',
    relatedLabId: 'create-deployment',
    relatedFaultId: 'deployment-update-failure',
    scenarioZh:
      '线上 Web 服务需要常驻 3 个副本，挂了自动补、发版不中断、出错秒回滚，这正是 Deployment + ReplicaSet 的核心价值。',
    scenarioEn:
      'Production web apps need 3 always-on replicas, self-healing, zero-downtime releases, and instant rollback—delivered by Deployment + ReplicaSet.',
    kenQuestionZh: '为什么 Deployment 不直接管理 Pod，非要在中间夹一层 ReplicaSet？',
    kenQuestionEn:
      'Why does Deployment sit above ReplicaSet instead of managing Pods directly?',
    kenFollowupZh: '那扩缩容时我是改 Deployment 的 replicas 还是去改 ReplicaSet？',
    kenFollowupEn:
      'Should I scale the Deployment or edit the underlying ReplicaSet directly?',
    extraQuiz: [
      {
        id: 'c5-cmd',
        type: 'command',
        topic: '扩容命令',
        questionZh: '请输入将 default 命名空间下的 web Deployment 扩容到 3 副本的命令：',
        questionEn: 'Enter the command to scale deployment web to 3 replicas:',
        acceptedCommands: [
          'kubectl scale deployment web --replicas=3',
          'kubectl scale deploy web --replicas=3',
          'kubectl scale deployment/web --replicas=3',
        ],
        explanationZh:
          '始终通过操作 Deployment（kubectl scale deployment web --replicas=3）来调整副本数。',
        explanationEn:
          'Always scale the Deployment directly so controllers reconcile ReplicaSets cleanly.',
      },
    ],
  },
  'service-basics': {
    titleEn: 'Service Basics',
    components3d: ['service', 'endpoints', 'pod', 'kube-proxy'],
    animationType: 'traffic-flow',
    relatedYamlId: 'yaml-service',
    relatedTraceId: 'service-select-pods',
    relatedLabId: 'create-service',
    relatedFaultId: 'service-selector-mismatch',
    scenarioZh:
      '前端服务需要稳定调用后端 API，但后端 Pod 随时会滚动替换更换 IP，Service 为这组动态 Pod 提供了恒定入口。',
    scenarioEn:
      'Frontend tiers need a stable endpoint while backend Pods constantly churn IPs—Service abstracts that volatility.',
    kenQuestionZh: 'Service 怎么知道当前哪些 Pod 健康可以接流量，哪些刚挂了不能发请求？',
    kenQuestionEn:
      'How does Service know which Pods are healthy to receive traffic and which are failing?',
    kenFollowupZh: '排查 Service 访问不通时，第一步最该看什么？',
    kenFollowupEn: 'When a Service is unreachable, what should I inspect first?',
    extraQuiz: [
      {
        id: 'c6-fault',
        type: 'fault-analysis',
        topic: 'Service 排障',
        questionZh:
          '执行 kubectl get endpoints web 发现地址列表为空，最常见的原因是什么？',
        questionEn:
          'If kubectl get endpoints web shows no addresses, what is the most likely cause?',
        options: [
          'Service 的 selector 与后端 Pod 标签不匹配，或 Pod 尚未 Ready',
          'Node 硬盘已满',
          'Secret 未做 Base64 编码',
          'CronJob 被暂停',
        ],
        correctIndex: 0,
        explanationZh:
          'Endpoints 为空通常意味着 selector 标签拼错，或者匹配的 Pod 未通过就绪检查。',
        explanationEn:
          'Empty Endpoints typically means selector mismatch or no Ready Pods.',
      },
    ],
  },
  ingress: {
    titleEn: 'Ingress L7 Routing',
    components3d: ['ingress', 'service', 'endpoints', 'pod'],
    animationType: 'traffic-flow',
    relatedYamlId: 'yaml-ingress',
    relatedTraceId: 'service-select-pods',
    relatedLabId: 'create-ingress',
    relatedFaultId: 'ingress-routing-error',
    scenarioZh:
      '多个微服务共享同一个公网域名入口，按 /api 和 /web 路径分发到不同 Service，就靠 Ingress 统一治理。',
    scenarioEn:
      'Multiple microservices share a single public entry point, routing /api and /web paths to distinct Services via Ingress.',
    kenQuestionZh: 'Ingress 和 LoadBalancer Service 到底有什么本质区别？',
    kenQuestionEn:
      'What is the fundamental difference between Ingress and a LoadBalancer Service?',
    kenFollowupZh:
      '在本模拟器里创建 Ingress 后，控制器会帮我们校验什么，又不会模拟什么？',
    kenFollowupEn: 'In this simulator, what does Ingress Controller validate vs omit?',
    extraQuiz: [
      {
        id: 'c7-rel',
        type: 'component-relation',
        topic: 'Ingress 路由链',
        questionZh: 'Ingress 规则中的 backend 直接指向哪一种 Kubernetes 资源？',
        questionEn:
          'Which Kubernetes resource does an Ingress rule backend target directly?',
        options: ['Service', 'ReplicaSet', 'ConfigMap', 'Node'],
        correctIndex: 0,
        explanationZh:
          'Ingress 将 HTTP 请求路由到同命名空间的 Service，再由 Service 经 Endpoints 分发到 Pod。',
        explanationEn:
          'Ingress targets a Service in the same Namespace, which then routes via Endpoints to Pods.',
      },
    ],
  },
  configmap: {
    titleEn: 'ConfigMap',
    components3d: ['configmap', 'pod', 'namespace'],
    animationType: 'focus',
    relatedYamlId: 'yaml-configmap',
    relatedLabId: 'use-configmap',
    relatedFaultId: 'configmap-missing',
    scenarioZh:
      '同一套前端镜像要发布到测试和生产两套环境，接口地址和日志级别通过 ConfigMap 外部注入，彻底告别“一环境一镜像”。',
    scenarioEn:
      'The same container image deploys to staging and prod by injecting environment settings externally via ConfigMap.',
    kenQuestionZh:
      'ConfigMap 通过环境变量注入和通过 Volume 文件挂载，更新体验有什么区别？',
    kenQuestionEn:
      'How do env var injection and Volume mounting differ when a ConfigMap is updated?',
    kenFollowupZh: '如果 Pod 引用了一个还不存在的 ConfigMap 会发生什么？',
    kenFollowupEn: 'What happens if a Pod mounts a ConfigMap that does not exist yet?',
    extraQuiz: [
      {
        id: 'c8-bool',
        type: 'boolean',
        topic: 'ConfigMap 使用边界',
        questionZh: '判断：ConfigMap 可以直接安全地存放生产数据库主密码与 TLS 私钥。',
        questionEn:
          'True or False: ConfigMap is recommended for storing production database passwords and TLS private keys.',
        options: ['正确', '错误'],
        correctIndex: 1,
        explanationZh: '错误。敏感数据应使用 Secret（并配合静态加密与最小权限 RBAC）。',
        explanationEn:
          'False. Sensitive credentials belong in Secrets with RBAC and encryption at rest.',
      },
    ],
  },
  secret: {
    titleEn: 'Secret',
    components3d: ['secret', 'pod', 'namespace'],
    animationType: 'focus',
    relatedYamlId: 'yaml-secret',
    relatedLabId: 'use-secret',
    relatedFaultId: 'secret-missing',
    scenarioZh:
      '线上应用需要读取第三方支付 API Token 和数据库密钥，必须借助 Secret 与镜像和代码解耦。',
    scenarioEn:
      'Production services need API tokens and database credentials decoupled from code and images via Secrets.',
    kenQuestionZh: '很多人说 Secret 只是 Base64，那为什么还要专门设计 Secret 这种资源？',
    kenQuestionEn:
      'If Secret YAML data is just Base64, why does Kubernetes have a separate Secret resource?',
    kenFollowupZh: '生产团队一般怎么管理 Secret，避免把敏感 YAML 提交到 Git？',
    kenFollowupEn:
      'How do production teams manage Secrets without committing raw YAML to Git?',
    extraQuiz: [
      {
        id: 'c9-multi',
        type: 'multiple',
        topic: 'Secret 安全实践',
        questionZh: '关于 Kubernetes Secret，以下哪些说法正确？（多选）',
        questionEn: 'Which statements about Kubernetes Secrets are true? (Select all)',
        options: [
          'YAML 中的 data 字段默认是 Base64 编码而非强加密',
          '可以单独通过 RBAC 限制谁能读取 Secret',
          '配合 etcd 静态加密能进一步提升安全性',
          'Secret 可以在不同 Namespace 之间直接被 Pod 无条件挂载',
        ],
        correctIndices: [0, 1, 2],
        explanationZh:
          'Secret 属于命名空间级资源，不能跨 Namespace 直接挂载；前 3 项均为正确认知。',
        explanationEn:
          'Secrets are namespaced and cannot be mounted cross-namespace directly; the first 3 are correct.',
      },
    ],
  },
  namespace: {
    titleEn: 'Namespace',
    components3d: ['namespace', 'api-server', 'pod', 'service'],
    animationType: 'focus',
    relatedYamlId: 'yaml-namespace',
    scenarioZh:
      '多个项目组共享一套集群，通过 Namespace 划分逻辑边界，防止资源重名并清晰统计配额。',
    scenarioEn:
      'Multiple teams share a cluster using Namespaces to prevent naming conflicts and organize quotas.',
    kenQuestionZh:
      '哪些资源属于 Namespace，哪些资源（比如 Node、PV）又不属于任何 Namespace？',
    kenQuestionEn:
      'Which resources live inside a Namespace and which (like Node and PV) are cluster-scoped?',
    kenFollowupZh: '创建了不同 Namespace 之后，网络就自动隔离了吗？',
    kenFollowupEn:
      'Does creating separate Namespaces automatically isolate Pod network traffic?',
    extraQuiz: [
      {
        id: 'c10-multi',
        type: 'multiple',
        topic: '集群级资源识别',
        questionZh:
          '以下哪些资源属于集群级（Cluster-scoped，不属于任何 Namespace）？（多选）',
        questionEn: 'Which resources are cluster-scoped? (Select all)',
        options: ['Node', 'PersistentVolume', 'Namespace', 'Deployment'],
        correctIndices: [0, 1, 2],
        explanationZh: 'Node、PV 和 Namespace 属于集群级；Deployment 是命名空间级资源。',
        explanationEn:
          'Node, PersistentVolume, and Namespace are cluster-scoped; Deployment is namespaced.',
      },
    ],
  },
  'label-and-selector': {
    titleEn: 'Labels and Selectors',
    components3d: ['pod', 'service', 'replicaset', 'deployment'],
    animationType: 'traffic-flow',
    relatedYamlId: 'yaml-service',
    relatedTraceId: 'service-select-pods',
    scenarioZh:
      'Kubernetes 没有把 Service 和 Pod 写死成父子指针，而是通过松耦合的 Label + Selector 动态织网。',
    scenarioEn:
      'Kubernetes avoids rigid hard-coded pointers by loosely coupling Services, ReplicaSets, and Pods via Labels and Selectors.',
    kenQuestionZh: 'Labels 和 Annotations 看起来都是键值对，什么时候用哪个？',
    kenQuestionEn:
      'Labels and Annotations both look like key-value maps—when do I use each?',
    kenFollowupZh:
      '如果我在线上用 kubectl label 摘掉一个故障 Pod 的 app 标签，会发生什么奇妙的事情？',
    kenFollowupEn:
      'What happens if I strip the app label from a misbehaving Pod in production?',
    extraQuiz: [
      {
        id: 'c11-cmd',
        type: 'command',
        topic: '按标签过滤查询',
        questionZh: '请输入只查询带有标签 app=web 的 Pod 的 kubectl 命令：',
        questionEn: 'Enter a kubectl command to list Pods matching label app=web:',
        acceptedCommands: [
          'kubectl get pods -l app=web',
          'kubectl get pod -l app=web',
          'kubectl get po -l app=web',
        ],
        explanationZh: '使用 -l key=value（--selector）可以精准过滤目标标签资源。',
        explanationEn: 'Use -l key=value (--selector) to filter resources by label.',
      },
    ],
  },
  statefulset: {
    titleEn: 'StatefulSet',
    components3d: ['statefulset', 'pod', 'service', 'pvc'],
    animationType: 'create',
    relatedYamlId: 'yaml-statefulset',
    relatedTraceId: 'statefulset-lifecycle',
    scenarioZh:
      '运行主从数据库或分布式共识存储时，每个节点都要求固定主机名和专属数据卷，这时 Deployment 就不合适了。',
    scenarioEn:
      'Databases and consensus stores require sticky hostnames and dedicated volumes where interchangeable Deployment Pods fall short.',
    kenQuestionZh: 'StatefulSet 和 Deployment 的核心差异具体体现在哪几个方面？',
    kenQuestionEn:
      'What are the core behavioral differences between StatefulSet and Deployment?',
    kenFollowupZh: '在本模拟器里体验 StatefulSet 时，有哪些真实特性做了教学简化？',
    kenFollowupEn:
      'Which real StatefulSet features are simplified in this browser simulator?',
    extraQuiz: [
      {
        id: 'c12-bool',
        type: 'boolean',
        topic: 'StatefulSet 命名规则',
        questionZh:
          '判断：StatefulSet 管理的 Pod 名称固定为 <name>-0、<name>-1 序号形式，删除 mysql-0 后重建出来的 Pod 依然叫 mysql-0。',
        questionEn:
          'True or False: StatefulSet Pods use ordinal names like mysql-0 and keep the same name when recreated.',
        options: ['正确', '错误'],
        correctIndex: 0,
        explanationZh:
          '正确，稳定的序号身份是 StatefulSet 区别于 Deployment 随机哈希命名的核心特征。',
        explanationEn: 'True—sticky ordinal identity is StatefulSet defining property.',
      },
    ],
  },
  daemonset: {
    titleEn: 'DaemonSet',
    components3d: ['daemonset', 'worker-node', 'pod'],
    animationType: 'create',
    relatedYamlId: 'yaml-daemonset',
    relatedTraceId: 'daemonset-lifecycle',
    relatedLabId: 'deploy-fluent-bit-daemonset',
    scenarioZh:
      '每台服务器都需要部署日志采集 Agent、监控 Exporter 或 CNI 网络插件，而且新机器加入后必须自动覆盖。',
    scenarioEn:
      'Every Node needs a log shipper, node exporter, or CNI daemon—automatically installed on future Nodes too.',
    kenQuestionZh: 'DaemonSet 是怎么做到精准覆盖每一台符合条件的 Node 的？',
    kenQuestionEn:
      'How does DaemonSet guarantee exact per-Node coverage across the cluster?',
    kenFollowupZh: '我可以给 DaemonSet 配一个 HPA 自动扩缩容吗？',
    kenFollowupEn: 'Can I attach an HPA to autoscale a DaemonSet?',
    extraQuiz: [
      {
        id: 'c13-bool',
        type: 'boolean',
        topic: 'DaemonSet 与 HPA',
        questionZh:
          '判断：可以使用 HorizontalPodAutoscaler 对 DaemonSet 动态扩容到每节点 3 个副本。',
        questionEn: 'True or False: HPA can scale a DaemonSet to 3 Pods per Node.',
        options: ['正确', '错误'],
        correctIndex: 1,
        explanationZh:
          '错误。DaemonSet 每个符合条件的节点固定运行 1 个 Pod，不能被 HPA 扩缩容。',
        explanationEn:
          'False. DaemonSet maintains 1 Pod per eligible Node and is rejected as an HPA scale target.',
      },
    ],
  },
  'job-and-cronjob': {
    titleEn: 'Job and CronJob',
    components3d: ['job', 'cronjob', 'pod', 'controller-manager'],
    animationType: 'create',
    relatedYamlId: 'yaml-job',
    relatedTraceId: 'job-cronjob',
    relatedLabId: 'run-parallel-job',
    relatedFaultId: 'job-backoff-exhausted',
    scenarioZh:
      '批处理报表、数据库迁移和定时清理脚本属于“跑完即止”的工作负载，需要 Job 与 CronJob 管理完成度和重试。',
    scenarioEn:
      'Batch reports, migrations, and nightly cleanups run to completion using Job and CronJob.',
    kenQuestionZh:
      'Job 的 completions、parallelism 和 backoffLimit 三个参数是怎么配合工作的？',
    kenQuestionEn:
      'How do completions, parallelism, and backoffLimit work together on a Job?',
    kenFollowupZh: 'CronJob 如何避免前一次慢任务还没跑完又堆叠出一堆重复任务？',
    kenFollowupEn:
      'How does CronJob prevent overlapping runs when a previous Job runs slow?',
    extraQuiz: [
      {
        id: 'c14-rel',
        type: 'component-relation',
        topic: 'CronJob 级联关系',
        questionZh: 'CronJob 触发后正确的资源所有权层级链条是？',
        questionEn: 'What is the correct ownership chain when a CronJob fires?',
        options: [
          'CronJob → Job → Pod',
          'CronJob → ReplicaSet → Pod',
          'CronJob → Deployment → Pod',
          'CronJob → Service → Pod',
        ],
        correctIndex: 0,
        explanationZh: 'CronJob 创建 Job，Job 再负责创建和监控执行任务的 Pod。',
        explanationEn:
          'CronJob creates a Job, which in turn creates and tracks worker Pods.',
      },
    ],
  },
  'pv-pvc-storageclass': {
    titleEn: 'PV, PVC, and StorageClass',
    components3d: ['pv', 'pvc', 'pod'],
    animationType: 'pvc-bind',
    relatedYamlId: 'yaml-pvc',
    relatedTraceId: 'pvc-pv-bind',
    relatedLabId: 'mount-pvc',
    relatedFaultId: 'pvc-cannot-bind',
    scenarioZh:
      '让应用开发只关心“要多大空间、什么访问模式”，把底层存储硬件细节交给管理员或 StorageClass 供应。',
    scenarioEn:
      'Developers declare storage needs in PVCs while cluster admins or StorageClasses supply backing PVs.',
    kenQuestionZh: 'PVC 匹配 PV 的三个硬性条件是什么？为什么经常看到 PVC 卡在 Pending？',
    kenQuestionEn:
      'What three conditions must match for PVC-to-PV binding, and why do PVCs stall in Pending?',
    kenFollowupZh: 'PV 已经绑定了一个 PVC 之后，别的 PVC 还能共享绑定同一个 PV 吗？',
    kenFollowupEn:
      'Once a PV is Bound to one PVC, can another PVC also bind to that same PV?',
    extraQuiz: [
      {
        id: 'c15-fault',
        type: 'fault-analysis',
        topic: 'PVC Pending 排障',
        questionZh:
          '集群中只有一块 2Gi、storageClassName 为 fast 的空闲 PV，申请 5Gi 的 PVC 状态会是？',
        questionEn:
          'If the only Available PV is 2Gi (storageClassName: fast), what status will a 5Gi PVC enter?',
        options: ['Pending（容量不足无法绑定）', 'Bound', 'Running', 'Completed'],
        correctIndex: 0,
        explanationZh:
          'PV 容量必须大于等于 PVC 的 storageRequest 才能绑定，否则 PVC 保持 Pending。',
        explanationEn:
          'PV capacity must be >= PVC request; otherwise the PVC remains Pending.',
      },
    ],
  },
  'cpu-and-memory': {
    titleEn: 'CPU and Memory Management',
    components3d: ['pod', 'container', 'worker-node', 'scheduler'],
    animationType: 'schedule',
    relatedYamlId: 'yaml-pod',
    relatedLabId: 'configure-resource-limits',
    relatedFaultId: 'node-memory-pressure',
    scenarioZh:
      '一个有内存泄漏的测试服务吃光了整台物理机内存，连带拖垮同机核心交易服务——这就是缺少 requests/limits 的代价。',
    scenarioEn:
      'A leaky test app consumes all host RAM and crashes co-located payment services when requests/limits are omitted.',
    kenQuestionZh: 'CPU 超限和内存超限的后果一样吗？100m CPU 到底代表多少算力？',
    kenQuestionEn:
      'Are CPU limit breaches and memory limit breaches handled the same way? What does 100m CPU mean?',
    kenFollowupZh: '为什么说没写 requests.cpu 会连带着让 HPA 也失效？',
    kenFollowupEn: 'Why does omitting requests.cpu also break CPU-based HPA scaling?',
    extraQuiz: [
      {
        id: 'c16-fault',
        type: 'fault-analysis',
        topic: '资源超限行为',
        questionZh:
          '当容器实际内存使用量超过 resources.limits.memory 时，Linux 内核通常会怎样处理？',
        questionEn: 'What happens when a container exceeds resources.limits.memory?',
        options: [
          '触发 OOMKilled 终止容器进程',
          '仅做轻微限速，容器继续运行',
          '自动给节点扩容内存',
          '忽略 limits 配置',
        ],
        correctIndex: 0,
        explanationZh:
          '内存属于不可压缩资源，超限会直接触发 OOMKilled；CPU 超限则表现为节流（Throttling）。',
        explanationEn:
          'Memory is incompressible so exceeding limits triggers OOMKilled, unlike CPU throttling.',
      },
    ],
  },
  'health-checks': {
    titleEn: 'Liveness and Readiness Probes',
    components3d: ['kubelet', 'pod', 'endpoints', 'service'],
    animationType: 'traffic-flow',
    relatedYamlId: 'yaml-deployment',
    relatedLabId: 'configure-health-check',
    relatedFaultId: 'health-check-failure',
    scenarioZh:
      '容器进程还在跑（状态显示 Running），但内部已经死锁不再响应 HTTP 请求——没有健康探针，Service 就会继续把用户流量送进黑洞。',
    scenarioEn:
      'A process can stay alive while deadlocked—without probes, Service keeps sending live user traffic into a black hole.',
    kenQuestionZh: 'LivenessProbe 和 ReadinessProbe 到底各自在什么时候出手？',
    kenQuestionEn: 'When does LivenessProbe act versus ReadinessProbe?',
    kenFollowupZh:
      'Java 等启动较慢的服务，如果 Liveness initialDelaySeconds 配太短会发生什么？',
    kenFollowupEn:
      'What happens to a slow-starting app if Liveness initialDelaySeconds is too short?',
    extraQuiz: [
      {
        id: 'c17-rel',
        type: 'component-relation',
        topic: '探针行为区分',
        questionZh:
          '当 ReadinessProbe 连续失败但 LivenessProbe 正常时，Kubernetes 会采取什么动作？',
        questionEn:
          'When ReadinessProbe fails while LivenessProbe succeeds, what does Kubernetes do?',
        options: [
          '把该 Pod 从 Service 的 Endpoints 中摘除，但不会重启容器',
          '立即重启容器',
          '删除整个 Deployment',
          '把所在 Node 标记为 NotReady',
        ],
        correctIndex: 0,
        explanationZh:
          'Readiness 决定是否接流量（摘出 Endpoints），Liveness 才决定是否重启容器。',
        explanationEn:
          'Readiness removes the Pod from Endpoints without restarting; Liveness triggers restarts.',
      },
    ],
  },
  'scheduling-mechanism': {
    titleEn: 'Scheduling Mechanism',
    components3d: ['scheduler', 'worker-node', 'pod', 'api-server'],
    animationType: 'schedule',
    relatedYamlId: 'yaml-pod',
    relatedTraceId: 'pod-create-schedule',
    relatedFaultId: 'pod-stuck-pending',
    scenarioZh:
      '面对几十台配置各异的 Node，kube-scheduler 如何在毫秒级做出既合规又均衡的落点决策？',
    scenarioEn:
      'Across dozens of heterogeneous Nodes, how does kube-scheduler pick an optimal placement in milliseconds?',
    kenQuestionZh: '过滤（Filtering）和打分（Scoring）两个阶段分别是怎么筛选节点的？',
    kenQuestionEn: 'How do the Filtering and Scoring phases narrow down candidate Nodes?',
    kenFollowupZh: '我怎么在当前模拟器里看到 Scheduler 淘汰每个节点的具体理由？',
    kenFollowupEn:
      'How can I inspect exact node filtering reasons inside this simulator?',
    extraQuiz: [
      {
        id: 'c18-bool',
        type: 'boolean',
        topic: '调度失败表现',
        questionZh:
          '判断：如果没有任何 Node 通过 Scheduler 的 Filtering 阶段，Pod 会进入 CrashLoopBackOff。',
        questionEn:
          'True or False: If no Node passes Scheduling Filtering, the Pod enters CrashLoopBackOff.',
        options: ['正确', '错误'],
        correctIndex: 1,
        explanationZh:
          '错误。调度失败的 Pod 会停留在 Pending 状态，并在 Events 中记录 FailedScheduling。',
        explanationEn:
          'False. Unschedulable Pods stay Pending with a FailedScheduling event.',
      },
    ],
  },
  'taint-and-toleration': {
    titleEn: 'Taints and Tolerations',
    components3d: ['worker-node', 'scheduler', 'pod'],
    animationType: 'schedule',
    relatedLabId: 'configure-taint-toleration',
    scenarioZh:
      '集群新采购了两台昂贵的 GPU 节点，要防止普通无状态 Web 服务误抢 GPU 机器，就需要用 Taint 和 Toleration。',
    scenarioEn:
      'Prevent regular web workloads from grabbing expensive GPU Nodes by pairing Node Taints with Pod Tolerations.',
    kenQuestionZh: '给 Pod 加上了 GPU Toleration，是不是就保证它一定调度到 GPU 节点？',
    kenQuestionEn:
      'If I add a GPU Toleration to a Pod, does that guarantee it lands on the GPU Node?',
    kenFollowupZh: 'NoSchedule 和 NoExecute 这两种效果有什么关键差别？',
    kenFollowupEn: 'What is the key difference between NoSchedule and NoExecute effects?',
    extraQuiz: [
      {
        id: 'c19-bool',
        type: 'boolean',
        topic: '容忍度误区',
        questionZh:
          '判断：Toleration 只是“允许”Pod 调度到带污点节点，并不强制保证一定会去该节点（强制吸引需配合 nodeSelector / NodeAffinity）。',
        questionEn:
          'True or False: Tolerations permit scheduling onto tainted Nodes but do not attract Pods there without nodeSelector/affinity.',
        options: ['正确', '错误'],
        correctIndex: 0,
        explanationZh:
          '正确！Taint 是排斥机制，Toleration 解除排斥，吸引则靠 nodeSelector/Affinity。',
        explanationEn: 'True—taints repel, tolerations permit, and affinity attracts.',
      },
    ],
  },
  'affinity-and-anti-affinity': {
    titleEn: 'Affinity and Anti-Affinity',
    components3d: ['scheduler', 'worker-node', 'pod'],
    animationType: 'schedule',
    relatedLabId: 'configure-node-affinity',
    scenarioZh:
      '高可用核心网关的 3 个副本不能全都扎堆在同一个可用区或同一台机器，反亲和性可以把它们优雅地打散。',
    scenarioEn:
      'Keep 3 gateway replicas spread across distinct Nodes or availability zones using Pod Anti-Affinity.',
    kenQuestionZh:
      'requiredDuringScheduling 和 preferredDuringScheduling 两种规则怎么选？',
    kenQuestionEn:
      'When should I pick requiredDuringScheduling vs preferredDuringScheduling?',
    kenFollowupZh: '硬性反亲和配在 3 副本但集群只有 2 台节点时会发生什么？',
    kenFollowupEn:
      'What happens with hard anti-affinity for 3 replicas when only 2 Nodes exist?',
    extraQuiz: [
      {
        id: 'c20-fault',
        type: 'fault-analysis',
        topic: '亲和性排障',
        questionZh:
          '3 个副本配置了硬性（required）节点反亲和，但集群只有 2 台 Node，第 3 个 Pod 会处于什么状态？',
        questionEn:
          'With 3 replicas using hard node anti-affinity on a 2-Node cluster, what happens to the 3rd Pod?',
        options: [
          'Pending（无法满足硬性调度约束）',
          'Running',
          'Completed',
          'ImagePullBackOff',
        ],
        correctIndex: 0,
        explanationZh:
          '硬性规则不满足时 Scheduler 拒绝放置，第 3 个 Pod 会一直 Pending。',
        explanationEn: 'Hard constraints block placement, leaving the 3rd Pod Pending.',
      },
    ],
  },
  hpa: {
    titleEn: 'Horizontal Pod Autoscaler (HPA)',
    components3d: ['hpa', 'deployment', 'pod'],
    animationType: 'scale',
    relatedYamlId: 'yaml-hpa',
    relatedTraceId: 'hpa-autoscale',
    relatedLabId: 'configure-hpa',
    relatedFaultId: 'hpa-metrics-unavailable',
    scenarioZh:
      '面对早晚高峰和营销突发流量，让 HPA 根据 CPU/内存/RPS 自动弹性伸缩，既抗住流量又省下闲时账单。',
    scenarioEn:
      'Handle daily traffic peaks and flash sales automatically with HPA—protecting latency while saving idle cost.',
    kenQuestionZh: 'HPA 除了按 CPU 扩缩容，还支持哪些指标类型？',
    kenQuestionEn:
      'Besides CPU utilization, what other metric types does autoscaling/v2 HPA support?',
    kenFollowupZh:
      '怎么在我们的实验室里亲眼验证负载飙升 → HPA 自动扩容 → 回落缩容的全过程？',
    kenFollowupEn:
      'How can I watch the full load spike → scale up → cooldown scale down loop in this lab?',
    extraQuiz: [
      {
        id: 'c21-cmd',
        type: 'command',
        topic: 'HPA 查看命令',
        questionZh: '请输入查看全部命名空间中所有 HPA 状态的命令：',
        questionEn: 'Enter a command to list all HPAs across all Namespaces:',
        acceptedCommands: ['kubectl get hpa -A', 'kubectl get hpa --all-namespaces'],
        explanationZh:
          'kubectl get hpa -A 展示 TARGETS、MINPODS、MAXPODS 和当前 REPLICAS。',
        explanationEn:
          'kubectl get hpa -A shows targets, min/max bounds, and current replicas.',
      },
    ],
  },
  pdb: {
    titleEn: 'PodDisruptionBudget (PDB)',
    components3d: ['deployment', 'pod', 'worker-node'],
    animationType: 'focus',
    scenarioZh:
      '运维批量排水升级节点时，为了防止一个核心服务的全部副本同时被驱逐导致断流，需要配置 PDB 守住最低可用底线。',
    scenarioEn:
      'During voluntary node drains and upgrades, PodDisruptionBudget enforces minimum availability.',
    kenQuestionZh: 'PDB 能防止物理机突然断电这类“非自愿中断”吗？',
    kenQuestionEn:
      'Can PDB prevent involuntary disruptions like sudden hardware power loss?',
    kenFollowupZh: '当前浏览器模拟器里是否已经实现了 PDB 控制器？',
    kenFollowupEn: 'Is PDB controller implemented in this browser simulator yet?',
    extraQuiz: [
      {
        id: 'c22-bool',
        type: 'boolean',
        topic: 'PDB 作用范围',
        questionZh:
          '判断：PDB 保护应用免受 drain 等“自愿中断”导致全部副本同时下线，但无法阻止服务器硬件突发断电。',
        questionEn:
          'True or False: PDB protects against voluntary disruptions like drains, not involuntary hardware crashes.',
        options: ['正确', '错误'],
        correctIndex: 0,
        explanationZh:
          '正确！同时诚实说明：PDB 资源在本模拟器中尚未实现，本课为原理讲解型课程。',
        explanationEn:
          'True! Note that PDB is not yet implemented in the simulator; this lesson is conceptual.',
      },
    ],
  },
  rbac: {
    titleEn: 'Role-Based Access Control (RBAC)',
    components3d: ['api-server', 'namespace'],
    animationType: 'api-sync',
    relatedLabId: 'configure-rbac',
    relatedFaultId: 'rbac-permission-denied',
    scenarioZh:
      '实习生应该只拥有测试命名空间的只读权限，而不应该具备删除生产命名空间的权限——这正是 RBAC 最小权限模型。',
    scenarioEn:
      'Interns should get read-only access in staging rather than delete privileges in prod—enforced by RBAC.',
    kenQuestionZh:
      'Role / RoleBinding 与 ClusterRole / ClusterRoleBinding 之间如何组合？',
    kenQuestionEn: 'How do Role/RoleBinding and ClusterRole/ClusterRoleBinding combine?',
    kenFollowupZh: '用 RoleBinding 去绑定一个 ClusterRole 是合法的吗？权限范围是什么？',
    kenFollowupEn:
      'Is binding a ClusterRole via a RoleBinding valid, and what scope does it grant?',
    extraQuiz: [
      {
        id: 'c23-rel',
        type: 'component-relation',
        topic: 'RBAC 绑定机制',
        questionZh:
          '在 RBAC 中，将“一组权限规则（Role）”实际授予“特定用户或 ServiceAccount”的对象是？',
        questionEn:
          'Which RBAC object grants a Role’s permissions to a user or ServiceAccount?',
        options: ['RoleBinding', 'ConfigMap', 'Ingress', 'Endpoints'],
        correctIndex: 0,
        explanationZh:
          'Role 定义允许的操作，RoleBinding 把 Role 绑定到具体主体（Subject）。（模拟器暂未实现 RBAC 鉴权引擎）',
        explanationEn:
          'RoleBinding binds a Role to Subjects. (RBAC enforcement is not yet simulated in-browser.)',
      },
    ],
  },
  'service-account': {
    titleEn: 'ServiceAccount',
    components3d: ['api-server', 'pod', 'secret'],
    animationType: 'api-sync',
    scenarioZh:
      '不仅人类工程师需要访问 API Server，运行在 Pod 里的 CI Runner、监控 Agent 和 Operator 也需要独立身份凭证——这就是 ServiceAccount。',
    scenarioEn:
      'Pods running CI runners, operators, or monitoring agents authenticate to API Server using ServiceAccounts.',
    kenQuestionZh: '如果不指定 spec.serviceAccountName，Pod 默认会挂载哪个身份？',
    kenQuestionEn:
      'If spec.serviceAccountName is omitted, which identity does a Pod receive?',
    kenFollowupZh: '不需要调用 Kubernetes API 的普通业务 Pod，有什么安全加固建议？',
    kenFollowupEn:
      'What hardening best practice applies to regular app Pods that never call the Kubernetes API?',
    extraQuiz: [
      {
        id: 'c24-bool',
        type: 'boolean',
        topic: 'ServiceAccount 安全加固',
        questionZh:
          '判断：对于不需要访问 API Server 的业务 Pod，设置 automountServiceAccountToken: false 是良好的安全实践。',
        questionEn:
          'True or False: Setting automountServiceAccountToken: false is a good security practice for Pods that do not call the K8s API.',
        options: ['正确', '错误'],
        correctIndex: 0,
        explanationZh:
          '正确，关闭不必要的 Token 自动挂载可以缩小容器被入侵后的横向攻击面。',
        explanationEn:
          'True—disabling unneeded token mounts minimizes blast radius if a container is compromised.',
      },
    ],
  },
  'network-policy': {
    titleEn: 'NetworkPolicy',
    components3d: ['pod', 'namespace', 'service'],
    animationType: 'traffic-flow',
    relatedLabId: 'configure-network-policy',
    relatedFaultId: 'network-policy-deny',
    scenarioZh:
      'Kubernetes 默认所有 Pod 之间畅通无阻。为了实现零信任，只允许支付服务访问数据库 Pod 的 3306 端口，就要靠 NetworkPolicy。',
    scenarioEn:
      'All Pods can talk by default—use NetworkPolicy for zero-trust rules so only payment Pods reach DB port 3306.',
    kenQuestionZh:
      '一旦一个 NetworkPolicy 选中了某个 Pod，那些没写进白名单的流量会怎样？',
    kenQuestionEn:
      'Once a NetworkPolicy selects a Pod, what happens to traffic not explicitly allowed?',
    kenFollowupZh: '为什么有些集群写了 NetworkPolicy 却完全没生效？',
    kenFollowupEn:
      'Why do NetworkPolicies sometimes have zero effect in certain clusters?',
    extraQuiz: [
      {
        id: 'c25-bool',
        type: 'boolean',
        topic: 'NetworkPolicy 前提条件',
        questionZh:
          '判断：NetworkPolicy 必须依赖支持网络策略的 CNI 插件（如 Calico、Cilium）才能在真实集群生效。',
        questionEn:
          'True or False: NetworkPolicy requires a policy-capable CNI plugin (such as Calico or Cilium) to take effect.',
        options: ['正确', '错误'],
        correctIndex: 0,
        explanationZh:
          '正确！如果底层 CNI（如纯 Flannel）不支持 NetworkPolicy，规则只会被存储而不会拦截数据包。（本模拟器暂未实现 NetworkPolicy）',
        explanationEn:
          'True! Without a policy-capable CNI, NetworkPolicies are not enforced.',
      },
    ],
  },
  'rolling-update-and-rollback': {
    titleEn: 'Rolling Update and Rollback',
    components3d: ['deployment', 'replicaset', 'pod'],
    animationType: 'rolling-update',
    relatedYamlId: 'yaml-deployment',
    relatedTraceId: 'rolling-update',
    relatedLabId: 'rolling-update',
    relatedFaultId: 'deployment-update-failure',
    scenarioZh:
      '大流量业务不能停服发布，新版本灰度替换一半时突然发现异常，3 秒内回滚到上一个稳定版本是每个工程师的必备基本功。',
    scenarioEn:
      'High-traffic apps release with zero downtime and roll back within seconds if anomalies appear mid-rollout.',
    kenQuestionZh: 'kubectl rollout undo 背后是怎么找回上一版本配置的？',
    kenQuestionEn:
      'How does kubectl rollout undo recover the previous version’s Pod template?',
    kenFollowupZh:
      'maxSurge 和 maxUnavailable 应该如何配合 ReadinessProbe 防止坏版本放量？',
    kenFollowupEn:
      'How do maxSurge, maxUnavailable, and ReadinessProbe cooperate to halt broken releases?',
    extraQuiz: [
      {
        id: 'c26-cmd',
        type: 'command',
        topic: '版本回滚命令',
        questionZh: '请输入回滚 Deployment web 到上一个版本的 kubectl 命令：',
        questionEn:
          'Enter the kubectl command to roll back deployment web to the previous revision:',
        acceptedCommands: [
          'kubectl rollout undo deployment/web',
          'kubectl rollout undo deployment web',
          'kubectl rollout undo deploy/web',
          'kubectl rollout undo deploy web',
        ],
        explanationZh:
          'kubectl rollout undo deployment/<name> 会从历史 ReplicaSet 恢复上一版模板并反向滚动。',
        explanationEn:
          'kubectl rollout undo deployment/<name> restores the previous ReplicaSet template.',
      },
    ],
  },
  'logs-and-troubleshooting': {
    titleEn: 'Logs and Troubleshooting',
    components3d: ['api-server', 'kubelet', 'pod', 'container'],
    animationType: 'fault-pulse',
    relatedTraceId: 'crash-loop-backoff',
    relatedLabId: 'troubleshoot-crashloop',
    relatedFaultId: 'container-start-failure',
    scenarioZh:
      '凌晨告警响起，面对一屏报错不要慌：遵循 get → describe (Events) → logs → endpoints 四步法，90% 的问题都能迅速定位。',
    scenarioEn:
      'When paged at 3 AM, follow the systematic get → describe (Events) → logs → endpoints workflow to isolate 90% of failures.',
    kenQuestionZh: '什么时候该优先看 kubectl describe，什么时候该优先看 kubectl logs？',
    kenQuestionEn: 'When should I check kubectl describe first versus kubectl logs?',
    kenFollowupZh:
      '在真实集群排障时，如果容器刚重启，为什么只敲 kubectl logs 有时候看不到崩溃前的报错？',
    kenFollowupEn:
      'When a container just restarted, why might plain kubectl logs miss the crash stack trace?',
    extraQuiz: [
      {
        id: 'c27-cmd',
        type: 'command',
        topic: '查看容器日志',
        questionZh: '请输入查看 Pod diagnostics（命名空间 learning-lab）日志的命令：',
        questionEn:
          'Enter the command to inspect logs for Pod diagnostics in namespace learning-lab:',
        acceptedCommands: [
          'kubectl logs diagnostics -n learning-lab',
          'kubectl logs -n learning-lab diagnostics',
          'kubectl logs pod/diagnostics -n learning-lab',
        ],
        explanationZh: 'kubectl logs <pod> -n <namespace> 用于读取容器输出日志。',
        explanationEn: 'kubectl logs <pod> -n <namespace> prints container logs.',
      },
    ],
  },
  'common-pod-failures': {
    titleEn: 'Common Pod Failure States',
    components3d: ['pod', 'scheduler', 'kubelet', 'container-runtime'],
    animationType: 'fault-pulse',
    relatedTraceId: 'image-pull-backoff',
    relatedLabId: 'troubleshoot-imagepull',
    relatedFaultId: 'image-not-found',
    scenarioZh:
      'Pending、ImagePullBackOff、CrashLoopBackOff、OOMKilled 是面试与日常运维出镜率最高的四大异常状态，一分钟建立精准条件反射。',
    scenarioEn:
      'Pending, ImagePullBackOff, CrashLoopBackOff, and OOMKilled are the top 4 Pod failure states—master rapid pattern recognition.',
    kenQuestionZh:
      'ImagePullBackOff 和 CrashLoopBackOff 分别卡在 Pod 生命周期的哪个环节？',
    kenQuestionEn:
      'At which exact lifecycle stages do ImagePullBackOff and CrashLoopBackOff happen?',
    kenFollowupZh: '状态卡在 Pending 但节点看着都是 Ready，可能是什么隐蔽原因？',
    kenFollowupEn:
      'What subtle issues leave a Pod Pending even when all Nodes show Ready?',
    extraQuiz: [
      {
        id: 'c28-fault',
        type: 'fault-analysis',
        topic: '异常状态归因',
        questionZh:
          '容器镜像已经成功拉取，但业务进程启动 1 秒就因缺少配置文件非零退出，Pod 会进入什么状态？',
        questionEn:
          'Image pull succeeded, but the app exits non-zero 1s after launch due to missing config. What status appears?',
        options: ['CrashLoopBackOff', 'ImagePullBackOff', 'Pending', 'Completed'],
        correctIndex: 0,
        explanationZh:
          '镜像已就绪但容器启动后反复崩溃退出，Kubelet 指数退避重启并报告 CrashLoopBackOff。',
        explanationEn: 'Repeated container startup crashes trigger CrashLoopBackOff.',
      },
    ],
  },
  'kubernetes-yaml': {
    titleEn: 'Kubernetes Declarative YAML',
    components3d: ['api-server', 'etcd', 'deployment', 'service'],
    animationType: 'api-sync',
    relatedYamlId: 'yaml-complete-cluster',
    scenarioZh:
      '把所有集群资源定义写成版本化的声明式 YAML，配合 GitOps 评审、Diff 预览与一键 apply，实现可审计、可复现的云原生交付。',
    scenarioEn:
      'Store cluster state as versioned declarative YAML with reviews, Diff previews, and idempotent apply for reproducible delivery.',
    kenQuestionZh: '几乎每一份 Kubernetes YAML 都包含哪四大顶级字段？',
    kenQuestionEn:
      'Which four top-level fields appear in nearly every Kubernetes YAML manifest?',
    kenFollowupZh: '写多文档 YAML 时缩进和分隔符最容易犯哪些低级错误？',
    kenFollowupEn: 'What are the most common syntax pitfalls in multi-document YAML?',
    extraQuiz: [
      {
        id: 'c29-multi',
        type: 'multiple',
        topic: 'YAML 四大顶级字段',
        questionZh: '标准 Kubernetes 资源声明清单通常由哪几个核心字段组成？（多选）',
        questionEn:
          'Which top-level fields make up a standard Kubernetes manifest? (Select all)',
        options: ['apiVersion', 'kind', 'metadata', 'spec'],
        correctIndices: [0, 1, 2, 3],
        explanationZh:
          'apiVersion、kind、metadata、spec 构成 Kubernetes 对象的声明式骨架，而 status 由集群控制器维护。',
        explanationEn:
          'apiVersion, kind, metadata, and spec form the declarative skeleton; status is controller-managed.',
      },
    ],
  },
  'comprehensive-practice': {
    titleEn: 'Comprehensive End-to-End Practice',
    components3d: [
      'namespace',
      'deployment',
      'service',
      'configmap',
      'pvc',
      'ingress',
      'hpa',
    ],
    animationType: 'traffic-flow',
    relatedYamlId: 'yaml-complete-cluster',
    relatedTraceId: 'deployment-create',
    relatedLabId: 'full-web-app-architecture',
    scenarioZh:
      '把前面学过的 Namespace、ConfigMap、Secret、PVC、Deployment、Service、Ingress 和 HPA 串成一整套生产级 Web 应用架构！',
    scenarioEn:
      'Combine Namespace, ConfigMap, Secret, PVC, Deployment, Service, Ingress, and HPA into a complete production web stack!',
    kenQuestionZh: '从零搭一套完整架构时，资源创建的先后顺序有没有最佳实践？',
    kenQuestionEn:
      'When standing up a full stack from scratch, what is the cleanest resource ordering?',
    kenFollowupZh:
      '搭建完成后，我该怎么在 3D 架构、终端和 Trace 页面交叉验证所有连线都健康？',
    kenFollowupEn:
      'Once deployed, how do I cross-verify everything across 3D Cluster, Terminal, and Traces?',
    extraQuiz: [
      {
        id: 'c30-state',
        type: 'state-verify',
        topic: '虚拟集群综合状态验证',
        questionZh:
          '操作验证：确保当前虚拟集群中至少存在 1 个 Deployment 和 1 个 Service（可用完整示例或自行创建）。',
        questionEn:
          'Live Cluster Check: Ensure the virtual cluster has at least one Deployment and one Service.',
        verifyHintZh:
          '确认虚拟集群中已有 Deployment 与 Service（加载完整示例或通过终端/YAML 创建后提交）。',
        verifyCluster: (resources) =>
          resources.some((r) => r.kind === 'Deployment') &&
          resources.some((r) => r.kind === 'Service'),
        explanationZh:
          '通过结合 Deployment 与 Service，你就能在 3D 集群中看到完整的控制器所有权链和流量选择链。',
        explanationEn:
          'Pairing Deployment and Service lights up both ownership and traffic paths in 3D.',
      },
    ],
  },
  'job-batch-processing': {
    titleEn: 'Job Batch Processing Deep Dive',
    components3d: ['job', 'pod', 'scheduler'],
    animationType: 'create',
    relatedYamlId: 'yaml-job',
    relatedTraceId: 'job-cronjob',
    relatedLabId: 'run-parallel-job',
    relatedFaultId: 'job-backoff-exhausted',
    scenarioZh:
      '需要并行处理 4 个数据分片，每次最多同时跑 2 个容器，且单任务出错最多重试 2 次——用 Job 精准编排批处理吞吐。',
    scenarioEn:
      'Process 4 data shards with max parallelism 2 and bounded retries using a tuned Kubernetes Job.',
    kenQuestionZh:
      'completions=4、parallelism=2 时，Job Controller 是怎么调度这 4 个任务的？',
    kenQuestionEn:
      'With completions=4 and parallelism=2, how does Job Controller pace those 4 tasks?',
    kenFollowupZh: '如果任务一直失败触发了 BackoffLimitExceeded，该如何排查并重新执行？',
    kenFollowupEn:
      'When a Job hits BackoffLimitExceeded, how do we diagnose and re-run it?',
    extraQuiz: [
      {
        id: 'c31-yaml',
        type: 'yaml-fill',
        topic: 'Job 并行参数',
        questionZh: '补全批处理 Job 清单的 API 版本与并发度字段：',
        questionEn: 'Complete the apiVersion and parallelism fields for this batch Job:',
        yamlTemplate: `apiVersion: ___\nkind: Job\nmetadata:\n  name: batch-worker\nspec:\n  completions: 4\n  parallelism: ___`,
        expectedFillValues: ['batch/v1', '2'],
        explanationZh: 'Job 使用 batch/v1，parallelism 控制同时活跃的工作 Pod 上限。',
        explanationEn:
          'Job uses batch/v1, and parallelism caps simultaneously active Pods.',
      },
    ],
  },
  'cronjob-scheduling': {
    titleEn: 'CronJob Scheduled Automation',
    components3d: ['cronjob', 'job', 'pod'],
    animationType: 'create',
    relatedYamlId: 'yaml-cronjob',
    relatedTraceId: 'job-cronjob',
    relatedLabId: 'trigger-cronjob',
    scenarioZh:
      '定时账单核对、证书到期巡检和每 5 分钟指标汇总任务，都需要 CronJob 稳定按时触发，同时支持维护期一键暂停。',
    scenarioEn:
      'Scheduled reconciliations, certificate checks, and 5-minute rollups rely on CronJob with safe suspend controls.',
    kenQuestionZh:
      '在生产上线一个新 CronJob 前，不想干等半夜 3 点，怎么手动立刻验证一次？',
    kenQuestionEn:
      'Before waiting for 3 AM, how can I manually test a CronJob immediately?',
    kenFollowupZh: 'concurrencyPolicy 选 Allow、Forbid 还是 Replace 各自适合什么业务？',
    kenFollowupEn: 'When should I pick Allow vs Forbid vs Replace for concurrencyPolicy?',
    extraQuiz: [
      {
        id: 'c32-cmd',
        type: 'command',
        topic: '手动触发 CronJob',
        questionZh:
          '请输入从 CronJob periodic-report（命名空间 learning-lab）手动创建名为 manual-run 的 Job 的命令：',
        questionEn:
          'Enter the command to trigger a Job named manual-run from cronjob/periodic-report in learning-lab:',
        acceptedCommands: [
          'kubectl create job manual-run --from=cronjob/periodic-report -n learning-lab',
          'kubectl create job -n learning-lab manual-run --from=cronjob/periodic-report',
        ],
        explanationZh:
          'kubectl create job <name> --from=cronjob/<cj> 可以立即复用 CronJob 模板启动一次测试任务。',
        explanationEn:
          'kubectl create job --from=cronjob/<cj> immediately tests a CronJob template.',
      },
    ],
  },
}

function convertCourseQuizToRich(
  course: Course,
  extra: RichQuizQuestion[]
): RichQuizQuestion[] {
  const baseQuestions: RichQuizQuestion[] = course.quiz.map((q, index) => ({
    id: `${course.id}-orig-q${index + 1}`,
    type: 'single',
    topic: course.title,
    questionZh: q.question,
    questionEn: `Review question #${index + 1} for ${COURSE_META_MAP[course.id]?.titleEn ?? course.title}`,
    options: q.options,
    correctIndex: q.correctIndex,
    explanationZh: q.explanation,
    explanationEn: q.explanation,
  }))
  return [...baseQuestions, ...extra]
}

function buildCourseScript(course: Course): TeachingScript {
  const meta = COURSE_META_MAP[course.id] ?? {
    titleEn: course.title,
    components3d: ['api-server', 'pod'],
    animationType: 'focus' as TeachingAnimationType,
    scenarioZh: `我们来学习第 ${course.index} 课「${course.title}」在真实生产中的典型应用。`,
    scenarioEn: `Let's explore Lesson ${course.index}: ${course.title} in real production workflows.`,
    kenQuestionZh: `Alex，这节课「${course.title}」最核心的原理是什么？`,
    kenQuestionEn: `Alex, what is the core principle behind ${course.title}?`,
    kenFollowupZh: `在实际使用中还有哪些底层细节或常见踩坑点需要注意？`,
    kenFollowupEn: `What underlying mechanics or common pitfalls should I watch out for?`,
    extraQuiz: [],
  }

  const baseId = `course-${course.id}`
  const primaryCommand = course.commandExamples[0] ?? 'kubectl get all -A'
  const conceptPrinciple = course.concept[0] ?? course.summary
  const conceptDeepDive =
    course.concept[1] ?? `常见错误提示：${course.commonMistakes.join('；')}。`

  const steps: TeachingStep[] = [
    {
      id: `${baseId}-1-q1`,
      speaker: 'ken',
      phase: 'question',
      topic: `第 ${course.index} 课 · ${course.title}`,
      topicEn: `Lesson ${course.index} · ${meta.titleEn}`,
      zh: meta.kenQuestionZh,
      en: meta.kenQuestionEn,
      highlightComponents: meta.components3d.slice(0, 2),
      animation: {
        type: 'focus',
        targetComponent: meta.components3d[0],
        labelZh: `聚焦 ${course.title}`,
        labelEn: `Focus ${meta.titleEn}`,
      },
    },
    {
      id: `${baseId}-2-a1`,
      speaker: 'alex',
      phase: 'principle',
      topic: `第 ${course.index} 课 · ${course.title}`,
      topicEn: `Lesson ${course.index} · ${meta.titleEn}`,
      zh: `${meta.scenarioZh} 说透它的核心原理：${conceptPrinciple}`,
      en: `${meta.scenarioEn} At its core, ${meta.titleEn} coordinates ${meta.components3d.join(', ')} declaratively so your apps stay resilient.`,
      highlightComponents: meta.components3d,
      animation: {
        type: meta.animationType,
        sourceComponent: meta.components3d[0],
        targetComponent: meta.components3d[1],
        labelZh: `${course.title} 原理演示`,
        labelEn: `${meta.titleEn} principle animation`,
      },
    },
    {
      id: `${baseId}-3-q2`,
      speaker: 'ken',
      phase: 'scenario',
      topic: `${course.title} · 实战链路`,
      topicEn: `${meta.titleEn} · Workflow`,
      zh: `听起来很直观！那在真实操作里，从敲命令到 3D 架构动起来，到底按哪条路线流转？`,
      en: `That makes sense! In practice, what’s the step-by-step path from running a command to seeing the 3D cluster respond?`,
      highlightComponents: meta.components3d,
    },
    {
      id: `${baseId}-4-a2`,
      speaker: 'alex',
      phase: 'demo',
      topic: `${course.title} · 架构与命令演示`,
      topicEn: `${meta.titleEn} · Demo`,
      zh: `记住这条黄金流转链：${course.diagram.map((d) => d.label).join(' → ')}。平时最顺手的命令像 ${course.commandExamples.slice(0, 2).join(' 和 ')}，你可以直接点旁边按钮在虚拟集群里试跑！`,
      en: `Follow this clean chain: ${course.diagram.map((d) => d.label).join(' -> ')}. Start with live commands like ${primaryCommand} right inside the virtual cluster!`,
      highlightComponents: meta.components3d,
      command: primaryCommand,
      yamlLines: course.yamlExample ? [1, 8] : undefined,
      animation: {
        type: meta.animationType,
        sourceComponent: meta.components3d[0],
        targetComponent: meta.components3d[1],
      },
    },
    {
      id: `${baseId}-5-q3`,
      speaker: 'ken',
      phase: 'followup',
      topic: `${course.title} · 深入追问`,
      topicEn: `${meta.titleEn} · Follow-up`,
      zh: meta.kenFollowupZh,
      en: meta.kenFollowupEn,
      highlightComponents: meta.components3d,
    },
    {
      id: `${baseId}-6-a3`,
      speaker: 'alex',
      phase: 'deep-dive',
      topic: `${course.title} · 底层机制与避坑`,
      topicEn: `${meta.titleEn} · Deep Dive & Pitfalls`,
      zh: `问到关键点上了！${conceptDeepDive} 顺便给你划两个必避大坑：${course.commonMistakes.join('；')}。`,
      en: `Spot-on follow-up! Under the hood for ${meta.titleEn}, stay sharp against mismatched labels, missing probes, or confusing simulator boundaries with real cluster defaults.`,
      highlightComponents: meta.components3d,
    },
    {
      id: `${baseId}-7-q4`,
      speaker: 'ken',
      phase: 'practice',
      topic: `${course.title} · 动手实践`,
      topicEn: `${meta.titleEn} · Practice`,
      zh: course.verification
        ? `光说不练假把式，这节课我在虚拟集群里亲手验证什么才算过关？`
        : `这节课涉及的特性在浏览器模拟器里能直接校验吗？我接下来怎么巩固最有效？`,
      en: course.verification
        ? `Let’s put it into practice—what do I need to verify in the virtual cluster to pass this lesson?`
        : `Can I run live verification for this lesson in the browser simulator, or how should I practice?`,
      highlightComponents: meta.components3d,
      command: primaryCommand,
      practiceTask: course.verification
        ? {
            id: `${baseId}-verify`,
            promptZh: course.verification.instruction,
            promptEn: `Complete the hands-on cluster task for ${meta.titleEn}.`,
            suggestedCommand: primaryCommand,
            verifyState: ({ resources }) => {
              const passed = course.verification!.verify(resources)
              return passed
                ? {
                    passed: true,
                    messageZh: '验证通过！虚拟集群真实状态已满足本课实验目标。',
                    messageEn:
                      'Verified! Virtual cluster state satisfies the lesson objective.',
                  }
                : {
                    passed: false,
                    messageZh: `尚未达成目标：${course.verification!.instruction}`,
                    messageEn: 'Objective not met yet—follow the steps and verify again.',
                  }
            },
          }
        : undefined,
    },
    {
      id: `${baseId}-8-a4`,
      speaker: 'alex',
      phase: 'summary',
      topic: `${course.title} · 要点总结`,
      topicEn: `${meta.titleEn} · Summary`,
      zh: course.verification
        ? `动手目标在此：${course.verification.instruction} 最后用一句话收尾：${course.summary}`
        : `诚实说明，本课属于原理讲解型（相关资源在模拟器中暂未完整实现）。可以先试跑 ${primaryCommand} 再拿下下方多题型测验。核心收尾：${course.summary}`,
      en: course.verification
        ? `Run the hands-on check with ${primaryCommand}, then ace the multi-format quiz below! Big takeaway for ${meta.titleEn}: master the ${course.diagram.map((d) => d.label).join(' -> ')} flow.`
        : `Full transparency: this lesson is conceptual in our browser simulator. Practice ${primaryCommand} and test yourself with the quiz below to lock in ${meta.titleEn}.`,
      highlightComponents: meta.components3d,
    },
  ]

  return {
    id: baseId,
    refId: course.id,
    category: 'course',
    title: `第 ${course.index} 课：${course.title}`,
    titleEn: `Lesson ${course.index}: ${meta.titleEn}`,
    summary: course.summary,
    summaryEn: `Bilingual dual-speaker lesson for ${meta.titleEn}.`,
    simulationScopeNoteZh: course.verification
      ? undefined
      : '本课为讲解型课程：部分涉及的资源类型或安全/策略机制在浏览器模拟器中尚未完整实现，请结合真实原理说明理解。',
    steps,
    quiz: convertCourseQuizToRich(course, meta.extraQuiz),
  }
}

export const COURSE_TEACHING_SCRIPTS: Record<string, TeachingScript> = Object.fromEntries(
  COURSES.map((course) => [course.id, buildCourseScript(course)])
)

export function getCourseEnrichmentMeta(courseId: string): CourseEnrichmentMeta {
  return (
    COURSE_META_MAP[courseId] ?? {
      titleEn: courseId,
      components3d: ['api-server', 'pod'],
      animationType: 'focus',
      scenarioZh: '生产级 Kubernetes 实战场景。',
      scenarioEn: 'Production Kubernetes practical scenario.',
      kenQuestionZh: '这项能力的核心机制是什么？',
      kenQuestionEn: 'What is the core mechanism here?',
      kenFollowupZh: '有哪些常见误区需要避免？',
      kenFollowupEn: 'What common mistakes should we avoid?',
      extraQuiz: [],
    }
  )
}

/**
 * Dual-speaker teaching briefs for all 28 existing Labs and 20 Fault Scenarios
 * so every interactive module in the lab has complete dialogue & verification coverage.
 */
export const LAB_TEACHING_SCRIPTS: Record<string, TeachingScript> = Object.fromEntries(
  LABS.map((lab) => {
    const id = `lab-${lab.id}`
    const steps: TeachingStep[] = [
      {
        id: `${id}-1-q1`,
        speaker: 'ken',
        phase: 'question',
        topic: lab.title,
        topicEn: lab.id,
        zh: `这次实验「${lab.title}」的实战背景是什么？做好了能拿多少分？`,
        en: `What’s the real-world scenario behind lab "${lab.id}", and how many points is it worth?`,
        highlightComponents: ['api-server', 'pod'],
        animation: { type: 'focus', targetComponent: 'api-server' },
      },
      {
        id: `${id}-2-a1`,
        speaker: 'alex',
        phase: 'principle',
        topic: lab.title,
        topicEn: lab.id,
        zh: `${lab.background} 核心验收目标是：${lab.goal}。通过真实集群状态校验后直接进账 ${lab.scoreOnSuccess} 分！`,
        en: `You’ll earn ${lab.scoreOnSuccess} points once the live virtual etcd state matches every objective—no checkbox shortcuts!`,
        highlightComponents: ['etcd', 'controller-manager'],
      },
      {
        id: `${id}-3-q2`,
        speaker: 'ken',
        phase: 'practice',
        topic: lab.title,
        topicEn: lab.id,
        zh: `如果做到一半卡壳了，有什么不剧透但好用的思路提示吗？`,
        en: `If I get stuck halfway through, what’s a solid hint without spoiling the whole solution?`,
        highlightComponents: ['pod', 'deployment'],
        practiceTask: {
          id: `${id}-verify`,
          promptZh: lab.goal,
          promptEn: `Complete the objective for lab ${lab.id}.`,
          verifyState: ({ resources }) => {
            if (!lab.interactive) {
              return {
                passed: true,
                messageZh:
                  '本实验为概念参考实验（涉及模拟器暂未实现的特性），已完成引导说明。',
                messageEn:
                  'Conceptual reference lab (covers features outside simulator scope).',
              }
            }
            const res = lab.check(resources)
            return {
              passed: res.passed,
              messageZh: res.message,
              messageEn: res.passed
                ? `Lab "${lab.id}" passed verification!`
                : 'Cluster state does not yet satisfy all lab goals.',
            }
          },
        },
      },
      {
        id: `${id}-4-a2`,
        speaker: 'alex',
        phase: 'summary',
        topic: lab.title,
        topicEn: lab.id,
        zh: `给你锦囊：${lab.hints.join('；')}。做完记得去 3D 集群和请求追踪器复盘刚刚触发的完整控制循环！`,
        en: `Follow the step hints in Terminal or YAML Lab, then jump into 3D Cluster and Traces to replay your exact reconciliation loop!`,
        highlightComponents: ['api-server', 'pod'],
      },
    ]

    return [
      lab.id,
      {
        id,
        refId: lab.id,
        category: 'lab',
        title: `实验指导：${lab.title}`,
        titleEn: `Lab Guide: ${lab.id}`,
        summary: lab.background,
        summaryEn: `Interactive lab guide for ${lab.id}.`,
        simulationScopeNoteZh: lab.interactive
          ? undefined
          : '本实验涉及的资源或安全机制当前模拟器暂未实现，提供原理解析与参考 YAML。',
        steps,
      } satisfies TeachingScript,
    ]
  })
)

export const FAULT_TEACHING_SCRIPTS: Record<string, TeachingScript> = Object.fromEntries(
  FAULTS.map((fault) => {
    const id = `fault-${fault.id}`
    const steps: TeachingStep[] = [
      {
        id: `${id}-1-q1`,
        speaker: 'ken',
        phase: 'question',
        topic: fault.title,
        topicEn: fault.id,
        zh: `不好了，监控弹出「${fault.title}」告警！现场长什么样，我是不是该先重启试试？`,
        en: `Uh-oh, an alert for "${fault.id}" just fired! What does it look like—should I just restart everything?`,
        highlightComponents: ['pod', 'worker-node'],
        animation: { type: 'fault-pulse', targetComponent: 'pod' },
      },
      {
        id: `${id}-2-a1`,
        speaker: 'alex',
        phase: 'principle',
        topic: fault.title,
        topicEn: fault.id,
        zh: `千万别盲目重启毁灭现场！先看典型表象：${fault.visualHint} 它的真正根因在于：${fault.description}`,
        en: `Hands off the restart button! Inspect the visible symptom first—blind restarts erase the clues pointing to the real root cause.`,
        highlightComponents: ['kubelet', 'controller-manager'],
      },
      {
        id: `${id}-3-q2`,
        speaker: 'ken',
        phase: 'practice',
        topic: fault.title,
        topicEn: fault.id,
        zh: `那专业 SRE 遇到这种故障，标准的排查和修复连招是什么？`,
        en: `So what’s the pro SRE playbook to diagnose and fix this cleanly?`,
        highlightComponents: ['api-server', 'kubelet'],
      },
      {
        id: `${id}-4-a2`,
        speaker: 'alex',
        phase: 'summary',
        topic: fault.title,
        topicEn: fault.id,
        zh: `按顺序排查：${fault.troubleshooting.join(' → ')}。锁定原因后再精准修复：${fault.fixAdvice.join('；')}！`,
        en: `Follow the ${fault.troubleshooting.length}-step diagnostic path via Events and logs, verify the root cause, then apply the targeted fix!`,
        highlightComponents: ['api-server', 'pod'],
      },
    ]

    return [
      fault.id,
      {
        id,
        refId: fault.id,
        category: 'fault',
        title: `故障排障：${fault.title}`,
        titleEn: `Troubleshooting: ${fault.id}`,
        summary: fault.description,
        summaryEn: `Troubleshooting dialogue for ${fault.id}.`,
        simulationScopeNoteZh: fault.interactive
          ? undefined
          : '该故障涉及的资源或网络/鉴权机制当前模拟器尚未实现，提供排查思路讲解。',
        steps,
      } satisfies TeachingScript,
    ]
  })
)
