import type {
  TeachingAnimationType,
  TeachingScript,
  TeachingStep,
} from '@/teaching/types'
import type { TraceComponent } from '@/types/trace'

export interface TraceScenarioStepGuide {
  component: TraceComponent
  component3dId: string
  action: string
  zh: string
  en: string
  animationType: TeachingAnimationType
  target3dId?: string
}

export interface TraceScenarioGuide {
  id: string
  title: string
  titleEn: string
  category: 'lifecycle' | 'rollout' | 'network' | 'autoscale' | 'storage' | 'fault'
  triggerLabelZh: string
  /** Real kubectl command (or fault/yaml action) executed against the actual simulator! */
  triggerCommand?: string
  triggerYaml?: string
  triggerFaultId?: string
  realK8sPrincipleZh: string
  realK8sPrincipleEn: string
  simulatorSimplificationZh: string
  simulatorSimplificationEn: string
  challengePromptZh: string
  challengePromptEn: string
  expectedComponents: TraceComponent[]
  flowSteps: TraceScenarioStepGuide[]
}

export const TRACE_SCENARIO_GUIDES: TraceScenarioGuide[] = [
  {
    id: 'pod-create-schedule',
    title: 'Pod 创建与调度全链路',
    titleEn: 'Pod Creation & Scheduling Trace',
    category: 'lifecycle',
    triggerLabelZh: '触发：创建并调度新 Pod',
    triggerYaml: `apiVersion: v1
kind: Pod
metadata:
  name: trace-pod-demo
  namespace: default
  labels:
    app: trace-pod-demo
spec:
  containers:
    - name: nginx
      image: nginx:1.27`,
    realK8sPrincipleZh:
      'kubectl 发送 HTTP POST 到 API Server → 认证鉴权与准入控制 → 写入 etcd（spec.nodeName 为空）→ Scheduler Watch 到 Pending Pod，执行过滤与打分后写回 Binding → 目标节点 Kubelet Watch 到绑定，经 CRI 拉镜像并启动容器，更新 Pod 为 Running。',
    realK8sPrincipleEn:
      'kubectl POSTs to API Server → auth/admission → etcd write → Scheduler filters & scores and binds nodeName → Kubelet pulls image via CRI and transitions Pod to Running.',
    simulatorSimplificationZh:
      '浏览器模拟器在内存同步/微任务链完成 API Server 校验、虚拟 etcd 落盘、简化 Scheduler 打分与 Kubelet 状态机跃迁，不执行真实网络请求与容器进程创建。',
    simulatorSimplificationEn:
      'Browser simulator executes API validation, virtual etcd storage, simplified Scheduler scoring, and Kubelet state transitions in memory.',
    challengePromptZh:
      '点击上方“触发：创建并调度新 Pod”按钮（或应用一份 Pod YAML），触发一次真实的 Pod 创建与调度 Trace！',
    challengePromptEn:
      'Click Trigger above (or apply a Pod YAML) to generate a live Pod creation & scheduling trace!',
    expectedComponents: ['kubectl', 'api-server', 'etcd', 'scheduler', 'kubelet'],
    flowSteps: [
      {
        component: 'kubectl',
        component3dId: 'api-server',
        action: 'PARSE_COMMAND',
        zh: 'Ken 执行创建命令，kubectl 先把命令行参数组装为 Pod JSON 请求体发往 API Server。',
        en: 'Ken runs the create command; kubectl serializes the Pod manifest and sends HTTP POST to API Server.',
        animationType: 'api-sync',
        target3dId: 'api-server',
      },
      {
        component: 'api-server',
        component3dId: 'api-server',
        action: 'VALIDATE_AND_PERSIST',
        zh: 'API Server 校验 apiVersion、名称规范和容器镜像字段后，将 Pod 写入 etcd（此时 nodeName 为空）。',
        en: 'API Server validates schema and writes the Pending Pod to etcd with no nodeName yet.',
        animationType: 'api-sync',
        target3dId: 'etcd',
      },
      {
        component: 'scheduler',
        component3dId: 'scheduler',
        action: 'POD_SCHEDULED',
        zh: 'Scheduler 监听到未调度 Pod，过滤资源、污点与节点选择器，为最优 Node 打分并完成绑定。',
        en: 'Scheduler spots the unscheduled Pod, filters/scores Nodes, and binds spec.nodeName.',
        animationType: 'schedule',
        target3dId: 'worker-node',
      },
      {
        component: 'kubelet',
        component3dId: 'kubelet',
        action: 'POD_READY',
        zh: '目标节点上的 Kubelet 收到绑定，拉取镜像启动容器，并向 API Server 回写 Running 与 Ready 状态。',
        en: 'Target Node Kubelet pulls the image, starts the container, and reports Running/Ready.',
        animationType: 'create',
        target3dId: 'pod',
      },
    ],
  },
  {
    id: 'deployment-create',
    title: 'Deployment 创建与三级联动',
    titleEn: 'Deployment → ReplicaSet → Pod Trace',
    category: 'lifecycle',
    triggerLabelZh: '触发：创建 2 副本 Deployment',
    triggerCommand:
      'kubectl create deployment trace-deploy-demo --image=nginx:1.27 --replicas=2',
    realK8sPrincipleZh:
      'Deployment Controller 监听到新 Deployment 后创建带 revision=1 注解的 ReplicaSet；ReplicaSet Controller 再创建对应数量的 Pod；随后 Scheduler 与 Kubelet 接力完成调度和启动。',
    realK8sPrincipleEn:
      'Deployment Controller creates a revision-1 ReplicaSet; ReplicaSet Controller creates Pods; Scheduler and Kubelet schedule and start them.',
    simulatorSimplificationZh:
      '控制器调谐在单线程浏览器的 Reconcile 队列内完成，所有中间对象（Deployment / ReplicaSet / Pod）与 ownerReferences 均真实写入虚拟 etcd。',
    simulatorSimplificationEn:
      'Controller loops run in-browser while genuinely persisting Deployment, ReplicaSet, and Pod objects with ownerReferences.',
    challengePromptZh:
      '执行 kubectl create deployment 命令（如 --replicas=2），观察 Deployment → ReplicaSet → Pod 三级 Trace。',
    challengePromptEn:
      'Run kubectl create deployment to trigger the 3-tier Deployment → ReplicaSet → Pod trace.',
    expectedComponents: [
      'api-server',
      'deployment-controller',
      'replicaset-controller',
      'scheduler',
    ],
    flowSteps: [
      {
        component: 'api-server',
        component3dId: 'api-server',
        action: 'CREATE_DEPLOYMENT',
        zh: 'API Server 保存 Deployment 对象，此时集群里还没有任何 Pod。',
        en: 'API Server persists the Deployment—no Pods exist yet.',
        animationType: 'api-sync',
        target3dId: 'etcd',
      },
      {
        component: 'deployment-controller',
        component3dId: 'controller-manager',
        action: 'CREATE_REPLICASET',
        zh: 'Deployment Controller 检测到缺少匹配当前模板的 ReplicaSet，于是创建 revision=1 的 ReplicaSet。',
        en: 'Deployment Controller creates a revision-1 ReplicaSet matching the Pod template.',
        animationType: 'create',
        target3dId: 'replicaset',
      },
      {
        component: 'replicaset-controller',
        component3dId: 'replicaset',
        action: 'RECONCILE_PODS',
        zh: 'ReplicaSet Controller 对比实际 Pod 数（0）与期望副本数（2），连续创建 2 个带 ownerReferences 的 Pod。',
        en: 'ReplicaSet Controller diffs actual (0) vs desired (2) and creates 2 owned Pods.',
        animationType: 'scale',
        target3dId: 'pod',
      },
      {
        component: 'scheduler',
        component3dId: 'scheduler',
        action: 'SCHEDULE_PODS',
        zh: 'Scheduler 与 Kubelet 逐一调度并拉起所有 Pod，最终回写 Deployment readyReplicas=2。',
        en: 'Scheduler and Kubelet place and run both Pods, updating Deployment readyReplicas to 2.',
        animationType: 'schedule',
        target3dId: 'worker-node',
      },
    ],
  },
  {
    id: 'service-select-pods',
    title: 'Service 选择 Pod 与 Endpoints 刷新',
    titleEn: 'Service Selector & Endpoints Sync Trace',
    category: 'network',
    triggerLabelZh: '触发：暴露 Service 并生成 Endpoints',
    triggerCommand:
      'kubectl expose deployment learning-web -n learning-lab --name=trace-web-svc --port=80',
    realK8sPrincipleZh:
      '创建带 selector 的 Service 后，Endpoint Controller 按标签筛选同一 Namespace 中所有 Ready Pod，生成同名 Endpoints（真实新版集群用 EndpointSlice），再由各节点 kube-proxy 写入 iptables/IPVS 规则。',
    realK8sPrincipleEn:
      'Endpoint Controller matches Ready Pods by selector in the same Namespace, writes Endpoints/EndpointSlices, and kube-proxy programs per-node forwarding rules.',
    simulatorSimplificationZh:
      '真实计算并维护 Endpoints.addresses 列表，在 3D/2D 视图展示流量动画；不操作真实 Linux iptables/IPVS。',
    simulatorSimplificationEn:
      'Computes real Endpoints.addresses and renders 3D/2D traffic animations without touching OS iptables/IPVS.',
    challengePromptZh:
      '执行 kubectl expose 或应用一个 Service YAML，触发 Endpoint Controller 链路追踪。',
    challengePromptEn:
      'Run kubectl expose or apply a Service manifest to trace Endpoint Controller synchronization.',
    expectedComponents: ['api-server', 'endpoint-controller'],
    flowSteps: [
      {
        component: 'api-server',
        component3dId: 'api-server',
        action: 'CREATE_SERVICE',
        zh: 'API Server 校验 Service 端口与 selector 并分配虚拟 ClusterIP。',
        en: 'API Server validates Service ports/selector and allocates a virtual ClusterIP.',
        animationType: 'create',
        target3dId: 'service',
      },
      {
        component: 'endpoint-controller',
        component3dId: 'controller-manager',
        action: 'SERVICE_ENDPOINTS_UPDATED',
        zh: 'Endpoint Controller 扫描同命名空间标签匹配且 Ready 的 Pod，把它们的 IP 写入同名 Endpoints。',
        en: 'Endpoint Controller finds matching Ready Pods and populates same-named Endpoints.',
        animationType: 'traffic-flow',
        target3dId: 'endpoints',
      },
      {
        component: 'kubelet',
        component3dId: 'kube-proxy',
        action: 'TRAFFIC_ROUTE',
        zh: 'kube-proxy 依据最新 Endpoints 建立转发映射，流量即可稳定分发到后端健康 Pod。',
        en: 'kube-proxy forwards traffic from the virtual ClusterIP across healthy backend Pods.',
        animationType: 'traffic-flow',
        target3dId: 'pod',
      },
    ],
  },
  {
    id: 'rolling-update',
    title: 'Deployment 滚动更新（Rolling Update）',
    titleEn: 'Deployment Rolling Update Trace',
    category: 'rollout',
    triggerLabelZh: '触发：升级 learning-web 镜像',
    triggerCommand:
      'kubectl set image deployment/learning-web web=nginx:1.28 -n learning-lab',
    realK8sPrincipleZh:
      '修改 Pod 模板镜像后，Deployment Controller 创建新 Revision ReplicaSet，严格按 maxSurge（先扩新）和 maxUnavailable（再缩旧）分批交替替换 Pod，保证服务零中断。',
    realK8sPrincipleEn:
      'Updating the template creates a new ReplicaSet revision and alternates scaling new up / old down within maxSurge and maxUnavailable for zero-downtime release.',
    simulatorSimplificationZh:
      '真实保留新旧多代 ReplicaSet 与 revision 历史，并按 maxSurge/maxUnavailable 分批调谐；revisionHistoryLimit 自动回收暂未启用。',
    simulatorSimplificationEn:
      'Maintains real multi-revision ReplicaSets and maxSurge/maxUnavailable batches; revisionHistoryLimit pruning is simplified.',
    challengePromptZh:
      '使用 kubectl set image 更新 learning-web 的镜像版本，触发完整的 Rolling Update Trace。',
    challengePromptEn:
      'Run kubectl set image on learning-web to observe the Rolling Update trace.',
    expectedComponents: ['deployment-controller', 'replicaset-controller'],
    flowSteps: [
      {
        component: 'api-server',
        component3dId: 'deployment',
        action: 'UPDATE_TEMPLATE',
        zh: 'set image 修改了 Deployment 的 spec.template 镜像版本并提交 API Server。',
        en: 'set image updates Deployment spec.template container image via API Server.',
        animationType: 'api-sync',
        target3dId: 'deployment',
      },
      {
        component: 'deployment-controller',
        component3dId: 'controller-manager',
        action: 'DEPLOYMENT_ROLLOUT_STARTED',
        zh: 'Deployment Controller 检测到模板变更，新建下一 Revision 的 ReplicaSet，并保留旧 ReplicaSet。',
        en: 'Deployment Controller spawns a new Revision ReplicaSet while retaining the previous one.',
        animationType: 'rolling-update',
        target3dId: 'replicaset',
      },
      {
        component: 'replicaset-controller',
        component3dId: 'replicaset',
        action: 'DEPLOYMENT_ROLLOUT_STEP',
        zh: '按 maxSurge/maxUnavailable 策略逐步拉起新 Pod、待 Ready 后再缩减旧 Pod，确保可用副本数不跌破阈值。',
        en: 'Incrementally scales new Pods up and old Pods down per maxSurge/maxUnavailable.',
        animationType: 'rolling-update',
        target3dId: 'pod',
      },
      {
        component: 'endpoint-controller',
        component3dId: 'endpoints',
        action: 'DEPLOYMENT_ROLLOUT_COMPLETED',
        zh: '全部新版本 Pod 就绪并接管 Endpoints 流量，旧 ReplicaSet 缩容至 0 留作回滚备份。',
        en: 'All new Pods serve via Endpoints and the old ReplicaSet scales to 0 for rollback safety.',
        animationType: 'traffic-flow',
        target3dId: 'service',
      },
    ],
  },
  {
    id: 'rollback',
    title: 'Deployment 版本回滚（Rollback）',
    titleEn: 'Deployment Rollback Trace',
    category: 'rollout',
    triggerLabelZh: '触发：一键回滚 learning-web',
    triggerCommand: 'kubectl rollout undo deployment/learning-web -n learning-lab',
    realK8sPrincipleZh:
      'kubectl rollout undo 会把上一个健康 ReplicaSet 的 Pod 模板拷回 Deployment，触发一次反向滚动更新并复用旧 ReplicaSet（赋予新 Revision 编号），秒级恢复服务。',
    realK8sPrincipleEn:
      'kubectl rollout undo restores the previous ReplicaSet Pod template back onto Deployment, scaling the prior ReplicaSet back up cleanly.',
    simulatorSimplificationZh:
      '基于虚拟 etcd 里真实保存的历史 ReplicaSet 执行模板回退与反向滚动调谐。',
    simulatorSimplificationEn:
      'Uses genuinely preserved ReplicaSet revision history in virtual etcd for template restoration.',
    challengePromptZh:
      '先执行一次 set image，再执行 kubectl rollout undo 触发回滚 Trace。',
    challengePromptEn:
      'Run kubectl rollout undo after an image update to trace a real rollback.',
    expectedComponents: ['kubectl', 'deployment-controller'],
    flowSteps: [
      {
        component: 'kubectl',
        component3dId: 'api-server',
        action: 'ROLLOUT_UNDO',
        zh: '运维发出 rollout undo 指令，定位上一稳定 Revision 对应的历史 ReplicaSet。',
        en: 'rollout undo locates the prior stable ReplicaSet revision.',
        animationType: 'rollback',
        target3dId: 'deployment',
      },
      {
        component: 'deployment-controller',
        component3dId: 'controller-manager',
        action: 'RESTORE_REVISION',
        zh: 'Deployment Controller 将旧模板恢复为目标状态，重新拉起旧 ReplicaSet 并缩减故障新版本。',
        en: 'Deployment Controller scales the previous ReplicaSet back up and shrinks the faulty one.',
        animationType: 'rollback',
        target3dId: 'replicaset',
      },
      {
        component: 'endpoint-controller',
        component3dId: 'endpoints',
        action: 'ENDPOINTS_RESTORED',
        zh: '稳定版本 Pod 重新进入 Endpoints，业务指标迅速恢复正常。',
        en: 'Stable Pods rejoin Endpoints and traffic recovers.',
        animationType: 'traffic-flow',
        target3dId: 'pod',
      },
    ],
  },
  {
    id: 'hpa-autoscale',
    title: 'HPA 指标计算与自动扩缩容',
    titleEn: 'HPA Autoscaling Trace',
    category: 'autoscale',
    triggerLabelZh: '触发：查看 HPA 状态与扩容',
    triggerCommand: 'kubectl describe hpa learning-web -n learning-lab',
    realK8sPrincipleZh:
      'HPA 控制器默认每 15 秒从 Metrics Server 拉取目标 Pod 的 CPU/内存指标，按公式计算期望副本数，结合 10% 容忍区间与缩容稳定窗口调整 Deployment/StatefulSet 的 spec.replicas。',
    realK8sPrincipleEn:
      'HPA polls Metrics Server every 15s, computes desired replicas with 10% tolerance and stabilization windows, and updates target spec.replicas.',
    simulatorSimplificationZh:
      '使用可控 Metrics Simulator 代替随机采集，冷却/稳定窗口压缩至秒级且在负载画像变更时即时触发重算，保证教学可复现。',
    simulatorSimplificationEn:
      'Uses deterministic Metrics Simulator with compressed stabilization windows recalculated on load profile changes.',
    challengePromptZh:
      '在虚拟集群打开 learning-web 详情的“负载模拟”调高 CPU，或执行 kubectl get hpa -A 查看自动扩缩容状态。',
    challengePromptEn:
      'Raise CPU load in learning-web Metrics Simulator or inspect HPA via kubectl get hpa -A.',
    expectedComponents: ['hpa-controller', 'deployment-controller'],
    flowSteps: [
      {
        component: 'hpa-controller',
        component3dId: 'hpa',
        action: 'EVALUATE_METRICS',
        zh: 'HPA 读取可控 Metrics Simulator 中的实时 CPU 利用率，并与目标阈值 70% 比较。',
        en: 'HPA compares live simulated CPU utilization against the 70% target.',
        animationType: 'scale',
        target3dId: 'hpa',
      },
      {
        component: 'hpa-controller',
        component3dId: 'deployment',
        action: 'UPDATE_REPLICAS',
        zh: '当超出容忍区间且通过策略窗口检查时，HPA 改写目标 Deployment 的 spec.replicas。',
        en: 'Once outside tolerance and policy limits, HPA updates Deployment.spec.replicas.',
        animationType: 'scale',
        target3dId: 'deployment',
      },
      {
        component: 'replicaset-controller',
        component3dId: 'pod',
        action: 'SCALE_PODS',
        zh: 'ReplicaSet 随即补建新 Pod 并调度运行，分摊单 Pod 负载使平均 CPU 回落。',
        en: 'ReplicaSet launches new Pods, spreading load so per-Pod CPU drops back down.',
        animationType: 'scale',
        target3dId: 'pod',
      },
    ],
  },
  {
    id: 'pod-self-heal',
    title: 'Pod 意外删除与控制器自愈',
    titleEn: 'Pod Deletion & Self-Healing Trace',
    category: 'lifecycle',
    triggerLabelZh: '触发：注入 Pod 删除自愈场景',
    triggerFaultId: 'delete-pod',
    realK8sPrincipleZh:
      '当受 ReplicaSet 管理的 Pod 被删除或崩溃时，API Server 发出 DELETED 事件，ReplicaSet Controller 立即发现实际副本数少于 spec.replicas，马上创建全新 Pod 补位并由 Scheduler 重新调度。',
    realK8sPrincipleEn:
      'When a managed Pod is deleted, ReplicaSet Controller notices actual < desired replicas and immediately creates a replacement Pod.',
    simulatorSimplificationZh:
      '真实删除虚拟 etcd 中的目标 Pod 并触发 ReplicaSet Controller 自动重建新名称的 Pod 与更新 Endpoints。',
    simulatorSimplificationEn:
      'Genuinely deletes the target Pod from virtual etcd and triggers ReplicaSet reconciliation to spawn a replacement.',
    challengePromptZh:
      '点击一键注入或在终端删除一个 learning-web Pod，观察自愈重建 Trace。',
    challengePromptEn:
      'Delete a learning-web Pod (or inject the delete-pod fault) to watch self-healing.',
    expectedComponents: ['api-server', 'replicaset-controller', 'scheduler'],
    flowSteps: [
      {
        component: 'api-server',
        component3dId: 'pod',
        action: 'RESOURCE_DELETED',
        zh: '目标 Pod 被删除，API Server 广播删除事件，Endpoint Controller 先把它移出流量列表。',
        en: 'Target Pod is deleted; API Server broadcasts deletion and Endpoints removes it.',
        animationType: 'delete',
        target3dId: 'pod',
      },
      {
        component: 'replicaset-controller',
        component3dId: 'controller-manager',
        action: 'SELF_HEAL_CREATE',
        zh: 'ReplicaSet Controller 发现可用副本数少于期望值，立即按模板创建替补 Pod。',
        en: 'ReplicaSet Controller sees actual < desired and creates a replacement Pod immediately.',
        animationType: 'self-heal',
        target3dId: 'replicaset',
      },
      {
        component: 'scheduler',
        component3dId: 'scheduler',
        action: 'POD_SCHEDULED',
        zh: '替补 Pod 经 Scheduler 绑定健康 Node 并由 Kubelet 拉起 Running，业务实现无感自愈。',
        en: 'Replacement Pod is scheduled and started by Kubelet—automatic self-healing complete.',
        animationType: 'schedule',
        target3dId: 'worker-node',
      },
    ],
  },
  {
    id: 'node-failure',
    title: 'Worker Node 故障与 Pod 驱逐重调度',
    titleEn: 'Node Failure & Pod Rescheduling Trace',
    category: 'fault',
    triggerLabelZh: '触发：模拟节点 NotReady 故障',
    triggerFaultId: 'stop-node',
    realK8sPrincipleZh:
      '节点 Kubelet 失联超时后，Node Controller 将 Node 置为 NotReady 并添加 unreachable 污点，等待容忍宽限期（默认 300s）后驱逐受控 Pod，由控制器在健康节点重建。',
    realK8sPrincipleEn:
      'When Kubelet heartbeats stop, Node Controller marks the Node NotReady, taints it unreachable, evicts managed Pods after toleration timeout, and reschedules them.',
    simulatorSimplificationZh:
      '为避免教学等待 5 分钟，模拟器在 Node 标记 NotReady 后立即执行驱逐与跨节点重调度动画。',
    simulatorSimplificationEn:
      'Compresses the default 300s eviction grace period so rescheduling happens immediately for clear visualization.',
    challengePromptZh:
      '注入 stop-node 故障或在终端执行 kubectl drain node-2 --ignore-daemonsets 观察重调度 Trace。',
    challengePromptEn:
      'Inject stop-node fault or run kubectl drain node-2 --ignore-daemonsets to watch rescheduling.',
    expectedComponents: ['node-controller', 'scheduler'],
    flowSteps: [
      {
        component: 'node-controller',
        component3dId: 'worker-node',
        action: 'NODE_NOT_READY',
        zh: 'Node Controller 检测到节点失联，将节点状态置为 NotReady，3D 节点底座泛起红色故障告警。',
        en: 'Node Controller marks the failed Node NotReady, triggering a red 3D fault highlight.',
        animationType: 'fault-pulse',
        target3dId: 'worker-node',
      },
      {
        component: 'node-controller',
        component3dId: 'controller-manager',
        action: 'POD_RESCHEDULED',
        zh: '控制器驱逐故障节点上受 Deployment 管理的业务 Pod。',
        en: 'Controller evicts managed workload Pods from the failed Node.',
        animationType: 'self-heal',
        target3dId: 'pod',
      },
      {
        component: 'scheduler',
        component3dId: 'scheduler',
        action: 'RESCHEDULE_HEALTHY',
        zh: 'Scheduler 跳过故障节点，将重建出的 Pod 全部调度到其余健康 Worker Node 上运行。',
        en: 'Scheduler skips the NotReady Node and schedules replacements onto healthy Nodes.',
        animationType: 'schedule',
        target3dId: 'worker-node',
      },
    ],
  },
  {
    id: 'pvc-pv-bind',
    title: 'PVC 与 PV 持久化存储绑定',
    titleEn: 'PVC to PV Binding Trace',
    category: 'storage',
    triggerLabelZh: '触发：创建 PVC 并绑定 PV',
    triggerYaml: `apiVersion: v1
kind: PersistentVolume
metadata:
  name: trace-demo-pv
spec:
  storageClassName: trace-sc
  accessModes:
    - ReadWriteOnce
  capacity: 3Gi
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: trace-demo-pvc
  namespace: default
spec:
  storageClassName: trace-sc
  accessModes:
    - ReadWriteOnce
  storageRequest: 1Gi`,
    realK8sPrincipleZh:
      'PVC 创建后，PersistentVolume Controller 遍历 Available 状态的 PV，核对 storageClassName、accessModes 与容量 >= storageRequest，找到最佳匹配后双向写回 Bound 状态与 claimRef/volumeName。',
    realK8sPrincipleEn:
      'PV Controller matches storageClassName, accessModes, and capacity >= request among Available PVs, then updates both objects to Bound.',
    simulatorSimplificationZh:
      '真实实现静态 PV-PVC 一对一匹配与 Bound 状态维护；不执行真实云盘 CSI 动态制备。',
    simulatorSimplificationEn:
      'Implements real static PV-PVC 1-to-1 matching without real cloud CSI dynamic provisioning.',
    challengePromptZh:
      '点击一键触发或在 YAML 实验室提交一对匹配 storageClassName 的 PV 与 PVC，追踪绑定链路。',
    challengePromptEn:
      'Apply a matching PV + PVC pair to trace the PersistentVolume Controller binding workflow.',
    expectedComponents: ['api-server', 'pvc-controller'],
    flowSteps: [
      {
        component: 'api-server',
        component3dId: 'pv',
        action: 'CREATE_PV_PVC',
        zh: 'API Server 依次保存集群级 PV（Available）与命名空间级 PVC（Pending）。',
        en: 'API Server stores the cluster-scoped PV (Available) and namespaced PVC (Pending).',
        animationType: 'create',
        target3dId: 'pvc',
      },
      {
        component: 'pvc-controller',
        component3dId: 'controller-manager',
        action: 'PVC_BINDING_STARTED',
        zh: 'PVC Controller 校验 storageClassName、accessModes 与容量，找到最合适的空闲 PV。',
        en: 'PVC Controller verifies storageClassName, accessModes, and capacity to find a matching PV.',
        animationType: 'pvc-bind',
        target3dId: 'pv',
      },
      {
        component: 'pvc-controller',
        component3dId: 'pvc',
        action: 'PVC_BOUND',
        zh: '双向绑定完成！PVC 与 PV 同时变为 Bound，3D 存储层亮起稳定绑定连线。',
        en: 'Binding succeeds! Both PVC and PV become Bound with a solid 3D link.',
        animationType: 'pvc-bind',
        target3dId: 'pv',
      },
    ],
  },
  {
    id: 'job-cronjob',
    title: 'Job 与 CronJob 批处理执行',
    titleEn: 'Job & CronJob Execution Trace',
    category: 'lifecycle',
    triggerLabelZh: '触发：从 CronJob 手动启动 Job',
    triggerCommand:
      'kubectl create job trace-report-now --from=cronjob/periodic-report -n learning-lab',
    realK8sPrincipleZh:
      'CronJob Controller 按 Cron 计划（或用户 --from=cronjob 手动触发）创建 Job 对象；Job Controller 按 parallelism 创建工作 Pod，监控成功退出次数直至达到 completions 后标记 Complete。',
    realK8sPrincipleEn:
      'CronJob spawns a Job on schedule or manually; Job Controller runs worker Pods up to parallelism until completions succeed.',
    simulatorSimplificationZh:
      '支持 --from=cronjob 手动触发与 CronJob 控制器记录；容器任务结果按状态机模拟完成而非执行真实 shell 脚本。',
    simulatorSimplificationEn:
      'Supports manual CronJob triggering and Job completion tracking via state machine rather than real script execution.',
    challengePromptZh:
      '在终端执行 kubectl create job <name> --from=cronjob/periodic-report -n learning-lab 触发批处理 Trace。',
    challengePromptEn:
      'Run kubectl create job --from=cronjob/periodic-report -n learning-lab to trace batch execution.',
    expectedComponents: ['job-controller', 'scheduler'],
    flowSteps: [
      {
        component: 'cronjob-controller',
        component3dId: 'cronjob',
        action: 'CRONJOB_TRIGGERED',
        zh: 'CronJob 模板被触发，生成一个带有 ownerReferences 指向该 CronJob 的新 Job。',
        en: 'CronJob spawns a new Job with an ownerReference pointing back to the CronJob.',
        animationType: 'create',
        target3dId: 'job',
      },
      {
        component: 'job-controller',
        component3dId: 'job',
        action: 'JOB_POD_CREATED',
        zh: 'Job Controller 创建批处理工作 Pod，交由 Scheduler 调度到可用节点执行。',
        en: 'Job Controller spawns worker Pods and hands them off to the Scheduler.',
        animationType: 'schedule',
        target3dId: 'pod',
      },
      {
        component: 'job-controller',
        component3dId: 'job',
        action: 'JOB_COMPLETED',
        zh: '工作 Pod 正常退出 Succeeded，Job 累计完成数达标并进入 Complete 状态。',
        en: 'Worker Pods exit Succeeded and the Job reaches Complete.',
        animationType: 'focus',
        target3dId: 'job',
      },
    ],
  },
  {
    id: 'statefulset-lifecycle',
    title: 'StatefulSet 稳定序号实例创建',
    titleEn: 'StatefulSet Stable Identity Trace',
    category: 'lifecycle',
    triggerLabelZh: '触发：扩容 mysql StatefulSet 至 3 副本',
    triggerCommand: 'kubectl scale statefulset mysql -n learning-lab --replicas=3',
    realK8sPrincipleZh:
      'StatefulSet Controller 直接管理带固定序号（0, 1, 2...）的 Pod，默认按 OrderedReady 顺序等待前一个 Ready 再建下一个，并按 volumeClaimTemplates 绑定独立 PVC。',
    realK8sPrincipleEn:
      'StatefulSet Controller directly manages ordinal Pods (0, 1, 2...), creating them sequentially in OrderedReady mode with sticky PVCs.',
    simulatorSimplificationZh:
      '轻量版模拟：准确生成 mysql-0 / mysql-1 / mysql-2 固定命名并支持删除同名重建，但一次调谐齐步创建缺失序号且不含 Headless DNS。',
    simulatorSimplificationEn:
      'Lightweight simulation: preserves ordinal naming and same-name recreation without sequential OrderedReady waits or Headless DNS.',
    challengePromptZh:
      '使用 kubectl scale statefulset mysql -n learning-lab --replicas=3 触发 StatefulSet 追踪。',
    challengePromptEn:
      'Scale statefulset mysql in learning-lab to 3 replicas to inspect the StatefulSet trace.',
    expectedComponents: ['statefulset-controller', 'scheduler'],
    flowSteps: [
      {
        component: 'api-server',
        component3dId: 'statefulset',
        action: 'SCALE_STATEFULSET',
        zh: 'API Server 接收 StatefulSet 副本数变更请求（replicas=3）。',
        en: 'API Server updates StatefulSet replicas to 3.',
        animationType: 'scale',
        target3dId: 'statefulset',
      },
      {
        component: 'statefulset-controller',
        component3dId: 'statefulset',
        action: 'CREATE_ORDINAL_POD',
        zh: 'StatefulSet Controller 直接计算缺失序号并创建固定命名的 mysql-2 Pod（不经 ReplicaSet）。',
        en: 'StatefulSet Controller directly creates the missing ordinal Pod mysql-2 without a ReplicaSet.',
        animationType: 'create',
        target3dId: 'pod',
      },
      {
        component: 'scheduler',
        component3dId: 'scheduler',
        action: 'POD_SCHEDULED',
        zh: 'mysql-2 经 Scheduler 调度至健康节点并启动就绪。',
        en: 'mysql-2 is scheduled onto a healthy Node and transitions to Ready.',
        animationType: 'schedule',
        target3dId: 'worker-node',
      },
    ],
  },
  {
    id: 'daemonset-lifecycle',
    title: 'DaemonSet 每节点自动覆盖',
    titleEn: 'DaemonSet Per-Node Placement Trace',
    category: 'lifecycle',
    triggerLabelZh: '触发：查看 DaemonSet 与节点覆盖',
    triggerCommand: 'kubectl describe daemonset node-agent -n learning-lab',
    realK8sPrincipleZh:
      'DaemonSet Controller 持续监听全部 Node 列表，对每一个满足 nodeSelector 与 Taint/Toleration 的节点确保恰好存在 1 个对应 Pod。',
    realK8sPrincipleEn:
      'DaemonSet Controller watches all Nodes and guarantees exactly one matching Pod on every eligible Node.',
    simulatorSimplificationZh:
      '完整实现节点增删、污点变化时 DaemonSet Pod 的自动补建与清理。',
    simulatorSimplificationEn:
      'Fully reconciles per-node Pods as Nodes or taints change.',
    challengePromptZh:
      '在 YAML 实验室新增一个 Node（或查询现有 DaemonSet），观察 DaemonSet 自动为新节点补齐 Agent Pod。',
    challengePromptEn:
      'Add a Node or inspect DaemonSet node-agent to verify per-node Pod coverage.',
    expectedComponents: ['api-server', 'daemonset-controller'],
    flowSteps: [
      {
        component: 'daemonset-controller',
        component3dId: 'daemonset',
        action: 'INSPECT_NODES',
        zh: 'DaemonSet Controller 遍历全部集群 Node，检查每个节点是否满足调度条件。',
        en: 'DaemonSet Controller inspects every cluster Node for eligibility.',
        animationType: 'focus',
        target3dId: 'worker-node',
      },
      {
        component: 'daemonset-controller',
        component3dId: 'daemonset',
        action: 'ENSURE_ONE_POD_PER_NODE',
        zh: '对尚未运行 Agent 的符合条件节点直接创建并绑定专属 Pod。',
        en: 'Spawns and binds exactly one agent Pod for each eligible Node missing one.',
        animationType: 'create',
        target3dId: 'pod',
      },
      {
        component: 'kubelet',
        component3dId: 'kubelet',
        action: 'POD_READY',
        zh: '各节点 Kubelet 拉起日志/监控容器并回写 numberReady。',
        en: 'Each Node Kubelet starts the agent container and updates numberReady.',
        animationType: 'api-sync',
        target3dId: 'daemonset',
      },
    ],
  },
  {
    id: 'image-pull-backoff',
    title: 'ImagePullBackOff 镜像拉取失败诊断',
    titleEn: 'ImagePullBackOff Failure Trace',
    category: 'fault',
    triggerLabelZh: '触发：注入镜像不存在故障',
    triggerFaultId: 'image-not-found',
    realK8sPrincipleZh:
      'Pod 成功调度到某台 Node 后，Kubelet 通过 CRI 向镜像仓库拉取镜像；若镜像名/Tag 拼错或缺少 imagePullSecrets，拉取失败并进入指数退避（10s、20s、40s…）的 ImagePullBackOff 状态。',
    realK8sPrincipleEn:
      'After scheduling, Kubelet fails to pull a nonexistent or private image via CRI and backs off exponentially into ImagePullBackOff.',
    simulatorSimplificationZh:
      '模拟 Kubelet 识别坏镜像标记（如 nonexistent / bad-image）后立即进入 ImagePullBackOff 并写入 Failed Events，无真实镜像仓库网络请求。',
    simulatorSimplificationEn:
      'Simulated Kubelet detects invalid image tags immediately and emits real ImagePullBackOff Events without network calls.',
    challengePromptZh:
      '注入 image-not-found 故障或创建一个镜像为 nginx:nonexistent 的 Pod，追踪失败步骤。',
    challengePromptEn:
      'Inject image-not-found or create a Pod with nginx:nonexistent to trace the failure.',
    expectedComponents: ['scheduler', 'kubelet'],
    flowSteps: [
      {
        component: 'scheduler',
        component3dId: 'scheduler',
        action: 'POD_SCHEDULED',
        zh: '注意：镜像写错并不会阻止调度！Scheduler 正常把 Pod 绑定到健康 Node。',
        en: 'Notice: a bad image does not block scheduling—Scheduler binds the Pod normally.',
        animationType: 'schedule',
        target3dId: 'worker-node',
      },
      {
        component: 'kubelet',
        component3dId: 'kubelet',
        action: 'IMAGE_PULL_STARTED',
        zh: 'Kubelet 开始通知容器运行时拉取镜像，但仓库返回镜像不存在错误。',
        en: 'Kubelet attempts to pull the image and gets a NotFound error.',
        animationType: 'fault-pulse',
        target3dId: 'container-runtime',
      },
      {
        component: 'kubelet',
        component3dId: 'pod',
        action: 'POD_IMAGE_PULL_FAILED',
        zh: 'Pod 进入 ImagePullBackOff 并在 3D 视图闪烁红色故障光环，Events 记录准确报错镜像名。',
        en: 'Pod enters ImagePullBackOff with a red 3D fault pulse and diagnostic Events.',
        animationType: 'fault-pulse',
        target3dId: 'pod',
      },
    ],
  },
  {
    id: 'crash-loop-backoff',
    title: 'CrashLoopBackOff 容器反复崩溃诊断',
    titleEn: 'CrashLoopBackOff Failure Trace',
    category: 'fault',
    triggerLabelZh: '触发：注入容器启动失败故障',
    triggerFaultId: 'container-start-failure',
    realK8sPrincipleZh:
      '镜像拉取成功且容器成功启动，但进程因缺少环境变量、配置错误或未捕获异常立即以非零退出码终止；Kubelet 不断重启并进入 CrashLoopBackOff 指数退避，同时 RESTARTS 持续增长。',
    realK8sPrincipleEn:
      'Image pull succeeds, but the process exits non-zero repeatedly due to bad config or runtime crash; Kubelet restarts with exponential backoff.',
    simulatorSimplificationZh:
      'Kubelet 状态机根据故障注入标记模拟容器启动失败与 CrashLoopBackOff 状态和诊断日志。',
    simulatorSimplificationEn:
      'Kubelet state machine models repeated startup crashes into CrashLoopBackOff with diagnostic log lines.',
    challengePromptZh:
      '点击一键注入 container-start-failure 故障，再用 kubectl logs 与 describe 定位原因。',
    challengePromptEn:
      'Inject container-start-failure and inspect the failing Pod with logs and describe.',
    expectedComponents: ['kubelet'],
    flowSteps: [
      {
        component: 'kubelet',
        component3dId: 'container-runtime',
        action: 'CONTAINER_STARTED',
        zh: '镜像拉取无误，容器进程成功启动，但入口脚本很快因异常退出。',
        en: 'Image pulled cleanly and container started, but its main process exited with an error.',
        animationType: 'fault-pulse',
        target3dId: 'container',
      },
      {
        component: 'kubelet',
        component3dId: 'kubelet',
        action: 'CRASH_LOOP_BACKOFF',
        zh: 'Kubelet 多次重启均告失败，将容器状态置为 CrashLoopBackOff 并暂停进入 Endpoints 流量池。',
        en: 'Repeated restarts fail; Kubelet marks CrashLoopBackOff and keeps the Pod out of Endpoints.',
        animationType: 'fault-pulse',
        target3dId: 'pod',
      },
      {
        component: 'kubectl',
        component3dId: 'api-server',
        action: 'DIAGNOSE_LOGS',
        zh: '排障标准动作：先 kubectl logs 看报错堆栈，再 kubectl describe pod 查退出码与探针配置。',
        en: 'Standard triage: run kubectl logs for stack traces and describe pod for exit codes and probes.',
        animationType: 'api-sync',
        target3dId: 'pod',
      },
    ],
  },
]

