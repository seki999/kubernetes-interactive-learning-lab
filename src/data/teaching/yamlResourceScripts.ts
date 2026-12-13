import { COMPLETE_CLUSTER_YAML } from '@/data/completeClusterExample'
import type { KubernetesResource, ResourceKind } from '@/types/k8s'
import type { TeachingScript, TeachingStep } from '@/teaching/types'

export interface YamlFieldDoc {
  field: string
  lines: [number, number]
  meaningZh: string
  meaningEn: string
  required: boolean
  allowedValuesZh: string
  defaultBehaviorZh: string
  relatedResources: string[]
  runtimeImpactZh: string
  commonMistakeZh: string
  highlightComponents: string[]
}

export interface YamlResourceTemplateGuide {
  id: string
  kind: ResourceKind | 'CompleteCluster'
  title: string
  titleEn: string
  yaml: string
  fields: YamlFieldDoc[]
  fillInBlankYaml: string
  fillInBlankHintsZh: string[]
  buggyYaml: string
  bugDescriptionZh: string
  fromScratchPromptZh: string
  verifyApplied: (resources: KubernetesResource[]) => boolean
  simulationNoteZh?: string
}

export const YAML_RESOURCE_GUIDES: YamlResourceTemplateGuide[] = [
  {
    id: 'yaml-pod',
    kind: 'Pod',
    title: 'Pod 清单逐行精讲',
    titleEn: 'Pod Manifest Walkthrough',
    yaml: `apiVersion: v1
kind: Pod
metadata:
  name: web-pod
  namespace: default
  labels:
    app: web-pod
spec:
  containers:
    - name: nginx
      image: nginx:1.27
      ports:
        - containerPort: 80
      resources:
        requests:
          cpu: 100m
          memory: 128Mi
        limits:
          cpu: 500m
          memory: 256Mi`,
    fields: [
      {
        field: 'apiVersion / kind',
        lines: [1, 2],
        meaningZh: '声明 API 组版本为核心组 v1，资源类型为 Pod。',
        meaningEn: 'Declares core API version v1 and resource kind Pod.',
        required: true,
        allowedValuesZh: 'v1 / Pod',
        defaultBehaviorZh: '无默认值，必须显式填写。',
        relatedResources: ['API Server'],
        runtimeImpactZh: 'API Server 依据这两个字段路由到正确的校验器与 etcd 存储路径。',
        commonMistakeZh: '把 Pod 误写成 apps/v1 或拼错大小写（如 pod）。',
        highlightComponents: ['api-server', 'pod'],
      },
      {
        field: 'metadata.name / labels',
        lines: [3, 7],
        meaningZh: '定义 Pod 名称、所属 Namespace 与用于选择器匹配的标签。',
        meaningEn: 'Defines Pod name, Namespace, and selector labels.',
        required: true,
        allowedValuesZh: '小写字母、数字和连字符（DNS-1123 规范）',
        defaultBehaviorZh: 'namespace 省略时默认为 default。',
        relatedResources: ['Namespace', 'Service'],
        runtimeImpactZh: '决定 Pod 唯一键及能否被 Service / ReplicaSet 选中。',
        commonMistakeZh: 'metadata.name 包含大写字母或下划线导致 API Server 校验失败。',
        highlightComponents: ['namespace', 'pod', 'service'],
      },
      {
        field: 'spec.containers',
        lines: [8, 13],
        meaningZh: '定义 Pod 内运行的容器数组，含容器名、镜像和暴露端口。',
        meaningEn:
          'Lists containers inside the Pod including name, image, and containerPort.',
        required: true,
        allowedValuesZh: '至少包含 1 个容器对象，image 为有效镜像地址',
        defaultBehaviorZh:
          'imagePullPolicy 默认在 :latest 时为 Always，指定版本号时为 IfNotPresent。',
        relatedResources: ['Kubelet', 'Container Runtime'],
        runtimeImpactZh:
          'Kubelet 依据 image 拉取镜像并拉起容器进程；镜像不存在会进入 ImagePullBackOff。',
        commonMistakeZh: '忘记写列表短横线 "-" 或把 containerPort 当作自动对外暴露端口。',
        highlightComponents: ['kubelet', 'container-runtime', 'container'],
      },
      {
        field: 'spec.containers[].resources',
        lines: [14, 20],
        meaningZh: '声明容器的最低调度保底资源（requests）和运行上限（limits）。',
        meaningEn: 'Declares scheduling guarantees (requests) and runtime caps (limits).',
        required: false,
        allowedValuesZh: 'CPU 如 100m / 1，内存如 128Mi / 1Gi',
        defaultBehaviorZh:
          '不写则不限制调度配额（QoS 降为 BestEffort），且 HPA 无法计算 CPU 利用率。',
        relatedResources: ['Scheduler', 'Worker Node', 'HPA'],
        runtimeImpactZh: 'Scheduler 过滤节点剩余可分配容量时直接读取 requests。',
        commonMistakeZh: '把内存单位 Mi 写成 m（毫字节）或 requests 大于 limits。',
        highlightComponents: ['scheduler', 'worker-node', 'pod'],
      },
    ],
    fillInBlankYaml: `apiVersion: ___
kind: Pod
metadata:
  name: web-pod-drill
  labels:
    app: web-pod-drill
spec:
  containers:
    - name: nginx
      image: ___`,
    fillInBlankHintsZh: ['填入核心 API 版本：v1', '填入有效镜像：nginx:1.27'],
    buggyYaml: `apiVersion: apps/v1
kind: Pod
metadata:
  name: web-pod-fix
spec:
  containers:
    - name: nginx
      image: nginx:nonexistent`,
    bugDescriptionZh:
      '存在两个错误：1) Pod 的 apiVersion 应为 v1 而不是 apps/v1；2) 镜像名 nginx:nonexistent 会导致 ImagePullBackOff，请改为 nginx:1.27。',
    fromScratchPromptZh:
      '在 default 命名空间编写一个名为 custom-pod 的 Pod，运行 nginx:1.27 并带标签 app: custom-pod，点击“应用配置”验证。',
    verifyApplied: (resources) =>
      resources.some(
        (r) =>
          r.kind === 'Pod' &&
          r.metadata.name === 'custom-pod' &&
          r.status.phase === 'Running'
      ),
  },
  {
    id: 'yaml-deployment',
    kind: 'Deployment',
    title: 'Deployment 清单逐行精讲',
    titleEn: 'Deployment Manifest Walkthrough',
    yaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: demo-web
  namespace: default
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 1
  selector:
    matchLabels:
      app: demo-web
  template:
    metadata:
      labels:
        app: demo-web
    spec:
      containers:
        - name: web
          image: nginx:1.27
          ports:
            - containerPort: 80`,
    fields: [
      {
        field: 'apiVersion / kind',
        lines: [1, 2],
        meaningZh: 'Deployment 属于 apps/v1 API 组。',
        meaningEn: 'Deployment lives in the apps/v1 API group.',
        required: true,
        allowedValuesZh: 'apps/v1 / Deployment',
        defaultBehaviorZh: '必须显式指定。',
        relatedResources: ['API Server', 'Controller Manager'],
        runtimeImpactZh: '注册到 Deployment Controller 监听列表。',
        commonMistakeZh: '误写成 apiVersion: v1。',
        highlightComponents: ['api-server', 'deployment'],
      },
      {
        field: 'spec.replicas & strategy',
        lines: [6, 12],
        meaningZh:
          '声明期望副本数以及滚动更新时的最大超额（maxSurge）与最大不可用数（maxUnavailable）。',
        meaningEn:
          'Sets desired replicas plus rolling update maxSurge and maxUnavailable.',
        required: false,
        allowedValuesZh:
          'replicas 为非负整数；maxSurge/maxUnavailable 支持整数或百分比（如 25%）',
        defaultBehaviorZh: 'replicas 默认 1，strategy 默认 RollingUpdate (25%/25%)。',
        relatedResources: ['ReplicaSet', 'Pod'],
        runtimeImpactZh: '控制发版节奏，避免旧副本全停机或瞬间占用过多节点资源。',
        commonMistakeZh: '同时把 maxSurge 和 maxUnavailable 设为 0 导致更新完全卡死。',
        highlightComponents: ['deployment', 'replicaset', 'pod'],
      },
      {
        field: 'spec.selector.matchLabels',
        lines: [13, 15],
        meaningZh: '定义控制器如何认领属于自己的 ReplicaSet 与 Pod。',
        meaningEn: 'Defines how Deployment matches its owned ReplicaSets and Pods.',
        required: true,
        allowedValuesZh: '必须与 spec.template.metadata.labels 完全兼容',
        defaultBehaviorZh: '创建后不可修改（Immutable）。',
        relatedResources: ['ReplicaSet', 'Pod'],
        runtimeImpactZh: '若与模板标签不一致，API Server 会直接拒绝创建。',
        commonMistakeZh:
          '修改了 template.metadata.labels 却忘了同步改 selector.matchLabels。',
        highlightComponents: ['deployment', 'replicaset'],
      },
      {
        field: 'spec.template',
        lines: [16, 25],
        meaningZh: 'Pod 模板：任何字段变更都会生成新的 ReplicaSet 触发滚动更新。',
        meaningEn:
          'Pod template: mutating it triggers a new ReplicaSet and rolling update.',
        required: true,
        allowedValuesZh: '标准 Pod metadata + spec',
        defaultBehaviorZh: '每次变更递增 revision 注解。',
        relatedResources: ['ReplicaSet', 'Pod', 'Scheduler'],
        runtimeImpactZh: '决定实际被调度的容器镜像、探针、资源配额和挂载卷。',
        commonMistakeZh:
          '只改了 Deployment metadata.labels 而没改 template，以为会触发重启。',
        highlightComponents: ['replicaset', 'pod', 'scheduler'],
      },
    ],
    fillInBlankYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: drill-deploy
spec:
  replicas: ___
  selector:
    matchLabels:
      app: drill-deploy
  template:
    metadata:
      labels:
        app: ___
    spec:
      containers:
        - name: web
          image: nginx:1.27`,
    fillInBlankHintsZh: [
      '填入期望副本数如 2',
      '标签值必须与 selector 匹配：drill-deploy',
    ],
    buggyYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: buggy-deploy
spec:
  replicas: 2
  selector:
    matchLabels:
      app: frontend
  template:
    metadata:
      labels:
        app: backend
    spec:
      containers:
        - name: web
          image: nginx:1.27`,
    bugDescriptionZh:
      'selector.matchLabels (app: frontend) 与 template.metadata.labels (app: backend) 不匹配，会导致校验报错！请统一二者标签。',
    fromScratchPromptZh:
      '编写一个名为 web-app 的 Deployment，replicas 为 2，镜像为 nginx:1.27 并应用到虚拟集群。',
    verifyApplied: (resources) =>
      resources.some(
        (r) =>
          r.kind === 'Deployment' &&
          r.metadata.name === 'web-app' &&
          r.spec.replicas === 2
      ),
  },
  {
    id: 'yaml-replicaset',
    kind: 'ReplicaSet',
    title: 'ReplicaSet 清单逐行精讲',
    titleEn: 'ReplicaSet Manifest Walkthrough',
    yaml: `apiVersion: apps/v1
kind: ReplicaSet
metadata:
  name: demo-rs
  namespace: default
spec:
  replicas: 2
  selector:
    matchLabels:
      tier: demo-rs
  template:
    metadata:
      labels:
        tier: demo-rs
    spec:
      containers:
        - name: app
          image: nginx:1.27`,
    fields: [
      {
        field: 'spec.replicas',
        lines: [6, 7],
        meaningZh: '期望维持的 Pod 副本数。',
        meaningEn: 'Desired number of matching Pods.',
        required: true,
        allowedValuesZh: '非负整数',
        defaultBehaviorZh: '默认 1。',
        relatedResources: ['Pod', 'Controller Manager'],
        runtimeImpactZh: '少于期望自动补建，多于期望自动缩容。',
        commonMistakeZh: '生产环境直接裸建 ReplicaSet 而失去滚动更新和回滚能力。',
        highlightComponents: ['replicaset', 'pod'],
      },
      {
        field: 'spec.selector & template',
        lines: [8, 18],
        meaningZh: '标签选择器与 Pod 创建模板。',
        meaningEn: 'Label selector and Pod template.',
        required: true,
        allowedValuesZh: 'selector 必须匹配 template.metadata.labels',
        defaultBehaviorZh: '无默认 selector。',
        relatedResources: ['Pod'],
        runtimeImpactZh: '决定哪些已有 Pod 被计入当前副本数。',
        commonMistakeZh: '选择器过于宽泛误把别的业务的 Pod 纳入管辖。',
        highlightComponents: ['replicaset', 'pod'],
      },
    ],
    fillInBlankYaml: `apiVersion: apps/v1
kind: ReplicaSet
metadata:
  name: drill-rs
spec:
  replicas: ___
  selector:
    matchLabels:
      tier: ___
  template:
    metadata:
      labels:
        tier: drill-rs
    spec:
      containers:
        - name: app
          image: nginx:1.27`,
    fillInBlankHintsZh: ['填入副本数 2', '填入与模板一致的标签值 drill-rs'],
    buggyYaml: `apiVersion: v1
kind: ReplicaSet
metadata:
  name: fix-rs
spec:
  replicas: 2
  selector:
    matchLabels:
      tier: fix-rs
  template:
    metadata:
      labels:
        tier: fix-rs
    spec:
      containers:
        - name: app
          image: nginx:1.27`,
    bugDescriptionZh: 'ReplicaSet 的 apiVersion 必须是 apps/v1，而不是 v1。',
    fromScratchPromptZh: '创建一个名为 custom-rs、replicas 为 2 的 ReplicaSet 并应用。',
    verifyApplied: (resources) =>
      resources.some((r) => r.kind === 'ReplicaSet' && r.metadata.name === 'custom-rs'),
  },
  {
    id: 'yaml-statefulset',
    kind: 'StatefulSet',
    title: 'StatefulSet 清单逐行精讲',
    titleEn: 'StatefulSet Manifest Walkthrough',
    yaml: `apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: redis-sts
  namespace: default
spec:
  serviceName: redis-headless
  replicas: 2
  selector:
    matchLabels:
      app: redis-sts
  template:
    metadata:
      labels:
        app: redis-sts
    spec:
      containers:
        - name: redis
          image: redis:7.2`,
    fields: [
      {
        field: 'spec.serviceName',
        lines: [6, 7],
        meaningZh: '关联的 Headless Service 名称，用于提供稳定的 Pod 网络标识。',
        meaningEn: 'Governing Service name providing stable network identity.',
        required: true,
        allowedValuesZh: '同命名空间 Service 名称',
        defaultBehaviorZh: '无默认。',
        relatedResources: ['Service', 'Pod'],
        runtimeImpactZh:
          '真实集群中用于生成 <pod>.<service>.<ns>.svc.cluster.local DNS 记录。',
        commonMistakeZh: '漏写 serviceName 导致 StatefulSet 校验失败。',
        highlightComponents: ['statefulset', 'service'],
      },
      {
        field: 'spec.replicas & template',
        lines: [8, 19],
        meaningZh: '声明有序副本数（创建 redis-sts-0、redis-sts-1）与容器模板。',
        meaningEn: 'Declares ordinal replica count and Pod template.',
        required: true,
        allowedValuesZh: '非负整数',
        defaultBehaviorZh: '默认 1。',
        relatedResources: ['Pod', 'PVC'],
        runtimeImpactZh: 'Pod 按固定序号命名且删除后同名自愈。',
        commonMistakeZh:
          '以为删除 redis-sts-0 会变成随机名字——它一定会以 redis-sts-0 重建。',
        highlightComponents: ['statefulset', 'pod'],
      },
    ],
    fillInBlankYaml: `apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: cache-sts
spec:
  serviceName: ___
  replicas: ___
  selector:
    matchLabels:
      app: cache-sts
  template:
    metadata:
      labels:
        app: cache-sts
    spec:
      containers:
        - name: redis
          image: redis:7.2`,
    fillInBlankHintsZh: ['填入 Service 名称如 cache-svc', '填入副本数如 2'],
    buggyYaml: `apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: fix-sts
spec:
  replicas: 2
  selector:
    matchLabels:
      app: fix-sts
  template:
    metadata:
      labels:
        app: fix-sts
    spec:
      containers:
        - name: db
          image: mysql:8.0`,
    bugDescriptionZh:
      '缺少必填字段 spec.serviceName，请补充如 serviceName: fix-sts-svc。',
    fromScratchPromptZh: '创建一个名为 db-sts、replicas 为 2 的 StatefulSet 并应用。',
    verifyApplied: (resources) =>
      resources.some((r) => r.kind === 'StatefulSet' && r.metadata.name === 'db-sts'),
    simulationNoteZh:
      '轻量版模拟：支持稳定序号命名与同名自愈，不模拟 OrderedReady 顺序等待与 Headless DNS。',
  },
  {
    id: 'yaml-daemonset',
    kind: 'DaemonSet',
    title: 'DaemonSet 清单逐行精讲',
    titleEn: 'DaemonSet Manifest Walkthrough',
    yaml: `apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: log-collector
  namespace: default
spec:
  selector:
    matchLabels:
      app: log-collector
  template:
    metadata:
      labels:
        app: log-collector
    spec:
      containers:
        - name: fluent-bit
          image: fluent/fluent-bit:2.2`,
    fields: [
      {
        field: 'spec.selector & template',
        lines: [6, 17],
        meaningZh:
          'DaemonSet 没有 replicas 字段，只通过选择器与模板在每个匹配节点运行 1 个 Pod。',
        meaningEn:
          'DaemonSet has no replicas field—runs exactly one Pod per eligible Node.',
        required: true,
        allowedValuesZh: 'matchLabels 匹配 template.metadata.labels',
        defaultBehaviorZh: '自动覆盖全部健康且满足调度条件的 Node。',
        relatedResources: ['Node', 'Pod'],
        runtimeImpactZh: '节点新增时自动补建，节点移除时自动清理。',
        commonMistakeZh: '试图给 DaemonSet 写 spec.replicas 或绑定 HPA。',
        highlightComponents: ['daemonset', 'worker-node', 'pod'],
      },
    ],
    fillInBlankYaml: `apiVersion: apps/v1
kind: ___
metadata:
  name: node-monitor
spec:
  selector:
    matchLabels:
      app: ___
  template:
    metadata:
      labels:
        app: node-monitor
    spec:
      containers:
        - name: exporter
          image: prom/node-exporter:v1.8`,
    fillInBlankHintsZh: ['填入 DaemonSet', '填入 node-monitor'],
    buggyYaml: `apiVersion: v1
kind: DaemonSet
metadata:
  name: fix-ds
spec:
  selector:
    matchLabels:
      app: fix-ds
  template:
    metadata:
      labels:
        app: wrong-label
    spec:
      containers:
        - name: agent
          image: busybox:1.36`,
    bugDescriptionZh:
      'apiVersion 应为 apps/v1，且 template.metadata.labels.app 必须与 selector (fix-ds) 一致。',
    fromScratchPromptZh:
      '创建一个名为 agent-ds 的 DaemonSet 并应用到集群，观察每个 Node 上自动出现的 Pod。',
    verifyApplied: (resources) =>
      resources.some((r) => r.kind === 'DaemonSet' && r.metadata.name === 'agent-ds'),
  },
  {
    id: 'yaml-service',
    kind: 'Service',
    title: 'Service 清单逐行精讲',
    titleEn: 'Service Manifest Walkthrough',
    yaml: `apiVersion: v1
kind: Service
metadata:
  name: demo-web-svc
  namespace: default
spec:
  type: ClusterIP
  selector:
    app: demo-web
  ports:
    - port: 80
      targetPort: 80
      protocol: TCP`,
    fields: [
      {
        field: 'spec.type',
        lines: [6, 7],
        meaningZh: '声明 Service 暴露方式。',
        meaningEn: 'Declares Service exposure mode.',
        required: false,
        allowedValuesZh: 'ClusterIP | NodePort | LoadBalancer',
        defaultBehaviorZh: '省略时默认 ClusterIP。',
        relatedResources: ['kube-proxy', 'Ingress'],
        runtimeImpactZh: '决定是否分配节点端口或外部入口。',
        commonMistakeZh: '不需要外网暴露的内部数据库误用了 NodePort/LoadBalancer。',
        highlightComponents: ['service', 'kube-proxy'],
      },
      {
        field: 'spec.selector',
        lines: [8, 9],
        meaningZh: '按标签动态匹配同一命名空间下的后端 Pod。',
        meaningEn: 'Matches ready backend Pods by label in the same Namespace.',
        required: false,
        allowedValuesZh: '键值对映射',
        defaultBehaviorZh: '无 selector 时不会自动生成 Endpoints。',
        relatedResources: ['Endpoints', 'Pod'],
        runtimeImpactZh:
          'Endpoint Controller 实时把匹配且 Ready 的 Pod IP 写入 Endpoints。',
        commonMistakeZh:
          'selector 标签拼错导致 Service 正常创建但 Endpoints 为空、流量全不通。',
        highlightComponents: ['service', 'endpoints', 'pod'],
      },
      {
        field: 'spec.ports',
        lines: [10, 13],
        meaningZh: '映射 Service 监听端口（port）与后端容器端口（targetPort）。',
        meaningEn: 'Maps Service port to backend container targetPort.',
        required: true,
        allowedValuesZh: '1–65535，protocol 支持 TCP/UDP',
        defaultBehaviorZh: 'targetPort 省略时默认等于 port。',
        relatedResources: ['Pod', 'Container'],
        runtimeImpactZh: '决定流量转发目标端口。',
        commonMistakeZh: '容器实际监听 8080 却把 targetPort 错配成 80。',
        highlightComponents: ['service', 'pod'],
      },
    ],
    fillInBlankYaml: `apiVersion: v1
kind: Service
metadata:
  name: web-svc-drill
spec:
  type: ___
  selector:
    app: demo-web
  ports:
    - port: 80
      targetPort: ___`,
    fillInBlankHintsZh: ['填入 ClusterIP 或 NodePort', '填入容器端口 80'],
    buggyYaml: `apiVersion: apps/v1
kind: Service
metadata:
  name: fix-svc
spec:
  type: ClusterIP
  selector:
    app: demo-web
  ports: []`,
    bugDescriptionZh:
      'Service 属于核心组 v1（非 apps/v1），且 ports 不能为空，需至少声明一个端口映射。',
    fromScratchPromptZh:
      '创建一个名为 custom-svc、类型为 NodePort、port 为 80 的 Service 并应用。',
    verifyApplied: (resources) =>
      resources.some(
        (r) =>
          r.kind === 'Service' &&
          r.metadata.name === 'custom-svc' &&
          r.spec.type === 'NodePort'
      ),
  },
  {
    id: 'yaml-endpoints',
    kind: 'Endpoints',
    title: 'Endpoints 清单逐行精讲',
    titleEn: 'Endpoints Manifest Walkthrough',
    yaml: `apiVersion: v1
kind: Endpoints
metadata:
  name: external-api
  namespace: default
addresses:
  - ip: 10.244.0.18
    podName: manual-backend`,
    fields: [
      {
        field: 'metadata.name & addresses',
        lines: [1, 8],
        meaningZh: '与同名无 selector Service 关联，显式记录后端 IP 地址集合。',
        meaningEn: 'Pairs with a same-named selector-less Service to define backend IPs.',
        required: true,
        allowedValuesZh: '有效 IP 地址列表',
        defaultBehaviorZh:
          '带 selector 的 Service 会由 Endpoint Controller 自动覆盖同名 Endpoints。',
        relatedResources: ['Service', 'Pod', 'kube-proxy'],
        runtimeImpactZh: 'kube-proxy 直接读取 Endpoints 地址列表做流量转发。',
        commonMistakeZh:
          '手工修改由 selector Service 自动托管的 Endpoints，下一轮调谐立刻会被覆盖。',
        highlightComponents: ['endpoints', 'service', 'kube-proxy'],
      },
    ],
    fillInBlankYaml: `apiVersion: v1
kind: ___
metadata:
  name: external-api-drill
addresses:
  - ip: ___`,
    fillInBlankHintsZh: ['填入 Endpoints', '填入后端 IP 如 10.244.0.25'],
    buggyYaml: `apiVersion: apps/v1
kind: Endpoints
metadata:
  name: fix-ep`,
    bugDescriptionZh: 'Endpoints 属于核心组 v1，请修正 apiVersion 并补充 addresses。',
    fromScratchPromptZh: '创建一个名为 custom-ep 的 Endpoints 资源并应用。',
    verifyApplied: (resources) =>
      resources.some((r) => r.kind === 'Endpoints' && r.metadata.name === 'custom-ep'),
  },
  {
    id: 'yaml-ingress',
    kind: 'Ingress',
    title: 'Ingress 清单逐行精讲',
    titleEn: 'Ingress Manifest Walkthrough',
    yaml: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web-ingress
  namespace: learning-lab
spec:
  rules:
    - host: app.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: learning-web
                port:
                  number: 80`,
    fields: [
      {
        field: 'apiVersion / kind',
        lines: [1, 2],
        meaningZh: 'Ingress 稳定版位于 networking.k8s.io/v1。',
        meaningEn: 'Stable Ingress lives in networking.k8s.io/v1.',
        required: true,
        allowedValuesZh: 'networking.k8s.io/v1 / Ingress',
        defaultBehaviorZh: '旧版 extensions/v1beta1 已在 K8s 1.22+ 移除。',
        relatedResources: ['Service'],
        runtimeImpactZh: 'API Server 校验规则结构。',
        commonMistakeZh: '从过时教程复制 extensions/v1beta1 导致新集群报错。',
        highlightComponents: ['ingress', 'api-server'],
      },
      {
        field: 'spec.rules[].http.paths[].backend',
        lines: [7, 17],
        meaningZh:
          '按域名（host）和路径（path + pathType）把七层流量指向同命名空间 Service。',
        meaningEn:
          'Maps host + path + pathType to a backend Service in the same Namespace.',
        required: true,
        allowedValuesZh: 'pathType: Prefix | Exact | ImplementationSpecific',
        defaultBehaviorZh: '无默认 backend，必须存在目标 Service。',
        relatedResources: ['Service', 'Endpoints'],
        runtimeImpactZh:
          '本模拟器静态校验目标 Service 是否存在，不存在会在 status 和 Events 告警。',
        commonMistakeZh: '引用的 Service 名称拼错或位于不同 Namespace。',
        highlightComponents: ['ingress', 'service'],
      },
    ],
    fillInBlankYaml: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: drill-ingress
  namespace: learning-lab
spec:
  rules:
    - host: ___
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: ___
                port:
                  number: 80`,
    fillInBlankHintsZh: [
      '填入域名如 drill.example.com',
      '填入同命名空间存在的 Service：learning-web',
    ],
    buggyYaml: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: fix-ingress
  namespace: learning-lab
spec:
  rules:
    - host: fix.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: missing-service
                port:
                  number: 80`,
    bugDescriptionZh:
      'backend.service.name 指向了不存在的 missing-service，请改为 learning-web 使校验通过。',
    fromScratchPromptZh:
      '在 learning-lab 命名空间创建名为 custom-ingress 的 Ingress，将流量路由到 learning-web:80。',
    verifyApplied: (resources) =>
      resources.some(
        (r) =>
          r.kind === 'Ingress' &&
          r.metadata.name === 'custom-ingress' &&
          !r.status.message
      ),
    simulationNoteZh:
      '本模拟器校验 backend Service 存在性并绘制 3D/2D 路由线，不运行真实七层反向代理。',
  },
  {
    id: 'yaml-configmap',
    kind: 'ConfigMap',
    title: 'ConfigMap 清单逐行精讲',
    titleEn: 'ConfigMap Manifest Walkthrough',
    yaml: `apiVersion: v1
kind: ConfigMap
metadata:
  name: app-settings
  namespace: default
data:
  LOG_LEVEL: info
  FEATURE_FLAG: "true"`,
    fields: [
      {
        field: 'data',
        lines: [6, 8],
        meaningZh: '以字符串键值对保存非敏感应用配置。',
        meaningEn: 'Stores non-sensitive configuration as string key-value pairs.',
        required: false,
        allowedValuesZh: '所有 value 必须是字符串（布尔或数字请加引号）',
        defaultBehaviorZh: '空对象 {}。',
        relatedResources: ['Pod', 'Namespace'],
        runtimeImpactZh: '被同命名空间 Pod 通过 env/envFrom 或 volume 挂载读取。',
        commonMistakeZh:
          '把 true 或 8080 不加引号直接写进 data，YAML 解析成布尔/数字而非字符串。',
        highlightComponents: ['configmap', 'pod'],
      },
    ],
    fillInBlankYaml: `apiVersion: v1
kind: ConfigMap
metadata:
  name: drill-cm
data:
  APP_MODE: ___`,
    fillInBlankHintsZh: ['填入字符串值如 production'],
    buggyYaml: `apiVersion: apps/v1
kind: ConfigMap
metadata:
  name: fix-cm
data:
  ENV: dev`,
    bugDescriptionZh: 'ConfigMap 属于核心组 v1，请将 apiVersion 从 apps/v1 改为 v1。',
    fromScratchPromptZh:
      '创建一个名为 custom-cm 的 ConfigMap，至少包含一个配置键值并应用。',
    verifyApplied: (resources) =>
      resources.some((r) => r.kind === 'ConfigMap' && r.metadata.name === 'custom-cm'),
  },
  {
    id: 'yaml-secret',
    kind: 'Secret',
    title: 'Secret 清单逐行精讲',
    titleEn: 'Secret Manifest Walkthrough',
    yaml: `apiVersion: v1
kind: Secret
metadata:
  name: api-credentials
  namespace: default
type: Opaque
data:
  TOKEN: c2VjcmV0LXRva2Vu`,
    fields: [
      {
        field: 'type & data',
        lines: [6, 8],
        meaningZh: 'type 标明凭据用途，data 存放 Base64 编码的敏感键值对。',
        meaningEn: 'type classifies secret purpose; data holds Base64-encoded values.',
        required: false,
        allowedValuesZh: 'Opaque | kubernetes.io/tls | kubernetes.io/dockerconfigjson',
        defaultBehaviorZh: 'type 默认 Opaque。',
        relatedResources: ['Pod', 'Namespace'],
        runtimeImpactZh: '供 Pod 以内存卷或环境变量注入，需配合 RBAC 与静态加密保护。',
        commonMistakeZh:
          '误以为 Base64 就是加密并把 Secret YAML 明文提交到公开 Git 仓库。',
        highlightComponents: ['secret', 'pod'],
      },
    ],
    fillInBlankYaml: `apiVersion: v1
kind: Secret
metadata:
  name: drill-secret
type: ___
data:
  KEY: ___`,
    fillInBlankHintsZh: ['填入 Opaque', '填入 Base64 字符串如 dGVzdA=='],
    buggyYaml: `apiVersion: apps/v1
kind: Secret
metadata:
  name: fix-secret
type: Opaque
data:
  PASSWORD: cGFzcw==`,
    bugDescriptionZh: 'Secret 属于核心组 v1，而不是 apps/v1。',
    fromScratchPromptZh: '创建一个名为 custom-secret 的 Secret 并应用到虚拟集群。',
    verifyApplied: (resources) =>
      resources.some((r) => r.kind === 'Secret' && r.metadata.name === 'custom-secret'),
  },
  {
    id: 'yaml-pvc',
    kind: 'PersistentVolumeClaim',
    title: 'PVC 清单逐行精讲',
    titleEn: 'PVC Manifest Walkthrough',
    yaml: `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: app-storage-pvc
  namespace: default
spec:
  storageClassName: local-lab
  accessModes:
    - ReadWriteOnce
  storageRequest: 1Gi`,
    fields: [
      {
        field: 'spec.storageClassName / accessModes / storageRequest',
        lines: [6, 10],
        meaningZh: '声明所需存储类别、访问模式和最小容量，控制器据此寻找匹配的 PV。',
        meaningEn:
          'Declares StorageClass, accessModes, and capacity request for PV binding.',
        required: true,
        allowedValuesZh: 'ReadWriteOnce | ReadOnlyMany | ReadWriteMany；容量如 1Gi、5Gi',
        defaultBehaviorZh: '找不到匹配 PV 时保持 Pending 状态。',
        relatedResources: ['PersistentVolume', 'Pod'],
        runtimeImpactZh: 'PVC Controller 匹配成功后状态变为 Bound，Pod 才能正常挂载。',
        commonMistakeZh:
          'storageClassName 与现有 PV 不一致，或者申请容量大于所有空闲 PV。',
        highlightComponents: ['pvc', 'pv', 'pod'],
      },
    ],
    fillInBlankYaml: `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: drill-pvc
spec:
  storageClassName: ___
  accessModes:
    - ReadWriteOnce
  storageRequest: ___`,
    fillInBlankHintsZh: ['填入存储类如 local-lab', '填入容量如 1Gi'],
    buggyYaml: `apiVersion: apps/v1
kind: PersistentVolumeClaim
metadata:
  name: fix-pvc
spec:
  storageClassName: local-lab
  accessModes:
    - ReadWriteOnce
  storageRequest: 1Gi`,
    bugDescriptionZh: 'PersistentVolumeClaim 属于核心组 v1，请更正 apiVersion。',
    fromScratchPromptZh: '创建一个名为 custom-pvc 的 PersistentVolumeClaim 并应用。',
    verifyApplied: (resources) =>
      resources.some(
        (r) => r.kind === 'PersistentVolumeClaim' && r.metadata.name === 'custom-pvc'
      ),
  },
  {
    id: 'yaml-pv',
    kind: 'PersistentVolume',
    title: 'PV 清单逐行精讲',
    titleEn: 'PV Manifest Walkthrough',
    yaml: `apiVersion: v1
kind: PersistentVolume
metadata:
  name: lab-extra-pv
spec:
  storageClassName: local-lab
  accessModes:
    - ReadWriteOnce
  capacity: 5Gi`,
    fields: [
      {
        field: 'spec.capacity / accessModes / storageClassName',
        lines: [5, 9],
        meaningZh:
          'PV 是集群级资源（无 namespace），描述管理员提供的底层存储容量与模式。',
        meaningEn:
          'Cluster-scoped PV describing capacity, access modes, and StorageClass.',
        required: true,
        allowedValuesZh: 'capacity 如 5Gi / 10Gi；accessModes 列表',
        defaultBehaviorZh: '新建后处于 Available 状态，等待匹配 PVC。',
        relatedResources: ['PersistentVolumeClaim'],
        runtimeImpactZh: '与满足条件的 PVC 一对一绑定后状态变为 Bound。',
        commonMistakeZh:
          '给集群级 PV 强行写 namespace，或忘记设置与 PVC 一致的 storageClassName。',
        highlightComponents: ['pv', 'pvc'],
      },
    ],
    fillInBlankYaml: `apiVersion: v1
kind: PersistentVolume
metadata:
  name: drill-pv
spec:
  storageClassName: local-lab
  accessModes:
    - ___
  capacity: ___`,
    fillInBlankHintsZh: ['填入 ReadWriteOnce', '填入容量如 5Gi'],
    buggyYaml: `apiVersion: apps/v1
kind: PersistentVolume
metadata:
  name: fix-pv
spec:
  storageClassName: local-lab
  accessModes:
    - ReadWriteOnce
  capacity: 5Gi`,
    bugDescriptionZh: 'PersistentVolume 的 apiVersion 应为 v1。',
    fromScratchPromptZh:
      '创建一个名为 custom-pv、容量为 5Gi 的 PersistentVolume 并应用。',
    verifyApplied: (resources) =>
      resources.some(
        (r) => r.kind === 'PersistentVolume' && r.metadata.name === 'custom-pv'
      ),
  },
  {
    id: 'yaml-job',
    kind: 'Job',
    title: 'Job 清单逐行精讲',
    titleEn: 'Job Manifest Walkthrough',
    yaml: `apiVersion: batch/v1
kind: Job
metadata:
  name: db-migration
  namespace: default
spec:
  completions: 2
  parallelism: 1
  backoffLimit: 3
  template:
    spec:
      containers:
        - name: migrate
          image: busybox:1.36`,
    fields: [
      {
        field: 'apiVersion / completions / parallelism / backoffLimit',
        lines: [1, 9],
        meaningZh: 'batch/v1 下的 Job 控制目标成功次数、并行度和失败重试上限。',
        meaningEn:
          'batch/v1 Job configures target completions, parallelism, and retry backoffLimit.',
        required: true,
        allowedValuesZh: 'completions >= 1, parallelism >= 1, backoffLimit >= 0',
        defaultBehaviorZh:
          'completions 默认 1，parallelism 默认 1，backoffLimit 默认 6。',
        relatedResources: ['Pod', 'CronJob'],
        runtimeImpactZh:
          'Job Controller 持续创建任务 Pod 直到成功数达标或触达 backoffLimit。',
        commonMistakeZh: '把 apiVersion 写成 apps/v1（正确应为 batch/v1）。',
        highlightComponents: ['job', 'pod'],
      },
    ],
    fillInBlankYaml: `apiVersion: ___
kind: Job
metadata:
  name: drill-job
spec:
  completions: ___
  template:
    spec:
      containers:
        - name: worker
          image: busybox:1.36`,
    fillInBlankHintsZh: ['填入 batch/v1', '填入目标完成数如 2'],
    buggyYaml: `apiVersion: apps/v1
kind: Job
metadata:
  name: fix-job
spec:
  completions: 1
  template:
    spec:
      containers:
        - name: worker
          image: busybox:1.36`,
    bugDescriptionZh: 'Job 属于 batch/v1 API 组，不是 apps/v1。',
    fromScratchPromptZh: '创建一个名为 custom-job、completions 为 2 的 Job 并应用。',
    verifyApplied: (resources) =>
      resources.some((r) => r.kind === 'Job' && r.metadata.name === 'custom-job'),
  },
  {
    id: 'yaml-cronjob',
    kind: 'CronJob',
    title: 'CronJob 清单逐行精讲',
    titleEn: 'CronJob Manifest Walkthrough',
    yaml: `apiVersion: batch/v1
kind: CronJob
metadata:
  name: nightly-backup
  namespace: default
spec:
  schedule: "0 3 * * *"
  suspend: false
  concurrencyPolicy: Forbid
  jobTemplate:
    spec:
      template:
        spec:
          containers:
            - name: backup
              image: busybox:1.36`,
    fields: [
      {
        field: 'spec.schedule / suspend / concurrencyPolicy',
        lines: [6, 9],
        meaningZh: '定义 5 位 Cron 计划、是否暂停以及并发任务冲突策略。',
        meaningEn:
          'Configures 5-field Cron schedule, suspend toggle, and concurrency policy.',
        required: true,
        allowedValuesZh: 'concurrencyPolicy: Allow | Forbid | Replace',
        defaultBehaviorZh: 'suspend 默认 false，concurrencyPolicy 默认 Allow。',
        relatedResources: ['Job', 'Pod'],
        runtimeImpactZh: '决定何时触发新 Job 及旧 Job 未完成时的处理方式。',
        commonMistakeZh: 'Cron 表达式未加引号导致 * 被 YAML 误解析为别名锚点。',
        highlightComponents: ['cronjob', 'job'],
      },
    ],
    fillInBlankYaml: `apiVersion: batch/v1
kind: CronJob
metadata:
  name: drill-cron
spec:
  schedule: "___"
  concurrencyPolicy: ___
  jobTemplate:
    spec:
      template:
        spec:
          containers:
            - name: task
              image: busybox:1.36`,
    fillInBlankHintsZh: [
      '填入 5 位 Cron 如 */10 * * * *',
      '填入 Forbid / Allow / Replace',
    ],
    buggyYaml: `apiVersion: apps/v1
kind: CronJob
metadata:
  name: fix-cron
spec:
  schedule: "*/5 * * * *"
  jobTemplate:
    spec:
      template:
        spec:
          containers:
            - name: task
              image: busybox:1.36`,
    bugDescriptionZh: 'CronJob 属于 batch/v1，而不是 apps/v1。',
    fromScratchPromptZh: '创建一个名为 custom-cronjob 的 CronJob 并应用。',
    verifyApplied: (resources) =>
      resources.some((r) => r.kind === 'CronJob' && r.metadata.name === 'custom-cronjob'),
  },
  {
    id: 'yaml-hpa',
    kind: 'HorizontalPodAutoscaler',
    title: 'HPA 清单逐行精讲',
    titleEn: 'HPA Manifest Walkthrough',
    yaml: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: demo-web-hpa
  namespace: learning-lab
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: learning-web
  minReplicas: 2
  maxReplicas: 6
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70`,
    fields: [
      {
        field: 'spec.scaleTargetRef',
        lines: [6, 10],
        meaningZh: '指向被自动扩缩容的目标工作负载（Deployment 或 StatefulSet）。',
        meaningEn: 'Points to the target Deployment or StatefulSet to scale.',
        required: true,
        allowedValuesZh: 'kind: Deployment | StatefulSet',
        defaultBehaviorZh: 'DaemonSet 会被拒绝。',
        relatedResources: ['Deployment', 'StatefulSet'],
        runtimeImpactZh: 'HPA 控制器根据指标直接改写目标的 spec.replicas。',
        commonMistakeZh: '把 scaleTargetRef 指向 DaemonSet 或写错目标名称。',
        highlightComponents: ['hpa', 'deployment'],
      },
      {
        field: 'spec.minReplicas / maxReplicas / metrics',
        lines: [11, 19],
        meaningZh: '规定副本数上下界以及触发扩缩容的指标目标（如 CPU 平均利用率 70%）。',
        meaningEn:
          'Sets replica bounds and target metric threshold (e.g. 70% CPU utilization).',
        required: true,
        allowedValuesZh:
          'maxReplicas >= minReplicas >= 1；metrics 支持 Resource/Pods/Object/External',
        defaultBehaviorZh: 'minReplicas 默认 1。',
        relatedResources: ['Pod', 'Deployment'],
        runtimeImpactZh: '目标 Pod 必须配置 requests.cpu 才能计算 Utilization。',
        commonMistakeZh: '容器没配 resources.requests.cpu 导致 HPA 指标无法计算。',
        highlightComponents: ['hpa', 'pod'],
      },
    ],
    fillInBlankYaml: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: drill-hpa
  namespace: learning-lab
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: ___
  minReplicas: 2
  maxReplicas: ___
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70`,
    fillInBlankHintsZh: ['填入目标 Deployment：learning-web', '填入最大副本数如 5'],
    buggyYaml: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: fix-hpa
  namespace: learning-lab
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: DaemonSet
    name: node-agent
  minReplicas: 2
  maxReplicas: 5`,
    bugDescriptionZh:
      'HPA 不支持对 DaemonSet 扩缩容！请将 scaleTargetRef 改为 Deployment / learning-web 并加上 metrics。',
    fromScratchPromptZh:
      '在 learning-lab 命名空间为 learning-web 创建名为 custom-hpa 的 HPA（maxReplicas >= 4）。',
    verifyApplied: (resources) =>
      resources.some(
        (r) => r.kind === 'HorizontalPodAutoscaler' && r.metadata.name === 'custom-hpa'
      ),
  },
  {
    id: 'yaml-namespace',
    kind: 'Namespace',
    title: 'Namespace 清单逐行精讲',
    titleEn: 'Namespace Manifest Walkthrough',
    yaml: `apiVersion: v1
kind: Namespace
metadata:
  name: staging
  labels:
    env: staging`,
    fields: [
      {
        field: 'metadata.name & labels',
        lines: [1, 6],
        meaningZh: '创建集群级逻辑命名空间，常用于区分环境或业务团队。',
        meaningEn:
          'Creates a cluster-scoped logical Namespace for environment/team scoping.',
        required: true,
        allowedValuesZh: 'DNS 标签小写字母与连字符',
        defaultBehaviorZh: '创建后 status.phase 为 Active。',
        relatedResources: ['Pod', 'Deployment', 'Service'],
        runtimeImpactZh: '允许同集群中不同团队创建同名资源互不冲突。',
        commonMistakeZh: '把 Namespace 误解为物理节点隔离。',
        highlightComponents: ['namespace', 'api-server'],
      },
    ],
    fillInBlankYaml: `apiVersion: v1
kind: ___
metadata:
  name: ___`,
    fillInBlankHintsZh: ['填入 Namespace', '填入名称如 qa-env'],
    buggyYaml: `apiVersion: apps/v1
kind: Namespace
metadata:
  name: fix-ns`,
    bugDescriptionZh: 'Namespace 属于核心组 v1，请将 apiVersion 改为 v1。',
    fromScratchPromptZh: '创建一个名为 custom-ns 的 Namespace 并应用。',
    verifyApplied: (resources) =>
      resources.some((r) => r.kind === 'Namespace' && r.metadata.name === 'custom-ns'),
  },
  {
    id: 'yaml-node',
    kind: 'Node',
    title: 'Node 清单逐行精讲',
    titleEn: 'Node Manifest Walkthrough',
    yaml: `apiVersion: v1
kind: Node
metadata:
  name: node-3
  labels:
    kubernetes.io/hostname: node-3
    workload: general
spec:
  unschedulable: false
status:
  capacity:
    cpu: "4"
    memory: 8Gi
  allocatable:
    cpu: "4"
    memory: 8Gi
  conditions:
    - type: Ready
      status: "True"`,
    fields: [
      {
        field: 'metadata.labels & spec.unschedulable',
        lines: [3, 9],
        meaningZh:
          '节点标签供 nodeSelector/亲和性匹配；unschedulable 控制是否接受新 Pod 调度。',
        meaningEn:
          'Node labels feed nodeSelector/affinity; unschedulable toggles new scheduling.',
        required: false,
        allowedValuesZh: 'unschedulable: true | false',
        defaultBehaviorZh: 'unschedulable 默认 false。',
        relatedResources: ['Scheduler', 'DaemonSet', 'Pod'],
        runtimeImpactZh:
          '新增 Ready 节点会立即触发 DaemonSet 补建 Agent Pod 并缓解调度压力。',
        commonMistakeZh:
          '真实集群中 Node 通常由 Kubelet 自动注册，这里手工 YAML 主要用于模拟多节点扩容。',
        highlightComponents: ['worker-node', 'scheduler', 'daemonset'],
      },
      {
        field: 'status.allocatable & conditions',
        lines: [10, 19],
        meaningZh: '声明可供 Pod 调度的 CPU/内存容量以及 Ready 健康条件。',
        meaningEn: 'Declares allocatable CPU/memory capacity and Ready health condition.',
        required: true,
        allowedValuesZh: 'cpu 如 "4"，memory 如 8Gi；Ready status 为 "True"/"False"',
        defaultBehaviorZh: 'Ready 不为 True 时会被 Node Controller 判定失联。',
        relatedResources: ['Scheduler', 'Kubelet'],
        runtimeImpactZh: 'Scheduler 校验节点剩余资源是否满足 Pod requests。',
        commonMistakeZh: 'capacity 写得过小导致业务 Pod 全部 Pending。',
        highlightComponents: ['worker-node', 'kubelet', 'scheduler'],
      },
    ],
    fillInBlankYaml: `apiVersion: v1
kind: Node
metadata:
  name: ___
spec:
  unschedulable: false
status:
  allocatable:
    cpu: "___"
    memory: 8Gi
  conditions:
    - type: Ready
      status: "True"`,
    fillInBlankHintsZh: ['填入节点名如 node-4', '填入 CPU 核数如 4'],
    buggyYaml: `apiVersion: v1
kind: Node
metadata:
  name: fix-node
spec:
  unschedulable: true
status:
  allocatable:
    cpu: "4"
    memory: 8Gi
  conditions:
    - type: Ready
      status: "False"`,
    bugDescriptionZh:
      '节点既被设为 unschedulable: true，Ready 又为 False，请改为 false 与 "True" 让其恢复可调度。',
    fromScratchPromptZh: '新增一个名为 custom-node 且 Ready="True" 的 Node 并应用。',
    verifyApplied: (resources) =>
      resources.some((r) => r.kind === 'Node' && r.metadata.name === 'custom-node'),
  },
  {
    id: 'yaml-complete-cluster',
    kind: 'CompleteCluster',
    title: '完整集群多文档 YAML 精讲',
    titleEn: 'Complete Multi-Document Cluster YAML',
    yaml: COMPLETE_CLUSTER_YAML,
    fields: [
      {
        field: 'Namespace & Nodes (--- 多文档分隔)',
        lines: [1, 46],
        meaningZh:
          '用 --- 在单个文件内声明多个资源：先定义 learning-lab 命名空间和两台 Worker Node。',
        meaningEn:
          'Uses --- separators to declare Namespace learning-lab and two Worker Nodes.',
        required: true,
        allowedValuesZh: '每个 YAML 文档独立校验与按序应用',
        defaultBehaviorZh: 'apply 会依次创建或更新每个文档。',
        relatedResources: ['Namespace', 'Node'],
        runtimeImpactZh: '建立逻辑命名空间与物理计算底座。',
        commonMistakeZh: '漏写 --- 分隔符导致多个对象键名冲突解析失败。',
        highlightComponents: ['namespace', 'worker-node'],
      },
      {
        field: 'ConfigMap / Secret / PV / PVC',
        lines: [47, 86],
        meaningZh: '声明配置、密钥与持久化存储供给与申请，为后续 Pod 挂载做准备。',
        meaningEn: 'Declares ConfigMap, Secret, PV, and PVC ready for Pod mounts.',
        required: false,
        allowedValuesZh: '同命名空间引用（PV 为集群级）',
        defaultBehaviorZh: 'PVC 自动匹配并绑定到 local-lab PV。',
        relatedResources: ['ConfigMap', 'Secret', 'PV', 'PVC'],
        runtimeImpactZh: '完整覆盖配置注入与存储绑定关系链。',
        commonMistakeZh: 'PV 与 PVC 的 storageClassName 拼写不一致。',
        highlightComponents: ['configmap', 'secret', 'pv', 'pvc'],
      },
      {
        field:
          'Deployment / Pod / Service / Job / CronJob / DaemonSet / HPA / StatefulSet / Ingress',
        lines: [87, 320],
        meaningZh:
          '一站式声明全套无状态、有状态、批处理、每节点代理、自动扩缩容与七层路由资源。',
        meaningEn:
          'Declares the full workload, autoscaling, service discovery, and ingress stack.',
        required: true,
        allowedValuesZh: '全部 17 种支持的 Kubernetes 资源',
        defaultBehaviorZh: '应用后同步更新 3D 架构、2D 拓扑、终端与资源列表。',
        relatedResources: [
          'Deployment',
          'Service',
          'HPA',
          'StatefulSet',
          'DaemonSet',
          'Ingress',
        ],
        runtimeImpactZh: '完整驱动虚拟集群中所有控制器协同调谐。',
        commonMistakeZh: '引用尚未创建的命名空间或拼错 Service 后端名。',
        highlightComponents: [
          'deployment',
          'service',
          'hpa',
          'statefulset',
          'daemonset',
          'ingress',
        ],
      },
    ],
    fillInBlankYaml: COMPLETE_CLUSTER_YAML.replace('replicas: 3', 'replicas: ___'),
    fillInBlankHintsZh: ['将 learning-web 的 replicas 设为期望副本数如 3'],
    buggyYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: quick-check
spec:
  replicas: 2
  selector:
    matchLabels:
      app: quick-check
  template:
    metadata:
      labels:
        app: mismatch
    spec:
      containers:
        - name: web
          image: nginx:1.27`,
    bugDescriptionZh:
      'template.metadata.labels.app 与 selector.matchLabels.app 不一致，请统一为 quick-check。',
    fromScratchPromptZh:
      '点击“应用配置”应用完整多文档清单，确保 learning-lab 中存在 Deployment、Service 与 Ingress。',
    verifyApplied: (resources) =>
      resources.some(
        (r) => r.kind === 'Deployment' && r.metadata.name === 'learning-web'
      ) &&
      resources.some((r) => r.kind === 'Service' && r.metadata.name === 'learning-web'),
  },
]

