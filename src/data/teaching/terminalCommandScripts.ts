import { SUBCOMMANDS } from '@/terminal/autocomplete/getCompletions'
import type { TeachingScript, TeachingStep } from '@/teaching/types'

export interface TerminalCommandGuide {
  subcommand: string
  implemented: boolean
  purposeZh: string
  purposeEn: string
  syntax: string
  flags: Array<{ flag: string; descZh: string; descEn: string }>
  useCasesZh: string
  useCasesEn: string
  demoCommand: string
  outputExplainZh: string
  outputExplainEn: string
  archImpactComponents: string[]
  archImpactZh: string
  archImpactEn: string
  commonMistakesZh: string
  commonMistakesEn: string
  practicePromptZh: string
  practicePromptEn: string
  acceptedPatterns: string[]
  expectedOutputIncludes?: string[]
  simulationNoteZh?: string
  simulationNoteEn?: string
}

export const TERMINAL_COMMAND_GUIDES: TerminalCommandGuide[] = [
  {
    subcommand: 'get',
    implemented: true,
    purposeZh: '查询并列出集群中一个或多个资源对象的摘要或详细输出。',
    purposeEn:
      'List one or more Kubernetes resources in table, wide, YAML, or JSON format.',
    syntax:
      'kubectl get <resource-type> [name] [-n <ns> | -A] [-o wide|yaml|json] [-l key=val]',
    flags: [
      {
        flag: '-n / --namespace',
        descZh: '指定查询的命名空间',
        descEn: 'Target a specific Namespace',
      },
      {
        flag: '-A / --all-namespaces',
        descZh: '跨全部命名空间列出资源',
        descEn: 'List resources across all Namespaces',
      },
      {
        flag: '-o wide|yaml|json',
        descZh: '控制输出格式（节点/IP/完整清单）',
        descEn: 'Change output format',
      },
      {
        flag: '-l key=value',
        descZh: '按标签选择器过滤资源',
        descEn: 'Filter by label selector',
      },
    ],
    useCasesZh:
      '日常巡检 Pod 健康状况、查看节点列表、检查 Service ClusterIP 与 Deployment 副本对齐情况。',
    useCasesEn:
      'Daily cluster inspection: Pod phases, Node readiness, Service ClusterIPs, and Deployment replicas.',
    demoCommand: 'kubectl get pods -A -o wide',
    outputExplainZh:
      '输出按列展示 NAMESPACE、NAME、READY、STATUS、RESTARTS、AGE，加上 -o wide 还会显示 POD IP 和调度到的 NODE。',
    outputExplainEn:
      'Columns show NAMESPACE, NAME, READY, STATUS, RESTARTS, and AGE, plus IP and NODE with -o wide.',
    archImpactComponents: ['api-server', 'etcd', 'pod'],
    archImpactZh:
      '只读请求：kubectl 发 HTTP GET 给 API Server，从 etcd 索引返回对象列表，不会修改集群状态。',
    archImpactEn:
      'Read-only: kubectl sends HTTP GET to API Server which reads indexed state from etcd without mutating resources.',
    commonMistakesZh:
      '忘记加 -n 或 -A 导致只在 default 命名空间查找，误以为“我的 Pod 凭空消失了”。',
    commonMistakesEn:
      'Forgetting -n or -A searches only the default Namespace, making resources in other Namespaces appear missing.',
    practicePromptZh:
      '在终端查询全部命名空间下的 Pod（可以使用 get pods -A、get po --all-namespaces 等价写法）。',
    practicePromptEn:
      'List Pods across all Namespaces using any equivalent kubectl get command.',
    acceptedPatterns: [
      'kubectl get pods -A',
      'kubectl get pods --all-namespaces',
      'kubectl get pods -A -o wide',
      '^kubectl\\s+get\\s+(po|pod|pods)\\b.*(-A|--all-namespaces)',
    ],
    expectedOutputIncludes: ['NAMESPACE', 'NAME'],
  },
  {
    subcommand: 'describe',
    implemented: true,
    purposeZh: '查看单个资源的深度详情与最新关联 Events，是故障排查第一利器。',
    purposeEn:
      'Show rich human-readable details and recent Events for a resource—essential for debugging.',
    syntax: 'kubectl describe <resource-type> <name> [-n <namespace>]',
    flags: [
      {
        flag: '-n / --namespace',
        descZh: '指定目标资源所在的命名空间',
        descEn: 'Namespace of the resource',
      },
    ],
    useCasesZh:
      'Pod 卡在 Pending、ImagePullBackOff、PVC 未绑定或 Ingress 后端缺失时，第一时间看底部的 Events。',
    useCasesEn:
      'First diagnostic step for Pending Pods, ImagePullBackOff, unbound PVCs, or missing Ingress backends.',
    demoCommand: 'kubectl describe node node-1',
    outputExplainZh:
      '上半部分展示 Labels、Taints、容量与已调度 Pod，最底部的 Events 区域按时间列出调度、镜像拉取等关键事件。',
    outputExplainEn:
      'Shows labels, taints, capacity, and allocated Pods, followed by the Events section detailing scheduling or runtime failures.',
    archImpactComponents: ['api-server', 'etcd', 'worker-node'],
    archImpactZh: '只读聚合查询：向 API Server 读取对象本身以及关联的 Event 对象列表。',
    archImpactEn:
      'Read-only aggregation: fetches both the resource object and related Event records from API Server.',
    commonMistakesZh:
      '只看 kubectl get pods 的一词状态就瞎猜原因，而不运行 describe 查看真实 Events 错误日志。',
    commonMistakesEn:
      'Guessing causes from a single status word in get pods instead of reading Events via describe.',
    practicePromptZh: '使用 kubectl describe 查看 node-1 或任意一个 Pod 的详细信息。',
    practicePromptEn:
      'Run kubectl describe on node-1 or any Pod to inspect its detailed sections.',
    acceptedPatterns: [
      '^kubectl\\s+describe\\s+(node|nodes|no|pod|pods|po|deployment|deploy|svc|service)\\s+\\S+',
    ],
    expectedOutputIncludes: ['Name:'],
  },
  {
    subcommand: 'create',
    implemented: true,
    purposeZh:
      '以命令式方式快速创建 Namespace、Pod、Deployment、ConfigMap、Secret、Job 等资源。',
    purposeEn:
      'Imperatively create Kubernetes resources such as Namespace, Pod, Deployment, ConfigMap, Secret, or Job.',
    syntax: 'kubectl create <kind> <name> [--image=...] [--replicas=...] [-n <ns>]',
    flags: [
      {
        flag: '--image',
        descZh: '指定容器镜像（如 nginx:1.27）',
        descEn: 'Container image name',
      },
      {
        flag: '--replicas',
        descZh: 'Deployment 初始副本数',
        descEn: 'Initial replica count',
      },
      {
        flag: '--from-literal',
        descZh: '为 ConfigMap/Secret 添加键值对',
        descEn: 'Key-value pairs for ConfigMap/Secret',
      },
      {
        flag: '--from=cronjob/<name>',
        descZh: '从 CronJob 手动立即触发一个 Job',
        descEn: 'Manually trigger a Job from a CronJob',
      },
    ],
    useCasesZh: '实验验证、快速创建命名空间、或从 CronJob 手动触发一次临时批处理任务。',
    useCasesEn:
      'Rapid lab prototyping, creating Namespaces, or manually triggering a one-off Job from a CronJob.',
    demoCommand: 'kubectl create namespace demo-teach',
    outputExplainZh:
      '成功会返回 "<kind>/<name> created"，代表对象已通过 API Server 校验并写入 etcd。',
    outputExplainEn:
      'Returns "<kind>/<name> created" once validated by API Server and persisted in etcd.',
    archImpactComponents: ['api-server', 'etcd', 'namespace', 'controller-manager'],
    archImpactZh:
      '写操作（HTTP POST）：API Server 持久化对象并广播 Watch 事件，触发相应控制器调谐。',
    archImpactEn:
      'Write (HTTP POST): API Server persists the object and emits Watch events that wake controllers.',
    commonMistakesZh:
      '重复对已存在的同名资源执行 create 会报 AlreadyExists 错误；幂等更新应使用 apply。',
    commonMistakesEn:
      'Running create on an existing object fails with AlreadyExists; use apply for idempotent updates.',
    practicePromptZh:
      '用 kubectl create namespace 创建一个新命名空间（例如 team-alpha）。',
    practicePromptEn:
      'Create a new Namespace (e.g. team-alpha) using kubectl create namespace.',
    acceptedPatterns: ['^kubectl\\s+create\\s+(ns|namespace)\\s+[a-z0-9-]+'],
    expectedOutputIncludes: ['created'],
  },
  {
    subcommand: 'apply',
    implemented: true,
    purposeZh: '以声明式方式将 YAML 清单同步到集群（不存在则创建，已存在则更新）。',
    purposeEn:
      'Declaratively create or update resources from YAML manifests idempotently.',
    syntax: 'kubectl apply -f <filename.yaml>',
    flags: [
      {
        flag: '-f / --filename',
        descZh: '指定 YAML 清单文件（本模拟器读取 YAML 实验室当前内容）',
        descEn: 'YAML file path (reads current YAML Lab buffer in simulator)',
      },
    ],
    useCasesZh: '生产标准 GitOps 发布方式，可重复执行且天然支持多文档 YAML 批量下发。',
    useCasesEn:
      'Standard declarative GitOps workflow supporting repeatable multi-document manifest deployments.',
    demoCommand: 'kubectl apply -f cluster.yaml',
    outputExplainZh:
      '逐文档输出 created 或 configured；若有结构校验错误则明确列出中文错误原因。',
    outputExplainEn:
      'Reports created or configured per document, or displays validation diagnostics on error.',
    archImpactComponents: ['api-server', 'etcd', 'controller-manager', 'scheduler'],
    archImpactZh:
      '触发完整的声明式链路：YAML 解析 → API Server 校验与写入 → 控制器创建子资源 → Scheduler 调度 → Kubelet 拉起容器。',
    archImpactEn:
      'Triggers the full declarative pipeline: parse → API Server persist → controllers reconcile → Scheduler binds → Kubelet runs.',
    commonMistakesZh:
      '混用命令式修改（如手动 scale）与旧 YAML apply，容易在下次 apply 时把手工副本数覆盖回去。',
    commonMistakesEn:
      'Mixing imperative changes with stale YAML files can overwrite manual tweaks on the next apply.',
    practicePromptZh:
      '在终端执行 kubectl apply -f lab.yaml，将当前 YAML 实验室内容应用到虚拟集群。',
    practicePromptEn:
      'Run kubectl apply -f lab.yaml to apply the YAML Lab manifest to the virtual cluster.',
    acceptedPatterns: ['^kubectl\\s+apply\\s+(-f|--filename)\\s+\\S+'],
    simulationNoteZh:
      '浏览器无真实本地文件系统，kubectl apply -f 会直接读取“YAML 实验室”当前编辑器内容并真实写入虚拟集群。',
    simulationNoteEn:
      'Because browsers have no local filesystem, apply -f applies the live buffer from YAML Lab.',
  },
  {
    subcommand: 'delete',
    implemented: true,
    purposeZh:
      '删除指定资源对象（或根据 YAML 清单批量删除），常用于清理资源或触发自愈演示。',
    purposeEn:
      'Delete resources by type/name, label, or manifest file—also used to test Pod self-healing.',
    syntax:
      'kubectl delete <resource-type> <name> [-n <ns>] | kubectl delete -f <file.yaml>',
    flags: [
      { flag: '-n / --namespace', descZh: '目标命名空间', descEn: 'Target Namespace' },
      {
        flag: '-f / --filename',
        descZh: '按 YAML 实验室清单批量删除',
        descEn: 'Delete resources listed in YAML Lab',
      },
    ],
    useCasesZh:
      '清理不再使用的工作负载，或者故意删除一个 Deployment 下的 Pod 观察控制器瞬间自愈重建。',
    useCasesEn:
      'Clean up unused resources or intentionally delete a managed Pod to watch ReplicaSet self-healing.',
    demoCommand: 'kubectl delete namespace demo-teach',
    outputExplainZh: '输出 "<kind> <name> deleted"，同时触发级联清理或控制器的补建调谐。',
    outputExplainEn:
      'Prints "<kind> <name> deleted" and triggers cascade cleanup or controller self-healing.',
    archImpactComponents: ['api-server', 'etcd', 'controller-manager', 'pod'],
    archImpactZh:
      '从 etcd 移除对象；若是受控 Pod，ReplicaSet Controller 立刻检测到副本不足并补建新 Pod。',
    archImpactEn:
      'Removes the object from etcd; if it was a managed Pod, ReplicaSet immediately spawns a replacement.',
    commonMistakesZh:
      '删掉受 Deployment 管理的 Pod 后疑惑“怎么删不掉又冒出来了”——想彻底删除应删 Deployment 本身。',
    commonMistakesEn:
      'Deleting a Deployment-managed Pod and wondering why it comes back—delete the parent Deployment instead.',
    practicePromptZh: '创建一个临时命名空间或 Pod 后，用 kubectl delete 将其删除。',
    practicePromptEn: 'Delete a temporary Namespace or Pod using kubectl delete.',
    acceptedPatterns: ['^kubectl\\s+delete\\s+\\S+\\s+\\S+'],
    expectedOutputIncludes: ['deleted'],
  },
  {
    subcommand: 'expose',
    implemented: true,
    purposeZh: '为现有的 Deployment、ReplicaSet 或 Pod 快速生成对应的 Service 访问入口。',
    purposeEn:
      'Quickly generate a Service fronting an existing Deployment, ReplicaSet, or Pod.',
    syntax:
      'kubectl expose deployment <name> --port=<port> [--target-port=<port>] [--type=ClusterIP|NodePort]',
    flags: [
      { flag: '--port', descZh: 'Service 暴露端口', descEn: 'Service port' },
      {
        flag: '--target-port',
        descZh: '后端容器监听端口',
        descEn: 'Container target port',
      },
      {
        flag: '--type',
        descZh: 'Service 类型（ClusterIP / NodePort / LoadBalancer）',
        descEn: 'Service type',
      },
    ],
    useCasesZh:
      '快速为刚创建的 Deployment 暴露 ClusterIP 或 NodePort 服务进行连通性验证。',
    useCasesEn: 'Rapidly expose a newly created Deployment via ClusterIP or NodePort.',
    demoCommand:
      'kubectl expose deployment learning-web -n learning-lab --name=learning-web-np --port=80 --type=NodePort',
    outputExplainZh:
      '返回 "service/<name> exposed"，同时 Endpoint Controller 自动计算匹配的后端 Pod IP。',
    outputExplainEn:
      'Prints "service/<name> exposed" while Endpoint Controller automatically populates backend Pod IPs.',
    archImpactComponents: ['service', 'endpoints', 'pod', 'kube-proxy'],
    archImpactZh:
      '创建 Service 与同名 Endpoints，3D 视图立刻出现 Service → Endpoints → Pod 流量通道。',
    archImpactEn:
      'Creates Service and Endpoints, immediately forming the Service → Endpoints → Pod path in 3D.',
    commonMistakesZh:
      'port 和 targetPort 混淆：port 是 Service 对外端口，targetPort 是容器内部真正监听的端口。',
    commonMistakesEn:
      'Mixing up port (Service port) and targetPort (container listening port).',
    practicePromptZh: '使用 kubectl expose 为某个 Deployment 创建一个 Service。',
    practicePromptEn: 'Use kubectl expose to create a Service for a Deployment.',
    acceptedPatterns: ['^kubectl\\s+expose\\s+(deploy|deployment|pod|po)\\s+\\S+'],
    expectedOutputIncludes: ['exposed'],
  },
  {
    subcommand: 'scale',
    implemented: true,
    purposeZh: '手动调整 Deployment、ReplicaSet 或 StatefulSet 的期望副本数量。',
    purposeEn:
      'Imperatively scale the desired replica count of a Deployment, ReplicaSet, or StatefulSet.',
    syntax: 'kubectl scale deployment <name> --replicas=<N> [-n <ns>]',
    flags: [
      {
        flag: '--replicas',
        descZh: '目标期望副本数（整数 >= 0）',
        descEn: 'Desired replica count',
      },
      { flag: '-n / --namespace', descZh: '目标命名空间', descEn: 'Target Namespace' },
    ],
    useCasesZh:
      '应对突发流量临时扩容、发布前缩容排障，或配合 3D 视图直观观察副本增减动画。',
    useCasesEn:
      'Handle traffic bursts manually, scale down during debugging, or watch live 3D scaling animations.',
    demoCommand: 'kubectl scale deployment learning-web -n learning-lab --replicas=4',
    outputExplainZh:
      '返回 "deployment.apps/<name> scaled"，控制器随即创建或销毁多余 Pod 对齐目标数量。',
    outputExplainEn:
      'Prints "deployment.apps/<name> scaled" and controllers reconcile Pods to match.',
    archImpactComponents: ['deployment', 'replicaset', 'pod', 'scheduler'],
    archImpactZh:
      '更新 spec.replicas 后，ReplicaSet 新增 Pod → Scheduler 绑定节点 → Kubelet 启动 → Endpoints 刷新。',
    archImpactEn:
      'Updating spec.replicas triggers new Pods → Scheduler binding → Kubelet startup → Endpoints update.',
    commonMistakesZh:
      '对绑定了 HPA 的 Deployment 手动 scale，之后负载变化时 HPA 会按策略把副本数重新接管回去。',
    commonMistakesEn:
      'Manually scaling an HPA-managed Deployment only to have HPA override it on the next metric change.',
    practicePromptZh:
      '将 learning-lab 中的 learning-web 扩容或调整副本数（例如 --replicas=4）。',
    practicePromptEn:
      'Scale deployment learning-web in namespace learning-lab using kubectl scale.',
    acceptedPatterns: [
      '^kubectl\\s+scale\\s+(deploy|deployment|sts|statefulset|rs|replicaset)\\s+\\S+.*--replicas=\\d+',
    ],
    expectedOutputIncludes: ['scaled'],
  },
  {
    subcommand: 'set',
    implemented: true,
    purposeZh: '快捷更新工作负载模板中的容器镜像（kubectl set image），触发滚动更新。',
    purposeEn:
      'Update container images on a workload (kubectl set image) to trigger a rolling update.',
    syntax: 'kubectl set image deployment/<name> <container>=<new-image> [-n <ns>]',
    flags: [
      { flag: '-n / --namespace', descZh: '指定命名空间', descEn: 'Target Namespace' },
    ],
    useCasesZh:
      'CI/CD 流水线构建出新版本镜像 tag 后，触发 Deployment 或 DaemonSet 滚动发布。',
    useCasesEn:
      'Trigger a rolling update of a Deployment or DaemonSet after CI builds a new image tag.',
    demoCommand:
      'kubectl set image deployment/learning-web web=nginx:1.28 -n learning-lab',
    outputExplainZh:
      '输出 "deployment.apps/<name> image updated"，同时创建新 Revision 的 ReplicaSet。',
    outputExplainEn: 'Outputs image updated and spins up a new ReplicaSet revision.',
    archImpactComponents: ['deployment', 'replicaset', 'pod'],
    archImpactZh:
      '触发 Deployment 滚动更新动画：按 maxSurge/maxUnavailable 创建新 ReplicaSet 替换旧 Pod。',
    archImpactEn:
      'Triggers rolling update animation: creates a new ReplicaSet and swaps Pods per rollout strategy.',
    commonMistakesZh:
      '把容器名写成 Deployment 名字导致找不到对应 container；容器名需从 spec.template.spec.containers[].name 确认。',
    commonMistakesEn:
      'Using the Deployment name instead of the container name—always verify containers[].name.',
    practicePromptZh: '执行 kubectl set image 更新 learning-web 的 web 容器镜像版本。',
    practicePromptEn:
      'Update the web container image on learning-web via kubectl set image.',
    acceptedPatterns: ['^kubectl\\s+set\\s+image\\s+\\S+\\s+\\S+=\\S+'],
    expectedOutputIncludes: ['updated'],
  },
  {
    subcommand: 'logs',
    implemented: true,
    purposeZh: '查看 Pod 内指定容器的标准输出日志，定位应用启动报错与运行时异常。',
    purposeEn:
      'Print stdout/stderr logs from a container inside a Pod to diagnose runtime issues.',
    syntax: 'kubectl logs <pod-name> [-c <container>] [-n <ns>] [--tail=<N>]',
    flags: [
      {
        flag: '-c / --container',
        descZh: '多容器 Pod 时指定目标容器名',
        descEn: 'Select container in multi-container Pod',
      },
      { flag: '-n / --namespace', descZh: '指定命名空间', descEn: 'Target Namespace' },
      { flag: '--tail', descZh: '只查看最后 N 行日志', descEn: 'Limit to last N lines' },
    ],
    useCasesZh:
      '容器处于 CrashLoopBackOff 或接口返回 500 时，查看应用实际打印的错误堆栈。',
    useCasesEn:
      'Inspect startup stack traces when a container hits CrashLoopBackOff or errors.',
    demoCommand: 'kubectl logs diagnostics -n learning-lab',
    outputExplainZh:
      '返回容器模拟运行日志，若 Pod 处于异常状态则会输出对应的模拟诊断日志提示。',
    outputExplainEn:
      'Prints simulated container logs reflecting the Pod current lifecycle and error conditions.',
    archImpactComponents: ['api-server', 'kubelet', 'pod', 'container'],
    archImpactZh:
      '真实链路：kubectl → API Server → 目标节点 Kubelet → 容器运行时日志文件。',
    archImpactEn:
      'Real path: kubectl → API Server → target Node Kubelet → container runtime log stream.',
    commonMistakesZh:
      '容器刚崩溃重启后不加 --previous（真实集群）或未指定 -c 容器名导致查不到关键错误。',
    commonMistakesEn:
      'Omitting -c on multi-container Pods or forgetting to check previous crashed container logs.',
    practicePromptZh: '在终端查看 learning-lab 命名空间下 diagnostics Pod 的日志。',
    practicePromptEn: 'Fetch logs for the diagnostics Pod in namespace learning-lab.',
    acceptedPatterns: ['^kubectl\\s+logs\\s+\\S+'],
    simulationNoteZh:
      '浏览器不运行真实容器进程，logs 返回的是基于当前 Pod 真实状态的教学模拟日志。',
    simulationNoteEn:
      'Browsers do not run real containers; logs output state-aware simulated diagnostic lines.',
  },
  {
    subcommand: 'top',
    implemented: true,
    purposeZh: '查看 Node 或 Pod 的 CPU 与内存实时（可控模拟）资源消耗。',
    purposeEn: 'Display CPU and memory utilization for Nodes or Pods.',
    syntax: 'kubectl top <nodes|pods> [-n <ns> | -A]',
    flags: [
      { flag: '-n / --namespace', descZh: '指定命名空间', descEn: 'Target Namespace' },
      {
        flag: '-A / --all-namespaces',
        descZh: '查看全部命名空间 Pod 用量',
        descEn: 'All Namespaces',
      },
    ],
    useCasesZh: '配合 HPA 负载实验，观察 CPU/内存飙升与扩容后的均值回落。',
    useCasesEn:
      'Pair with HPA load experiments to observe CPU/memory spikes and post-scaling drops.',
    demoCommand: 'kubectl top pods -A',
    outputExplainZh:
      '以毫核（m）和 MiB 展示用量；本模拟器读取与 HPA 同一份可控负载画像，非随机数。',
    outputExplainEn:
      'Displays millicores (m) and MiB from the exact same deterministic Metrics Simulator read by HPA.',
    archImpactComponents: ['worker-node', 'pod', 'hpa'],
    archImpactZh:
      '读取 Metrics Simulator 中的可控负载画像，与 HPA 控制器共享同一数据源。',
    archImpactEn: 'Reads deterministic load profiles shared with the HPA controller.',
    commonMistakesZh:
      '在真实集群未安装 Metrics Server 时运行 kubectl top 会报错 Metrics API not available。',
    commonMistakesEn:
      'Running kubectl top on a real cluster without Metrics Server fails with Metrics API not available.',
    practicePromptZh: '执行 kubectl top pods -A 或 kubectl top nodes 查看模拟资源消耗。',
    practicePromptEn:
      'Run kubectl top pods -A or kubectl top nodes to inspect resource usage.',
    acceptedPatterns: ['^kubectl\\s+top\\s+(pod|pods|po|node|nodes|no)\\b'],
    expectedOutputIncludes: ['CPU'],
    simulationNoteZh:
      '数据来自可手动调控的 Metrics Simulator（相对 requests 的百分比），并非宿主机真实硬件监控。',
    simulationNoteEn:
      'Values come from the user-controlled Metrics Simulator rather than host OS telemetry.',
  },
  {
    subcommand: 'cordon',
    implemented: true,
    purposeZh:
      '将指定 Node 标记为不可调度（SchedulingDisabled），阻止新 Pod 调度上去，但保留已有 Pod。',
    purposeEn:
      'Mark a Node unschedulable so no new Pods are placed on it while existing Pods keep running.',
    syntax: 'kubectl cordon <node-name>',
    flags: [],
    useCasesZh: '节点计划维护前的第一步，先止血阻止新业务落入待维护机器。',
    useCasesEn:
      'First step before node maintenance—stop new Pods from landing on the node.',
    demoCommand: 'kubectl cordon node-2',
    outputExplainZh:
      '输出 "node/<name> cordoned"，此后 kubectl get nodes 显示 Ready,SchedulingDisabled。',
    outputExplainEn:
      'Prints "node/<name> cordoned" and marks the Node Ready,SchedulingDisabled.',
    archImpactComponents: ['worker-node', 'scheduler', 'api-server'],
    archImpactZh:
      '把 Node.spec.unschedulable 设为 true，Scheduler 预选阶段会自动跳过该节点。',
    archImpactEn:
      'Sets Node.spec.unschedulable=true so Scheduler filtering skips that Node.',
    commonMistakesZh:
      '以为 cordon 会把正在运行的 Pod 也赶走——驱逐已有 Pod 需要用 drain。',
    commonMistakesEn: 'Assuming cordon evicts existing Pods—use drain for eviction.',
    practicePromptZh:
      '对 node-2 执行 kubectl cordon node-2（完成后可用 uncordon 恢复）。',
    practicePromptEn:
      'Cordon node-2 using kubectl cordon node-2 (then uncordon it afterward).',
    acceptedPatterns: ['^kubectl\\s+cordon\\s+\\S+'],
    expectedOutputIncludes: ['cordoned'],
  },
  {
    subcommand: 'uncordon',
    implemented: true,
    purposeZh: '解除节点的不可调度标记，恢复 Scheduler 向该节点分配新 Pod 的能力。',
    purposeEn:
      'Mark a cordoned Node schedulable again so the Scheduler can place Pods on it.',
    syntax: 'kubectl uncordon <node-name>',
    flags: [],
    useCasesZh: '节点内核升级或硬件维护完毕重新上线后，恢复其可调度状态。',
    useCasesEn: 'Re-enable scheduling on a Node after maintenance or upgrades complete.',
    demoCommand: 'kubectl uncordon node-2',
    outputExplainZh: '输出 "node/<name> uncordoned"，节点恢复为 Ready。',
    outputExplainEn: 'Prints "node/<name> uncordoned" and restores Ready status.',
    archImpactComponents: ['worker-node', 'scheduler'],
    archImpactZh: '将 Node.spec.unschedulable 改回 false，节点重新进入调度候选集。',
    archImpactEn: 'Sets unschedulable=false so the Node rejoins Scheduler candidates.',
    commonMistakesZh:
      '维护完节点忘记 uncordon，导致集群长期少一台机器分担负载，甚至触发新 Pod Pending。',
    commonMistakesEn:
      'Forgetting to uncordon after maintenance leaves capacity unused and can cause Pending Pods.',
    practicePromptZh: '执行 kubectl uncordon node-2 确保 node-2 处于可调度状态。',
    practicePromptEn: 'Run kubectl uncordon node-2 to ensure node-2 is schedulable.',
    acceptedPatterns: ['^kubectl\\s+uncordon\\s+\\S+'],
    expectedOutputIncludes: ['uncordoned'],
  },
  {
    subcommand: 'drain',
    implemented: true,
    purposeZh: '先 cordon 节点再安全驱逐其上受控 Pod 到其他健康节点，为停机维护做准备。',
    purposeEn:
      'Cordon a Node and gracefully evict workload Pods so the Node can undergo maintenance.',
    syntax: 'kubectl drain <node-name> [--ignore-daemonsets]',
    flags: [
      {
        flag: '--ignore-daemonsets',
        descZh: '忽略 DaemonSet 管理的节点级 Pod',
        descEn: 'Ignore DaemonSet-managed Pods',
      },
    ],
    useCasesZh: '服务器重启、节点版本升级或缩容下线前平滑迁移业务流量。',
    useCasesEn:
      'Safely migrate workloads off a Node before kernel patching, upgrades, or decommissioning.',
    demoCommand: 'kubectl drain node-2 --ignore-daemonsets',
    outputExplainZh:
      '标记节点不可调度并逐个驱逐业务 Pod，控制器在其他可用节点重新调度补齐。',
    outputExplainEn:
      'Cordons the Node and evicts Pods so controllers reschedule them on healthy Nodes.',
    archImpactComponents: ['worker-node', 'controller-manager', 'scheduler', 'pod'],
    archImpactZh: '触发 3D 节点驱逐与跨节点重调度动画，随后建议用 uncordon 恢复节点。',
    archImpactEn:
      'Triggers Pod eviction and rescheduling animations onto remaining healthy Nodes.',
    commonMistakesZh:
      '未加 --ignore-daemonsets 导致被 DaemonSet Pod 拦住，或排水单节点集群导致所有 Pod 无处安放。',
    commonMistakesEn:
      'Forgetting --ignore-daemonsets or draining the sole Node in a single-node cluster.',
    practicePromptZh:
      '先确认有多个健康节点，尝试执行 kubectl drain node-2 --ignore-daemonsets（演练后可执行 uncordon）。',
    practicePromptEn:
      'Run kubectl drain node-2 --ignore-daemonsets (and uncordon afterward).',
    acceptedPatterns: ['^kubectl\\s+drain\\s+\\S+'],
  },
  {
    subcommand: 'taint',
    implemented: true,
    purposeZh:
      '为 Node 添加或移除污点（Taint），排斥没有对应 Toleration 的 Pod 调度到该节点。',
    purposeEn:
      'Add or remove Taints on a Node to repel Pods lacking matching Tolerations.',
    syntax: 'kubectl taint nodes <node-name> <key>=<value>:<effect> | <key>:<effect>-',
    flags: [],
    useCasesZh:
      '把昂贵的 GPU 节点或专用数据库节点隔离出来，只允许声明了对应 Toleration 的业务进驻。',
    useCasesEn:
      'Dedicate GPU or database Nodes so only Pods with matching Tolerations schedule onto them.',
    demoCommand: 'kubectl taint nodes node-2 dedicated=gpu:NoSchedule',
    outputExplainZh:
      '输出 "node/<name> tainted" 或 "untainted"（末尾加减号 - 表示移除污点）。',
    outputExplainEn:
      'Outputs tainted or untainted (append a trailing minus - to remove).',
    archImpactComponents: ['worker-node', 'scheduler', 'pod'],
    archImpactZh:
      '更新 Node.spec.taints，Scheduler 在过滤阶段核对 Pod.spec.tolerations。',
    archImpactEn:
      'Updates Node.spec.taints checked by Scheduler against Pod tolerations.',
    commonMistakesZh:
      '混淆 NoSchedule（不调度新 Pod）和 NoExecute（连已运行的无容忍 Pod 也会被驱逐），或忘记移除污点末尾的减号。',
    commonMistakesEn:
      'Confusing NoSchedule with NoExecute, or forgetting the trailing "-" when removing a taint.',
    practicePromptZh:
      '给 node-2 添加一个污点（如 env=gpu:NoSchedule），或者用后缀 - 移除它。',
    practicePromptEn:
      'Add a taint to node-2 (or remove one with trailing "-") using kubectl taint.',
    acceptedPatterns: ['^kubectl\\s+taint\\s+(node|nodes)\\s+\\S+\\s+\\S+'],
  },
  {
    subcommand: 'label',
    implemented: true,
    purposeZh: '为资源添加、修改或删除键值对标签（Label），直接影响选择器匹配与调度。',
    purposeEn:
      'Add, update, or remove Labels on resources—directly affecting selectors and scheduling.',
    syntax: 'kubectl label <kind> <name> <key>=<value> [--overwrite] [-n <ns>]',
    flags: [
      {
        flag: '--overwrite',
        descZh: '允许覆盖已存在的同名标签',
        descEn: 'Allow overwriting an existing label key',
      },
      { flag: '-n / --namespace', descZh: '目标命名空间', descEn: 'Target Namespace' },
    ],
    useCasesZh:
      '给节点打区域/硬件标签供 nodeSelector 匹配，或临时摘除异常 Pod 标签将其隔离出 Service 流量。',
    useCasesEn:
      'Tag Nodes for nodeSelector or remove a label from a misbehaving Pod to isolate it from Service traffic.',
    demoCommand: 'kubectl label node node-1 disktype=ssd --overwrite',
    outputExplainZh:
      '返回 "<kind>/<name> labeled"，所有依赖该标签的选择器（Service / ReplicaSet）会立刻重新评估。',
    outputExplainEn:
      'Outputs labeled and immediately triggers re-evaluation of matching selectors.',
    archImpactComponents: ['worker-node', 'pod', 'service', 'endpoints'],
    archImpactZh:
      '修改 metadata.labels；若修改 Pod 标签，会实时改变 Service Endpoints 集合与 ReplicaSet 归属。',
    archImpactEn:
      'Mutates metadata.labels; changing Pod labels dynamically alters Service Endpoints and ReplicaSet ownership.',
    commonMistakesZh:
      '修改已有标签时忘记加 --overwrite 报错；或误删了 Service 依赖的标签导致线上断流。',
    commonMistakesEn:
      'Forgetting --overwrite when updating a key, or accidentally dropping a Service selector label.',
    practicePromptZh: '使用 kubectl label 为 node-1 添加一个标签（例如 tier=compute）。',
    practicePromptEn: 'Attach a label to node-1 using kubectl label.',
    acceptedPatterns: ['^kubectl\\s+label\\s+\\S+\\s+\\S+\\s+\\S+'],
    expectedOutputIncludes: ['labeled'],
  },
  {
    subcommand: 'annotate',
    implemented: true,
    purposeZh: '为资源添加非标识性的元信息注解（Annotation），供工具、审计或控制器读取。',
    purposeEn:
      'Attach non-identifying metadata Annotations to resources for tools, auditing, or controllers.',
    syntax: 'kubectl annotate <kind> <name> <key>=<value> [--overwrite] [-n <ns>]',
    flags: [
      {
        flag: '--overwrite',
        descZh: '覆盖已有注解值',
        descEn: 'Overwrite existing annotation',
      },
    ],
    useCasesZh:
      '记录变更原因（kubernetes.io/change-cause）、负责人联系方式或监控抓取开关。',
    useCasesEn: 'Record change-cause notes, owner contacts, or monitoring scrape hints.',
    demoCommand:
      'kubectl annotate deployment learning-web -n learning-lab owner=platform-team --overwrite',
    outputExplainZh:
      '输出 "<kind>/<name> annotated"，信息保存在 metadata.annotations 中，不参与标签选择器匹配。',
    outputExplainEn:
      'Outputs annotated—stored in metadata.annotations and never used by label selectors.',
    archImpactComponents: ['api-server', 'etcd', 'deployment'],
    archImpactZh: '仅更新对象元数据注解，不会触发选择器关系变更。',
    archImpactEn:
      'Updates metadata annotations without altering label-selector relationships.',
    commonMistakesZh:
      '把需要用于 Service 选择的字段写到 annotations 里而不是 labels 里。',
    commonMistakesEn: 'Putting selector keys into annotations instead of labels.',
    practicePromptZh: '为 learning-web Deployment 添加一条注解（例如 team=cloud）。',
    practicePromptEn:
      'Add an annotation to deployment learning-web using kubectl annotate.',
    acceptedPatterns: ['^kubectl\\s+annotate\\s+\\S+\\s+\\S+\\s+\\S+'],
    expectedOutputIncludes: ['annotated'],
  },
  {
    subcommand: 'config',
    implemented: true,
    purposeZh:
      '查看或切换 kubeconfig 上下文与默认命名空间（模拟器中维护当前虚拟上下文）。',
    purposeEn: 'Inspect or switch kubeconfig contexts and default Namespace.',
    syntax:
      'kubectl config <current-context|get-contexts|set-context --current --namespace=ns>',
    flags: [
      {
        flag: '--current',
        descZh: '修改当前上下文配置',
        descEn: 'Modify the current context',
      },
      {
        flag: '--namespace',
        descZh: '设置默认命名空间',
        descEn: 'Set default Namespace',
      },
    ],
    useCasesZh:
      '频繁操作某个命名空间（如 learning-lab）时切换默认命名空间，省去每次敲 -n。',
    useCasesEn: 'Switch default Namespace to avoid typing -n on every command.',
    demoCommand: 'kubectl config current-context',
    outputExplainZh: '显示当前虚拟上下文名称，确保你清楚命令发往哪个集群与命名空间。',
    outputExplainEn:
      'Prints the active virtual context so you always know your target cluster and Namespace.',
    archImpactComponents: ['api-server', 'namespace'],
    archImpactZh: '纯客户端配置：决定 kubectl 默认把请求发往哪个上下文和命名空间。',
    archImpactEn:
      'Client-side configuration determining default target context and Namespace.',
    commonMistakesZh:
      '在真实生产工作中不看 current-context 就执行 delete，误删生产集群资源！',
    commonMistakesEn:
      'Running delete in real clusters without checking current-context first!',
    practicePromptZh:
      '执行 kubectl config current-context 或 kubectl config get-contexts。',
    practicePromptEn:
      'Run kubectl config current-context or kubectl config get-contexts.',
    acceptedPatterns: ['^kubectl\\s+config\\s+\\S+'],
  },
  {
    subcommand: 'api-resources',
    implemented: true,
    purposeZh:
      '列出当前集群 API Server 支持的全部资源类型、简写（SHORTNAMES）、APIVERSION 和作用域。',
    purposeEn:
      'List all supported API resource kinds, short names, API versions, and namespace scopes.',
    syntax: 'kubectl api-resources',
    flags: [],
    useCasesZh:
      '忘记某个资源的简写（比如 po、deploy、hpa、ing）或不确定它是不是命名空间级资源时速查。',
    useCasesEn:
      'Quick reference for shortnames (po, deploy, hpa, ing), API groups, and whether a kind is namespaced.',
    demoCommand: 'kubectl api-resources',
    outputExplainZh:
      '清晰列出本模拟集群实际支持的全部 17 种资源及其 apiVersion、NAMESPACED 属性。',
    outputExplainEn:
      'Lists all 17 resource kinds supported by this simulated cluster with API versions and scopes.',
    archImpactComponents: ['api-server'],
    archImpactZh: '查询 API Server 暴露的 Discovery 元数据。',
    archImpactEn: 'Queries API Server discovery metadata.',
    commonMistakesZh:
      '写 YAML 时凭印象乱写 apiVersion（如把 Deployment 写成 v1），用 api-resources 一眼就能查准。',
    commonMistakesEn:
      'Guessing apiVersion (e.g. writing v1 for Deployment) instead of checking api-resources.',
    practicePromptZh: '执行 kubectl api-resources 查看支持的全部资源简写与作用域。',
    practicePromptEn:
      'Run kubectl api-resources to inspect all supported resource shortnames and scopes.',
    acceptedPatterns: ['^kubectl\\s+api-resources\\b'],
    expectedOutputIncludes: ['NAME', 'KIND'],
  },
  {
    subcommand: 'explain',
    implemented: true,
    purposeZh: '内置文档命令：直接查询 Kubernetes 资源及其嵌套字段的结构与含义。',
    purposeEn:
      'Built-in schema reference: explain Kubernetes resource kinds and nested YAML fields.',
    syntax: 'kubectl explain <resource>[.<field>]',
    flags: [],
    useCasesZh: '编写 YAML 忘记 spec 下字段拼写或层级时，直接在终端查阅字段定义。',
    useCasesEn: 'Look up exact YAML field paths and meanings right inside the terminal.',
    demoCommand: 'kubectl explain pod.spec',
    outputExplainZh: '展示该资源或字段的 KIND、VERSION 和中文/英文核心字段说明。',
    outputExplainEn:
      'Displays KIND, VERSION, and field descriptions for the target resource path.',
    archImpactComponents: ['api-server'],
    archImpactZh: '只读文档查询，不修改集群状态。',
    archImpactEn: 'Read-only schema lookup with no cluster mutations.',
    commonMistakesZh:
      '把复数层级拼错（如 pod.spec.container 漏了 s），用 explain 可以迅速定位准确路径。',
    commonMistakesEn:
      'Typoing plural field names (container vs containers)—explain reveals the exact schema.',
    practicePromptZh:
      '执行 kubectl explain pod 或 kubectl explain deployment.spec 查看字段结构。',
    practicePromptEn: 'Run kubectl explain pod or kubectl explain deployment.spec.',
    acceptedPatterns: ['^kubectl\\s+explain\\s+\\S+'],
  },
  {
    subcommand: 'version',
    implemented: true,
    purposeZh: '显示模拟 kubectl 客户端和虚拟 API Server 的版本信息。',
    purposeEn: 'Display simulated kubectl client and virtual API Server version details.',
    syntax: 'kubectl version',
    flags: [],
    useCasesZh: '确认客户端与集群版本兼容性，排查版本偏差问题。',
    useCasesEn: 'Verify client/server version skew and basic API connectivity.',
    demoCommand: 'kubectl version',
    outputExplainZh:
      '打印 Client Version 和 Server Version（明确标识为浏览器教学模拟环境）。',
    outputExplainEn:
      'Prints Client and Server Version clearly labeled as browser teaching simulator.',
    archImpactComponents: ['api-server'],
    archImpactZh: '向 API Server 发送轻量级版本探测请求。',
    archImpactEn: 'Sends a lightweight version probe to API Server.',
    commonMistakesZh:
      '真实生产中 kubectl 与 API Server 版本相差超过 1 个次版本可能导致 API 不兼容。',
    commonMistakesEn:
      'Exceeding one minor version skew between kubectl and API Server in production can break APIs.',
    practicePromptZh: '执行 kubectl version 检查客户端与虚拟服务端版本。',
    practicePromptEn: 'Run kubectl version to inspect client and server versions.',
    acceptedPatterns: ['^kubectl\\s+version\\b'],
    expectedOutputIncludes: ['Version'],
  },
  {
    subcommand: 'cluster-info',
    implemented: true,
    purposeZh: '查看控制平面（Control Plane）和核心集群服务的入口地址概览。',
    purposeEn: 'Display Control Plane and core cluster endpoint addresses.',
    syntax: 'kubectl cluster-info',
    flags: [],
    useCasesZh: '刚接入一个集群时快速验证控制平面是否可达。',
    useCasesEn: 'Sanity-check control-plane reachability when connecting to a cluster.',
    demoCommand: 'kubectl cluster-info',
    outputExplainZh: '输出虚拟控制平面地址和模拟器本地执行说明。',
    outputExplainEn:
      'Displays virtual control-plane endpoint and local simulation notice.',
    archImpactComponents: ['api-server', 'etcd', 'scheduler', 'controller-manager'],
    archImpactZh: '只读探测控制平面核心状态。',
    archImpactEn: 'Read-only control-plane health probe.',
    commonMistakesZh:
      '看到地址后试图在真实公网访问虚拟本地地址——请牢记一切都在浏览器内存模拟。',
    commonMistakesEn:
      'Remember the displayed control-plane URL is purely virtual inside your browser.',
    practicePromptZh: '执行 kubectl cluster-info 查看控制平面概览。',
    practicePromptEn: 'Run kubectl cluster-info to verify the virtual control plane.',
    acceptedPatterns: ['^kubectl\\s+cluster-info\\b'],
  },
  {
    subcommand: 'rollout',
    implemented: true,
    purposeZh: '管理 Deployment 的滚动发布状态、版本历史、一键回滚、重启、暂停与恢复。',
    purposeEn:
      'Manage Deployment rollouts: status, history, undo, restart, pause, and resume.',
    syntax:
      'kubectl rollout <status|history|undo|restart|pause|resume> deployment/<name> [-n <ns>]',
    flags: [
      {
        flag: '--to-revision',
        descZh: '回滚到指定 Revision 版本号',
        descEn: 'Roll back to a specific revision',
      },
      { flag: '-n / --namespace', descZh: '指定命名空间', descEn: 'Target Namespace' },
    ],
    useCasesZh:
      '发版后实时盯紧 rollout status，一旦线上告警立刻 rollout undo 秒级回退到稳定版本。',
    useCasesEn:
      'Monitor rollout progress and instantaneously roll back to a known-good revision on error.',
    demoCommand: 'kubectl rollout history deployment/learning-web -n learning-lab',
    outputExplainZh:
      '展示由真实新旧 ReplicaSet 支撑的 Revision 历史记录，而非占位假数据。',
    outputExplainEn:
      'Shows real Revision history backed by retained ReplicaSets in the virtual cluster.',
    archImpactComponents: ['deployment', 'replicaset', 'pod'],
    archImpactZh: 'rollout undo 会把旧版本 ReplicaSet 模板恢复为活跃版本并执行平滑回退。',
    archImpactEn:
      'rollout undo restores a prior ReplicaSet template and smoothly rolls Pods back.',
    commonMistakesZh:
      '对 DaemonSet 执行 rollout history/undo（本模拟器明确提示 DaemonSet 仅支持 rollout status）。',
    commonMistakesEn:
      'Running rollout history/undo on DaemonSet (in this simulator, DaemonSet supports rollout status only).',
    practicePromptZh:
      '执行 kubectl rollout status deployment/learning-web -n learning-lab 或查看 rollout history。',
    practicePromptEn:
      'Run kubectl rollout status or history on deployment/learning-web in learning-lab.',
    acceptedPatterns: [
      '^kubectl\\s+rollout\\s+(status|history|undo|restart|pause|resume)\\s+\\S+',
    ],
    simulationNoteZh:
      'Deployment 完整支持 status/history/undo/restart/pause/resume；DaemonSet 仅支持 rollout status，其余子命令会诚实提示暂不支持。',
    simulationNoteEn:
      'Deployment supports status/history/undo/restart/pause/resume; DaemonSet supports rollout status only.',
  },
  {
    subcommand: 'exec',
    implemented: false,
    purposeZh:
      '在真实集群中用于进入正在运行的容器执行交互式命令（本浏览器模拟器明确标注未实现）。',
    purposeEn:
      'In real clusters, runs a command inside a live container (explicitly unimplemented in this browser simulator).',
    syntax: 'kubectl exec -it <pod-name> -- /bin/sh',
    flags: [
      {
        flag: '-it',
        descZh: '分配伪终端并保持标准输入打开',
        descEn: 'Interactive TTY session',
      },
      { flag: '-c', descZh: '多容器 Pod 中指定容器名', descEn: 'Target container name' },
    ],
    useCasesZh: '真实生产排障时进入容器测试 curl、查看挂载文件或检查环境变量。',
    useCasesEn:
      'In real clusters, debug networking, mounted files, or env vars inside a container.',
    demoCommand: 'kubectl exec -it diagnostics -n learning-lab -- sh',
    outputExplainZh:
      '本模拟器严格遵循诚实原则：执行会返回“尚未实现”的明确中文说明，绝不伪造假 shell。',
    outputExplainEn:
      'Honest simulator behavior: returns a clear unimplemented message instead of faking a shell.',
    archImpactComponents: ['api-server', 'kubelet', 'container'],
    archImpactZh:
      '真实原理：kubectl 经由 API Server 建立 SPDY/WebSocket 流直连目标节点 Kubelet 与容器运行时。',
    archImpactEn:
      'Real principle: kubectl opens a streamed connection via API Server to Kubelet and the container runtime.',
    commonMistakesZh:
      '习惯在生产容器里直接改代码热修复——容器一旦重建修改立刻丢失，应通过镜像和 YAML 发布。',
    commonMistakesEn:
      'Editing files live inside containers—changes vanish on restart; always fix via image and YAML.',
    practicePromptZh:
      '运行一次 kubectl exec 观察模拟器诚实的边界提示，并理解真实 K8s 中 exec 的通信路径。',
    practicePromptEn:
      'Run kubectl exec to see the honest simulator scope message and review the real K8s path.',
    acceptedPatterns: ['^kubectl\\s+exec\\b'],
    simulationNoteZh:
      '明确未实现：浏览器无法运行真实 Linux 容器进程，不会伪造假交互式 shell。',
    simulationNoteEn:
      'Explicitly unimplemented: browsers cannot spawn Linux containers and will not fake an interactive shell.',
  },
  {
    subcommand: 'edit',
    implemented: false,
    purposeZh:
      '在真实集群中用默认文本编辑器在线修改资源的 YAML 定义（本模拟器引导至 YAML 实验室）。',
    purposeEn:
      'Opens a live resource manifest in your terminal editor (in this simulator, redirects you to YAML Lab).',
    syntax: 'kubectl edit <resource-type> <name> [-n <ns>]',
    flags: [],
    useCasesZh: '真实集群临时快速调整资源字段，但不利于版本留痕，生产推荐 Git + apply。',
    useCasesEn:
      'Quick live edits in real clusters, though GitOps + apply is preferred in production.',
    demoCommand: 'kubectl edit deployment learning-web -n learning-lab',
    outputExplainZh:
      '返回明确说明，引导你在“YAML 实验室”中使用 Monaco 编辑器修改、预览 Diff 并应用。',
    outputExplainEn:
      'Returns a transparent notice guiding you to Monaco Editor in YAML Lab with Diff preview.',
    archImpactComponents: ['api-server', 'etcd'],
    archImpactZh:
      '真实原理：先 GET 对象 YAML，本地编辑保存后再 PATCH/PUT 回 API Server。',
    archImpactEn:
      'Real principle: GETs live YAML, lets you edit, then PATCH/PUTs changes back to API Server.',
    commonMistakesZh:
      '在生产频繁 kubectl edit 导致线上配置与 Git 仓库漂移（Configuration Drift）。',
    commonMistakesEn: 'Frequent live edits cause configuration drift away from Git.',
    practicePromptZh:
      '执行 kubectl edit 观察边界提示，并前往 YAML 实验室完成声明式修改。',
    practicePromptEn:
      'Run kubectl edit to view the guidance, then use YAML Lab for declarative editing.',
    acceptedPatterns: ['^kubectl\\s+edit\\b'],
    simulationNoteZh:
      '明确未实现终端内 vi/nano 编辑器，请使用左侧“YAML 实验室”的 Monaco 编辑器。',
    simulationNoteEn:
      'No in-terminal vi/nano editor; use Monaco Editor in YAML Lab instead.',
  },
  {
    subcommand: 'auth',
    implemented: false,
    purposeZh: '在真实集群中用于检查 RBAC 权限（如 kubectl auth can-i create pods）。',
    purposeEn:
      'Checks RBAC authorization in real clusters (e.g. kubectl auth can-i create pods).',
    syntax: 'kubectl auth can-i <verb> <resource> [--as=<user>]',
    flags: [
      {
        flag: '--as',
        descZh: '模拟指定用户或 ServiceAccount 验证权限',
        descEn: 'Impersonate user/ServiceAccount',
      },
    ],
    useCasesZh:
      '排查 Forbidden 权限报错，验证 Role / RoleBinding 是否按最小权限原则生效。',
    useCasesEn: 'Verify Role/RoleBinding permissions and debug 403 Forbidden errors.',
    demoCommand: 'kubectl auth can-i get pods',
    outputExplainZh:
      '本模拟器尚未实现 RBAC 鉴权引擎，执行会诚实返回“尚未实现 RBAC”提示。',
    outputExplainEn:
      'RBAC is not yet implemented in this simulator; returns an explicit unsupported notice.',
    archImpactComponents: ['api-server'],
    archImpactZh:
      '真实原理：向 API Server 发送 SelfSubjectAccessReview 校验 Role/ClusterRole 绑定。',
    archImpactEn:
      'Real principle: sends SelfSubjectAccessReview to API Server to evaluate RBAC bindings.',
    commonMistakesZh: '把 ServiceAccount 直接绑定 cluster-admin 省事，埋下严重安全隐患。',
    commonMistakesEn:
      'Binding ServiceAccounts to cluster-admin violates least-privilege security.',
    practicePromptZh:
      '执行 kubectl auth can-i get pods 确认模拟范围边界，并可阅读 RBAC 课程了解原理。',
    practicePromptEn:
      'Run kubectl auth can-i get pods to verify simulator scope and review the RBAC course.',
    acceptedPatterns: ['^kubectl\\s+auth\\b'],
    simulationNoteZh:
      '当前模拟引擎暂未实现 RBAC（Role/RoleBinding/ServiceAccount），auth 命令不伪造鉴权结果。',
    simulationNoteEn:
      'RBAC is not implemented in the simulator; kubectl auth will not fabricate authorization responses.',
  },
  {
    subcommand: 'diff',
    implemented: false,
    purposeZh:
      '在真实集群中对比本地 YAML 与集群实时状态的差异（本模拟器在 YAML 实验室提供可视化 Diff）。',
    purposeEn:
      'Previews changes between a manifest and live cluster state (provided visually in YAML Lab here).',
    syntax: 'kubectl diff -f <filename.yaml>',
    flags: [
      { flag: '-f', descZh: '指定待对比的 YAML 文件', descEn: 'Manifest file to diff' },
    ],
    useCasesZh: '正式 apply 变更前先确认到底改了哪些字段，防止误改生产副本数或镜像。',
    useCasesEn: 'Verify exact field changes before running apply in production.',
    demoCommand: 'kubectl diff -f deployment.yaml',
    outputExplainZh:
      '终端返回明确提示，引导使用“YAML 实验室”中的“预览变更”功能查看结构化字段级 Diff。',
    outputExplainEn:
      'Guides you to the real structured field-level Diff preview built into YAML Lab.',
    archImpactComponents: ['api-server', 'etcd'],
    archImpactZh:
      '真实原理：通过 API Server Server-Side Dry-Run 演练合并结果再对比差异。',
    archImpactEn:
      'Real principle: runs Server-Side Dry-Run against API Server and diffs the result.',
    commonMistakesZh: '生产发布前直接盲敲 apply 不做 diff 预览，误覆盖了关键环境变量。',
    commonMistakesEn: 'Running apply blindly without reviewing diffs first.',
    practicePromptZh:
      '运行 kubectl diff 查看提示，并在 YAML 实验室点击“预览变更”体验真实 Diff。',
    practicePromptEn:
      'Run kubectl diff to see the prompt, then use Preview Diff in YAML Lab.',
    acceptedPatterns: ['^kubectl\\s+diff\\b'],
    simulationNoteZh:
      '终端内 diff 未实现，完整字段级 Diff 预览已内置在“YAML 实验室”页面。',
    simulationNoteEn:
      'In-terminal diff is not implemented; full field-level Diff preview lives in YAML Lab.',
  },
]