function buildTraceScenarioScript(scenario: TraceScenarioGuide): TeachingScript {
  const baseId = `trace-scenario-${scenario.id}`
  const stepRounds: TeachingStep[] = scenario.flowSteps.flatMap((step, idx) => [
    {
      id: `${baseId}-flow-${idx + 1}-q`,
      speaker: 'ken' as const,
      phase: idx === 0 ? ('scenario' as const) : ('followup' as const),
      topic: `步骤 ${idx + 1} · ${step.component}`,
      topicEn: `Step ${idx + 1} · ${step.component}`,
      zh:
        idx === 0
          ? `接力棒第一棒交给 ${step.component} 后，它具体先干了哪一件事？`
          : `紧接着第 ${idx + 1} 棒轮到 ${step.component} 出场了，它拿到前一步结果后又做了什么动作？`,
      en:
        idx === 0
          ? `Once the baton hits ${step.component} first, what exactly does it do?`
          : `Next up on leg ${idx + 1}, ${step.component} steps in—what does it do with the handoff?`,
      highlightComponents: [step.component3dId],
    },
    {
      id: `${baseId}-flow-${idx + 1}-a`,
      speaker: 'alex' as const,
      phase: 'demo' as const,
      topic: `步骤 ${idx + 1} · ${step.component}`,
      topicEn: `Step ${idx + 1} · ${step.component}`,
      zh: `这一步对应 ${step.action}：${step.zh}`,
      en: `That triggers ${step.action}: ${step.en}`,
      highlightComponents: [
        step.component3dId,
        ...(step.target3dId ? [step.target3dId] : []),
      ],
      animation: {
        type: step.animationType,
        sourceComponent: step.component3dId,
        targetComponent: step.target3dId,
        labelZh: step.action,
        labelEn: step.action,
      },
    },
  ])

  const steps: TeachingStep[] = [
    {
      id: `${baseId}-1-q1`,
      speaker: 'ken',
      phase: 'question',
      topic: `${scenario.title} · 全景`,
      topicEn: `${scenario.titleEn} · Overview`,
      zh: `等一下，平时我们做「${scenario.title}」时屏幕只弹出一行结果，幕后到底像接力赛一样经过了哪些组件？浏览器模拟器又简化了哪部分？`,
      en: `Wait a second—"${scenario.titleEn}" only prints a single line in the terminal, so who’s passing the baton behind the scenes, and what does this browser simulator simplify?`,
      highlightComponents: [scenario.flowSteps[0]?.component3dId ?? 'api-server'],
      command: scenario.triggerCommand,
    },
    {
      id: `${baseId}-2-a1`,
      speaker: 'alex',
      phase: 'principle',
      topic: `${scenario.title} · 原理与边界`,
      topicEn: `${scenario.titleEn} · Principle`,
      zh: `就像快递从下单到派送要过揽收、分拣和骑手好几道关！真实 Kubernetes 里是这样跑的：${scenario.realK8sPrincipleZh} 诚实交代模拟器边界：${scenario.simulatorSimplificationZh}`,
      en: `Just like an express package moving from pickup to sorting hub to courier! In real Kubernetes: ${scenario.realK8sPrincipleEn} Honest simulator scope: ${scenario.simulatorSimplificationEn}`,
      highlightComponents: scenario.flowSteps.map((s) => s.component3dId),
    },
    ...stepRounds,
    {
      id: `${baseId}-final-q`,
      speaker: 'ken',
      phase: 'practice',
      topic: `${scenario.title} · 动手触发`,
      topicEn: `${scenario.titleEn} · Hands-on`,
      zh: `光听接力流程不过瘾，我现在怎么亲自触发一条真实的追踪记录并盯着 3D 复盘？`,
      en: `Listening is fun, but how do I trigger a live Trace right now and watch it replay in 3D?`,
      highlightComponents: scenario.flowSteps.map((s) => s.component3dId),
      command: scenario.triggerCommand,
      practiceTask: {
        id: `${baseId}-practice`,
        promptZh: scenario.challengePromptZh,
        promptEn: scenario.challengePromptEn,
        suggestedCommand: scenario.triggerCommand,
      },
    },
    {
      id: `${baseId}-final-a`,
      speaker: 'alex',
      phase: 'summary',
      topic: `${scenario.title} · 总结`,
      topicEn: `${scenario.titleEn} · Summary`,
      zh: `动手试吧：${scenario.challengePromptZh} 以后线上遇到问题，顺着 ${scenario.flowSteps.map((s) => s.component).join(' → ')} 这条链查 Events，思路瞬间豁然开朗！`,
      en: `Go for it: ${scenario.challengePromptEn} Whenever production misbehaves, walk the ${scenario.flowSteps.map((s) => s.component).join(' -> ')} chain via Events and you’ll pinpoint the root cause fast!`,
      highlightComponents: scenario.flowSteps.map((s) => s.component3dId),
    },
  ]

  return {
    id: baseId,
    refId: scenario.id,
    category: 'trace',
    title: scenario.title,
    titleEn: scenario.titleEn,
    summary: scenario.realK8sPrincipleZh,
    summaryEn: scenario.realK8sPrincipleEn,
    simulationScopeNoteZh: scenario.simulatorSimplificationZh,
    simulationScopeNoteEn: scenario.simulatorSimplificationEn,
    steps,
  }
}

export const TRACE_SCENARIO_SCRIPTS: Record<string, TeachingScript> = Object.fromEntries(
  TRACE_SCENARIO_GUIDES.map((scenario) => [
    scenario.id,
    buildTraceScenarioScript(scenario),
  ])
)