function buildYamlGuideScript(guide: YamlResourceTemplateGuide): TeachingScript {
  const baseId = `yaml-guide-${guide.id}`
  const fieldRounds: TeachingStep[] = guide.fields.flatMap((field, idx) => [
    {
      id: `${baseId}-field-${idx + 1}-q`,
      speaker: 'ken' as const,
      phase: idx === 0 ? ('question' as const) : ('followup' as const),
      topic: `${guide.kind} · ${field.field}`,
      topicEn: `${guide.kind} · ${field.field}`,
      zh: `等等，第 ${field.lines[0]} 到 ${field.lines[1]} 行这块 ${field.field} 到底是干嘛的？如果我偷懒不写或者写错会怎样？`,
      en: `Wait a second—what is ${field.field} on lines ${field.lines[0]} to ${field.lines[1]} actually doing, and what breaks if I skip or typo it?`,
      highlightComponents: field.highlightComponents,
      yamlLines: field.lines,
    },
    {
      id: `${baseId}-field-${idx + 1}-a`,
      speaker: 'alex' as const,
      phase: idx === 0 ? ('principle' as const) : ('demo' as const),
      topic: `${guide.kind} · ${field.field}`,
      topicEn: `${guide.kind} · ${field.field}`,
      zh: `这块是${field.required ? '必填硬指标' : '灵活选填项'}：${field.meaningZh} 可选值记住 ${field.allowedValuesZh}，不写时默认行为是：${field.defaultBehaviorZh} 真正跑起来会直接影响 ${field.relatedResources.join(' 和 ')}——${field.runtimeImpactZh} 顺便避个坑：${field.commonMistakeZh}`,
      en: `This part is ${field.required ? 'required' : 'optional'}: ${field.meaningEn} It directly drives ${field.relatedResources.join(' and ')} at runtime—watch out for typos or mismatched values!`,
      highlightComponents: field.highlightComponents,
      yamlLines: field.lines,
      animation: {
        type: 'focus',
        targetComponent: field.highlightComponents[0],
        labelZh: `高亮 ${field.field}`,
        labelEn: `Highlight ${field.field}`,
      },
    },
  ])

  const steps: TeachingStep[] = [
    {
      id: `${baseId}-1-q1`,
      speaker: 'ken',
      phase: 'scenario',
      topic: `${guide.kind} YAML 思路`,
      topicEn: `${guide.kind} YAML Mindset`,
      zh: `敲命令明明很快，为什么生产里管 ${guide.kind} 大家却非得写这份声明式 YAML？`,
      en: `Imperative commands feel faster—why do teams insist on managing ${guide.kind} with declarative YAML in production?`,
      highlightComponents: guide.fields[0]?.highlightComponents ?? ['api-server'],
      yamlLines: guide.fields[0]?.lines ?? [1, 4],
    },
    {
      id: `${baseId}-2-a1`,
      speaker: 'alex',
      phase: 'principle',
      topic: `${guide.kind} YAML 思路`,
      topicEn: `${guide.kind} YAML Mindset`,
      zh: `把 YAML 想成建筑施工蓝图，而不是现场大喊大叫的口头指挥！蓝图能进 Git 做代码评审、能反复 apply 保持幂等、还能一键对比修改前后差异。下面我们逐行拆解这份 ${guide.title}。`,
      en: `Think of YAML as a blueprint instead of shouting verbal instructions on a job site! Blueprints go into Git for review, apply idempotently, and diff cleanly. Let’s walk through this ${guide.titleEn} line by line.`,
      highlightComponents: guide.fields[0]?.highlightComponents ?? ['api-server'],
      yamlLines: guide.fields[0]?.lines ?? [1, 4],
    },
    ...fieldRounds,
    {
      id: `${baseId}-final-q`,
      speaker: 'ken',
      phase: 'practice',
      topic: `${guide.kind} 变更预览与动手演练`,
      topicEn: `${guide.kind} Diff & Hands-on`,
      zh: `改完这份 YAML 后，直接点“应用配置”会不会一不小心把线上重要字段覆盖掉？怎么练最稳妥？`,
      en: `After editing this manifest, how do I avoid clobbering live fields before hitting Apply—and what should I practice now?`,
      highlightComponents: ['api-server', 'etcd'],
      yamlLines: [1, 6],
      practiceTask: {
        id: `${baseId}-practice`,
        promptZh: guide.fromScratchPromptZh,
        promptEn: `Apply a valid ${guide.kind} manifest to satisfy the live cluster check.`,
        verifyState: ({ resources }) =>
          guide.verifyApplied(resources)
            ? {
                passed: true,
                messageZh: `验证通过！${guide.kind} 已通过真实 Apply 写入虚拟集群并生效。`,
                messageEn: `Verified! ${guide.kind} was applied and verified in the virtual cluster.`,
              }
            : {
                passed: false,
                messageZh: `虚拟集群中尚未检测到目标 ${guide.kind}，请对照任务要求编辑并点击“应用配置”。`,
                messageEn: `Target ${guide.kind} not yet detected in virtual cluster—edit and click Apply.`,
              },
      },
    },
    {
      id: `${baseId}-final-a`,
      speaker: 'alex',
      phase: 'summary',
      topic: `${guide.kind} 变更预览与动手演练`,
      topicEn: `${guide.kind} Diff & Summary`,
      zh: `好习惯三连：先盯右侧实时校验，再点“预览变更”看清楚字段级 Diff，确认无误再点“应用配置”观察 3D 实时联动！今天试试这个实战目标：${guide.fromScratchPromptZh}`,
      en: `Golden three-step habit: check live validation, click Preview Diff to inspect exact field changes, then Apply and watch 3D update! Try today’s drill: create and apply a valid ${guide.kind} manifest.`,
      highlightComponents: guide.fields[0]?.highlightComponents ?? ['api-server'],
    },
  ]

  return {
    id: baseId,
    refId: guide.kind,
    category: 'yaml',
    title: guide.title,
    titleEn: guide.titleEn,
    summary: `逐字段播客精讲 ${guide.kind} YAML 清单、关联组件、运行影响、常见错误与实战校验。`,
    summaryEn: `Podcast-style field-by-field walkthrough of ${guide.kind} YAML with line highlighting, diffing, and drills.`,
    simulationScopeNoteZh: guide.simulationNoteZh,
    steps,
  }
}

export const YAML_RESOURCE_SCRIPTS: Record<string, TeachingScript> = Object.fromEntries(
  YAML_RESOURCE_GUIDES.map((guide) => [guide.id, buildYamlGuideScript(guide)])
)