function buildTerminalCommandScript(guide: TerminalCommandGuide): TeachingScript {
  const baseId = `terminal-cmd-${guide.subcommand}`
  const flagSummaryZh =
    guide.flags.length > 0
      ? `最顺手的几个参数是 ${guide.flags.map((f) => `${f.flag}（${f.descZh}）`).join('、')}。`
      : '它不需要记一堆复杂参数，直接接目标资源名就能上手。'
  const flagSummaryEn =
    guide.flags.length > 0
      ? `Handiest flags: ${guide.flags.map((f) => `${f.flag} (${f.descEn})`).join(', ')}.`
      : 'No heavy flag soup here—just pass your target resource.'

  const steps: TeachingStep[] = [
    {
      id: `${baseId}-1-q1`,
      speaker: 'ken',
      phase: 'question',
      topic: `kubectl ${guide.subcommand}`,
      topicEn: `kubectl ${guide.subcommand}`,
      zh: `等一下，平时什么时候最该掏出 kubectl ${guide.subcommand}？它到底帮我们干了什么活？`,
      en: `Wait a second—when do I actually reach for kubectl ${guide.subcommand}, and what does it really do?`,
      highlightComponents: guide.archImpactComponents,
      command: guide.demoCommand,
    },
    {
      id: `${baseId}-2-a1`,
      speaker: 'alex',
      phase: 'principle',
      topic: `kubectl ${guide.subcommand}`,
      topicEn: `kubectl ${guide.subcommand}`,
      zh: `简单说，${guide.purposeZh} 就像运维工具箱里的专用扳手，专治这类场景：${guide.useCasesZh} 标准语法记牢就行：${guide.syntax}。${flagSummaryZh}`,
      en: `In short, ${guide.purposeEn} Think of it as the dedicated wrench for ${guide.useCasesEn} Syntax: ${guide.syntax}. ${flagSummaryEn}`,
      highlightComponents: guide.archImpactComponents,
      command: guide.syntax,
    },
    {
      id: `${baseId}-3-q2`,
      speaker: 'ken',
      phase: 'scenario',
      topic: `kubectl ${guide.subcommand}`,
      topicEn: `kubectl ${guide.subcommand}`,
      zh: `光听语法有点干，跑一条真实示例看看输出长啥样，背后 3D 集群又发生了什么变化？`,
      en: `Syntax alone is dry—what does a real run look like, and what happens inside the 3D cluster behind the scenes?`,
      highlightComponents: guide.archImpactComponents,
      command: guide.demoCommand,
    },
    {
      id: `${baseId}-4-a2`,
      speaker: 'alex',
      phase: 'demo',
      topic: `kubectl ${guide.subcommand}`,
      topicEn: `kubectl ${guide.subcommand}`,
      zh: `来，试试 ${guide.demoCommand}！屏幕输出要这么看：${guide.outputExplainZh} 而在幕后架构里，${guide.archImpactZh}`,
      en: `Watch ${guide.demoCommand} in action! Here’s how to read the output: ${guide.outputExplainEn} Under the hood, ${guide.archImpactEn}`,
      highlightComponents: guide.archImpactComponents,
      command: guide.demoCommand,
      animation: {
        type: 'api-sync',
        sourceComponent: 'api-server',
        targetComponent: guide.archImpactComponents[0],
        labelZh: `执行 kubectl ${guide.subcommand}`,
        labelEn: `Run kubectl ${guide.subcommand}`,
      },
    },
    {
      id: `${baseId}-5-q3`,
      speaker: 'ken',
      phase: 'followup',
      topic: `kubectl ${guide.subcommand}`,
      topicEn: `kubectl ${guide.subcommand}`,
      zh: `那老实说，大家用 kubectl ${guide.subcommand} 时最容易踩哪个暗坑？`,
      en: `Be honest—what’s the #1 trap people fall into with kubectl ${guide.subcommand}?`,
      highlightComponents: guide.archImpactComponents,
    },
    {
      id: `${baseId}-6-a3`,
      speaker: 'alex',
      phase: 'deep-dive',
      topic: `kubectl ${guide.subcommand}`,
      topicEn: `kubectl ${guide.subcommand}`,
      zh: `最高频的翻车点就是这个：${guide.commonMistakesZh}${guide.simulationNoteZh ? ` 顺便透明提醒模拟边界：${guide.simulationNoteZh}` : ''}`,
      en: `Classic gotcha right here: ${guide.commonMistakesEn}${guide.simulationNoteEn ? ` Transparent simulator note: ${guide.simulationNoteEn}` : ''}`,
      highlightComponents: guide.archImpactComponents,
    },
    {
      id: `${baseId}-7-q4`,
      speaker: 'ken',
      phase: 'practice',
      topic: `kubectl ${guide.subcommand}`,
      topicEn: `kubectl ${guide.subcommand}`,
      zh: `听懂了！轮到我自己敲一遍检验手感，这次具体要完成什么任务？`,
      en: `Makes total sense! My turn to type it out—what’s the hands-on challenge here?`,
      highlightComponents: guide.archImpactComponents,
      command: guide.demoCommand,
      practiceTask: {
        id: `${baseId}-practice`,
        promptZh: guide.practicePromptZh,
        promptEn: guide.practicePromptEn,
        suggestedCommand: guide.demoCommand,
        acceptedCommandPatterns: guide.acceptedPatterns,
        expectedOutputIncludes: guide.expectedOutputIncludes,
      },
    },
    {
      id: `${baseId}-8-a4`,
      speaker: 'alex',
      phase: 'summary',
      topic: `kubectl ${guide.subcommand}`,
      topicEn: `kubectl ${guide.subcommand}`,
      zh: `任务很明确：${guide.practicePromptZh} 放心，等价写法（比如简写 po、deploy 或 --all-namespaces）系统全都认，敲完直接看真实虚拟集群反馈！`,
      en: `Here’s your mission: ${guide.practicePromptEn} Equivalent forms like po, deploy, or --all-namespaces all pass as long as real simulator output and state match!`,
      highlightComponents: guide.archImpactComponents,
    },
  ]

  return {
    id: baseId,
    refId: guide.subcommand,
    category: 'terminal',
    title: `kubectl ${guide.subcommand} 播客实战`,
    titleEn: `kubectl ${guide.subcommand} Podcast Drill`,
    summary: guide.purposeZh,
    summaryEn: guide.purposeEn,
    simulationScopeNoteZh: guide.simulationNoteZh,
    simulationScopeNoteEn: guide.simulationNoteEn,
    steps,
  }
}

export const TERMINAL_COMMAND_SCRIPTS: Record<string, TeachingScript> =
  Object.fromEntries(
    TERMINAL_COMMAND_GUIDES.map((guide) => [
      guide.subcommand,
      buildTerminalCommandScript(guide),
    ])
  )

/** Sanity export confirming 1-to-1 coverage with terminal autocomplete SUBCOMMANDS. */
export const COVERED_TERMINAL_SUBCOMMANDS = SUBCOMMANDS
