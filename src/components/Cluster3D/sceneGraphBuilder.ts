import { buildResourceKey } from '@/kubernetes/api-server/resourceKey'
import { COMPLETE_CLUSTER_YAML } from '@/data/completeClusterExample'
import { parseYamlDocuments } from '@/simulation/yaml/parser/parseYamlDocuments'
import type {
  ConfigMap,
  CronJob,
  DaemonSet,
  Deployment,
  Endpoints,
  HorizontalPodAutoscaler,
  Ingress,
  Job,
  KubernetesResource,
  Namespace,
  Node as K8sNode,
  PersistentVolume,
  PersistentVolumeClaim,
  Pod,
  ReplicaSet,
  Secret,
  Service,
  StatefulSet,
} from '@/types/k8s'

export type Layer3D =
  | 'control-plane'
  | 'workload'
  | 'node-runtime'
  | 'network'
  | 'config-storage'
  | 'namespace'

export type RelationEdgeType = 'ownership' | 'selection' | 'api' | 'traffic'

export type ComponentShapeKind =
  | 'api-server'
  | 'etcd'
  | 'scheduler'
  | 'controller-manager'
  | 'worker-node'
  | 'kubelet'
  | 'kube-proxy'
  | 'container-runtime'
  | 'namespace'
  | 'pod'
  | 'container'
  | 'deployment'
  | 'replicaset'
  | 'statefulset'
  | 'daemonset'
  | 'service'
  | 'endpoints'
  | 'ingress'
  | 'configmap'
  | 'secret'
  | 'pv'
  | 'pvc'
  | 'job'
  | 'cronjob'
  | 'hpa'

export type HealthVisualState = 'healthy' | 'pending' | 'fault'

export interface Cluster3DNode {
  id: string
  componentId: ComponentShapeKind
  label: string
  sublabel: string
  layer: Layer3D
  position: [number, number, number]
  color: string
  health: HealthVisualState
  namespace?: string
  resourceKey?: string
  resource?: KubernetesResource
  containerCount?: number
  isTeachingVirtual?: boolean
}

export interface Cluster3DEdge {
  id: string
  from: [number, number, number]
  to: [number, number, number]
  fromId: string
  toId: string
  relation: RelationEdgeType
  label: string
  animated: boolean
}

export interface Cluster3DLayoutOptions {
  exploded: number // 0..1
  spacing: number // 0.7..1.8
  visibleLayers: Record<Layer3D, boolean>
}

export interface Cluster3DSceneGraph {
  nodes: Cluster3DNode[]
  edges: Cluster3DEdge[]
  containers: Array<{
    id: string
    podId: string
    position: [number, number, number]
    color: string
    health: HealthVisualState
  }>
}

export const DEFAULT_VISIBLE_LAYERS: Record<Layer3D, boolean> = {
  'control-plane': true,
  workload: true,
  'node-runtime': true,
  network: true,
  'config-storage': true,
  namespace: true,
}

export const RELATION_EDGE_STYLES: Record<
  RelationEdgeType,
  { color: string; labelZh: string; labelEn: string; dashed: boolean }
> = {
  ownership: {
    color: '#2563eb',
    labelZh: '资源所有权（实线箭头）',
    labelEn: 'Resource Ownership',
    dashed: false,
  },
  selection: {
    color: '#a855f7',
    labelZh: '逻辑选择 / 隔离（虚线）',
    labelEn: 'Logical Selection / Scoping',
    dashed: true,
  },
  api: {
    color: '#06b6d4',
    labelZh: '控制面 API 通信（青色脉冲）',
    labelEn: 'API Control-Plane Sync',
    dashed: false,
  },
  traffic: {
    color: '#f59e0b',
    labelZh: '模拟网络流量（流动粒子）',
    labelEn: 'Simulated Network Traffic',
    dashed: false,
  },
}

let cachedSandboxResources: KubernetesResource[] | null = null

/**
 * Builds an isolated teaching sandbox resource snapshot from COMPLETE_CLUSTER_YAML
 * without mutating the user's real virtual etcd store.
 */
export function getIsolatedTeachingClusterResources(): KubernetesResource[] {
  if (cachedSandboxResources) return cachedSandboxResources
  const parsed = parseYamlDocuments(COMPLETE_CLUSTER_YAML)
  const base: KubernetesResource[] = []
  let idx = 1
  for (const doc of parsed.documents) {
    if (!doc.resource) continue
    const res = structuredClone(doc.resource)
    res.metadata.uid = res.metadata.uid || `sandbox-uid-${idx++}`
    if (res.kind === 'Pod') {
      res.status.phase = 'Running'
      res.status.nodeName = res.spec.nodeSelector?.['kubernetes.io/hostname'] ?? 'node-1'
      res.status.podIP = `10.244.0.${10 + idx}`
    } else if (res.kind === 'PersistentVolume') {
      res.status.phase = 'Bound'
    } else if (res.kind === 'PersistentVolumeClaim') {
      res.status.phase = 'Bound'
      res.status.volumeName = 'learning-data-pv'
    } else if (res.kind === 'Deployment') {
      res.status.readyReplicas = res.spec.replicas
      res.status.availableReplicas = res.spec.replicas
    } else if (res.kind === 'StatefulSet') {
      res.status.readyReplicas = res.spec.replicas
    } else if (res.kind === 'DaemonSet') {
      res.status.desiredNumberScheduled = 2
      res.status.numberReady = 2
    }
    base.push(res)
  }

  // Synthesize representative ReplicaSet, managed Pods, and Endpoints for the isolated teaching view
  const learningDeploy = base.find(
    (r): r is Deployment => r.kind === 'Deployment' && r.metadata.name === 'learning-web'
  )
  const rsUid = 'sandbox-rs-learning-web'
  if (learningDeploy) {
    const rs: ReplicaSet = {
      apiVersion: 'apps/v1',
      kind: 'ReplicaSet',
      metadata: {
        uid: rsUid,
        name: 'learning-web-7f8b9c',
        namespace: 'learning-lab',
        resourceVersion: '1',
        creationTimestamp: new Date().toISOString(),
        annotations: { 'deployment.kubernetes.io/revision': '1' },
        ownerReferences: [
          {
            apiVersion: 'apps/v1',
            kind: 'Deployment',
            name: learningDeploy.metadata.name,
            uid: learningDeploy.metadata.uid,
          },
        ],
      },
      spec: {
        replicas: 3,
        selector: learningDeploy.spec.selector,
        template: learningDeploy.spec.template,
      },
      status: { replicas: 3, readyReplicas: 3, availableReplicas: 3 },
    }
    base.push(rs)

    for (let i = 0; i < 3; i += 1) {
      const pod: Pod = {
        apiVersion: 'v1',
        kind: 'Pod',
        metadata: {
          uid: `sandbox-pod-web-${i}`,
          name: `learning-web-7f8b9c-${i + 1}a`,
          namespace: 'learning-lab',
          resourceVersion: '1',
          creationTimestamp: new Date().toISOString(),
          labels: { app: 'learning-web', tier: 'frontend' },
          ownerReferences: [
            {
              apiVersion: 'apps/v1',
              kind: 'ReplicaSet',
              name: rs.metadata.name,
              uid: rsUid,
            },
          ],
        },
        spec: learningDeploy.spec.template.spec,
        status: {
          phase: 'Running',
          nodeName: i % 2 === 0 ? 'node-1' : 'node-2',
          podIP: `10.244.${i % 2}.${20 + i}`,
          containerStatuses: [
            { name: 'web', ready: true, state: 'running', restartCount: 0 },
          ],
        },
      }
      base.push(pod)
    }

    const endpoints: Endpoints = {
      apiVersion: 'v1',
      kind: 'Endpoints',
      metadata: {
        uid: 'sandbox-ep-learning-web',
        name: 'learning-web',
        namespace: 'learning-lab',
        resourceVersion: '1',
        creationTimestamp: new Date().toISOString(),
      },
      addresses: [
        { ip: '10.244.0.20', podName: 'learning-web-7f8b9c-1a' },
        { ip: '10.244.1.21', podName: 'learning-web-7f8b9c-2a' },
        { ip: '10.244.0.22', podName: 'learning-web-7f8b9c-3a' },
      ],
      notReadyAddresses: [],
    }
    base.push(endpoints)
  }

  // Synthesize StatefulSet Pods & DaemonSet Pods for complete 25-component demonstration
  const mysqlSts = base.find(
    (r): r is StatefulSet => r.kind === 'StatefulSet' && r.metadata.name === 'mysql'
  )
  if (mysqlSts) {
    for (let i = 0; i < 2; i += 1) {
      base.push({
        apiVersion: 'v1',
        kind: 'Pod',
        metadata: {
          uid: `sandbox-pod-mysql-${i}`,
          name: `mysql-${i}`,
          namespace: 'learning-lab',
          resourceVersion: '1',
          creationTimestamp: new Date().toISOString(),
          labels: { app: 'mysql' },
          ownerReferences: [
            {
              apiVersion: 'apps/v1',
              kind: 'StatefulSet',
              name: mysqlSts.metadata.name,
              uid: mysqlSts.metadata.uid,
            },
          ],
        },
        spec: mysqlSts.spec.template.spec,
        status: {
          phase: 'Running',
          nodeName: i === 0 ? 'node-1' : 'node-2',
          podIP: `10.244.${i}.3${i}`,
          containerStatuses: [
            { name: 'mysql', ready: true, state: 'running', restartCount: 0 },
          ],
        },
      })
    }
  }

  const nodeAgentDs = base.find(
    (r): r is DaemonSet => r.kind === 'DaemonSet' && r.metadata.name === 'node-agent'
  )
  if (nodeAgentDs) {
    ;['node-1', 'node-2'].forEach((nodeName, i) => {
      base.push({
        apiVersion: 'v1',
        kind: 'Pod',
        metadata: {
          uid: `sandbox-pod-ds-${i}`,
          name: `node-agent-${nodeName}`,
          namespace: 'learning-lab',
          resourceVersion: '1',
          creationTimestamp: new Date().toISOString(),
          labels: { app: 'node-agent' },
          ownerReferences: [
            {
              apiVersion: 'apps/v1',
              kind: 'DaemonSet',
              name: nodeAgentDs.metadata.name,
              uid: nodeAgentDs.metadata.uid,
            },
          ],
        },
        spec: nodeAgentDs.spec.template.spec,
        status: {
          phase: 'Running',
          nodeName,
          podIP: `10.244.${i}.4${i}`,
          containerStatuses: [
            { name: 'fluent-bit', ready: true, state: 'running', restartCount: 0 },
          ],
        },
      })
    })
  }

  cachedSandboxResources = base
  return base
}

function keyOf(r: KubernetesResource): string {
  return buildResourceKey(r.kind, r.metadata.name, r.metadata.namespace)
}

function podHealth(pod: Pod): HealthVisualState {
  if (
    pod.status.phase === 'Failed' ||
    pod.status.phase === 'ImagePullBackOff' ||
    pod.status.phase === 'CrashLoopBackOff'
  ) {
    return 'fault'
  }
  if (pod.status.phase === 'Pending' || pod.status.phase === 'ContainerCreating') {
    return 'pending'
  }
  return 'healthy'
}

function nodeHealth(node: K8sNode): HealthVisualState {
  const ready = node.status.conditions.some(
    (c) => c.type === 'Ready' && c.status === 'True'
  )
  if (!ready) return 'fault'
  if (node.spec.unschedulable) return 'pending'
  return 'healthy'
}

export function buildCluster3DSceneGraph(
  resources: KubernetesResource[],
  options: Cluster3DLayoutOptions = {
    exploded: 0,
    spacing: 1,
    visibleLayers: DEFAULT_VISIBLE_LAYERS,
  }
): Cluster3DSceneGraph {
  const nodes: Cluster3DNode[] = []
  const edges: Cluster3DEdge[] = []
  const containers: Cluster3DSceneGraph['containers'] = []

  const s = Math.max(0.6, Math.min(2, options.spacing))
  const explodeY = options.exploded * 3.8
  const explodeZ = options.exploded * 2.2
  const posById = new Map<string, [number, number, number]>()

  const pushNode = (node: Cluster3DNode) => {
    if (!options.visibleLayers[node.layer]) return
    nodes.push(node)
    posById.set(node.id, node.position)
  }

  const pushEdge = (
    fromId: string,
    toId: string,
    relation: RelationEdgeType,
    label: string,
    animated = false
  ) => {
    const from = posById.get(fromId)
    const to = posById.get(toId)
    if (!from || !to) return
    edges.push({
      id: `${relation}:${fromId}->${toId}`,
      from,
      to,
      fromId,
      toId,
      relation,
      label,
      animated,
    })
  }

  // 1. Control Plane Layer (Top)
  const cpY = 9.5 + explodeY * 1.4
  const cpZ = -3.5 * s - explodeZ * 0.6
  pushNode({
    id: 'cp:etcd',
    componentId: 'etcd',
    label: 'etcd',
    sublabel: '分布式键值存储',
    layer: 'control-plane',
    position: [-5.5 * s, cpY, cpZ],
    color: '#0f766e',
    health: 'healthy',
    isTeachingVirtual: true,
  })
  pushNode({
    id: 'cp:api-server',
    componentId: 'api-server',
    label: 'API Server',
    sublabel: '集群控制中枢',
    layer: 'control-plane',
    position: [0, cpY + 0.5, cpZ],
    color: '#0284c7',
    health: 'healthy',
    isTeachingVirtual: true,
  })
  pushNode({
    id: 'cp:scheduler',
    componentId: 'scheduler',
    label: 'Scheduler',
    sublabel: '调度器',
    layer: 'control-plane',
    position: [5.5 * s, cpY, cpZ],
    color: '#d97706',
    health: 'healthy',
    isTeachingVirtual: true,
  })
  pushNode({
    id: 'cp:controller-manager',
    componentId: 'controller-manager',
    label: 'Controller Manager',
    sublabel: '控制器管理器',
    layer: 'control-plane',
    position: [10.5 * s, cpY, cpZ],
    color: '#4f46e5',
    health: 'healthy',
    isTeachingVirtual: true,
  })

  pushEdge('cp:api-server', 'cp:etcd', 'api', '状态持久化 / Watch', true)
  pushEdge('cp:api-server', 'cp:scheduler', 'api', 'Pod 调度 Watch / Bind', true)
  pushEdge('cp:api-server', 'cp:controller-manager', 'api', '控制循环调谐通信', true)

  // Filter resource collections
  const k8sNodes = resources.filter((r): r is K8sNode => r.kind === 'Node')
  const namespaces = resources.filter((r): r is Namespace => r.kind === 'Namespace')
  const deployments = resources.filter((r): r is Deployment => r.kind === 'Deployment')
  const replicaSets = resources.filter((r): r is ReplicaSet => r.kind === 'ReplicaSet')
  const statefulSets = resources.filter((r): r is StatefulSet => r.kind === 'StatefulSet')
  const daemonSets = resources.filter((r): r is DaemonSet => r.kind === 'DaemonSet')
  const jobs = resources.filter((r): r is Job => r.kind === 'Job')
  const cronJobs = resources.filter((r): r is CronJob => r.kind === 'CronJob')
  const hpas = resources.filter(
    (r): r is HorizontalPodAutoscaler => r.kind === 'HorizontalPodAutoscaler'
  )
  const pods = resources.filter((r): r is Pod => r.kind === 'Pod')
  const services = resources.filter((r): r is Service => r.kind === 'Service')
  const endpointsList = resources.filter((r): r is Endpoints => r.kind === 'Endpoints')
  const ingresses = resources.filter((r): r is Ingress => r.kind === 'Ingress')
  const configMaps = resources.filter((r): r is ConfigMap => r.kind === 'ConfigMap')
  const secrets = resources.filter((r): r is Secret => r.kind === 'Secret')
  const pvcs = resources.filter(
    (r): r is PersistentVolumeClaim => r.kind === 'PersistentVolumeClaim'
  )
  const pvs = resources.filter(
    (r): r is PersistentVolume => r.kind === 'PersistentVolume'
  )

  // 2. Worker Node & Runtime Layer (Middle-Base)
  const nodeY = 1.6
  const nodeZ = 1.5 * s
  const nodeSpread = 7.5 * s
  const nodePosMap = new Map<string, [number, number, number]>()

  k8sNodes.forEach((node, index) => {
    const x = (index - (k8sNodes.length - 1) / 2) * nodeSpread
    const health = nodeHealth(node)
    const nodeId = keyOf(node)
    nodePosMap.set(node.metadata.name, [x, nodeY, nodeZ])

    pushNode({
      id: nodeId,
      componentId: 'worker-node',
      label: node.metadata.name,
      sublabel:
        health === 'fault' ? 'NotReady' : health === 'pending' ? 'Cordoned' : 'Ready',
      layer: 'node-runtime',
      position: [x, nodeY, nodeZ],
      color: health === 'fault' ? '#dc2626' : '#0369a1',
      health,
      resourceKey: nodeId,
      resource: node,
    })

    // Node daemon components hosted on each Worker Node
    const kubeletId = `daemon:kubelet:${node.metadata.name}`
    const proxyId = `daemon:kube-proxy:${node.metadata.name}`
    const runtimeId = `daemon:runtime:${node.metadata.name}`

    pushNode({
      id: kubeletId,
      componentId: 'kubelet',
      label: 'Kubelet',
      sublabel: node.metadata.name,
      layer: 'node-runtime',
      position: [x - 2.1 * s, nodeY + 0.65, nodeZ + 1.5 * s],
      color: '#0ea5e9',
      health,
      isTeachingVirtual: true,
    })
    pushNode({
      id: runtimeId,
      componentId: 'container-runtime',
      label: 'Runtime',
      sublabel: 'containerd (CRI)',
      layer: 'node-runtime',
      position: [x, nodeY + 0.55, nodeZ + 1.65 * s],
      color: '#06b6d4',
      health,
      isTeachingVirtual: true,
    })
    pushNode({
      id: proxyId,
      componentId: 'kube-proxy',
      label: 'kube-proxy',
      sublabel: node.metadata.name,
      layer: 'node-runtime',
      position: [x + 2.1 * s, nodeY + 0.65, nodeZ + 1.5 * s],
      color: '#8b5cf6',
      health,
      isTeachingVirtual: true,
    })

    pushEdge('cp:api-server', kubeletId, 'api', 'Kubelet 心跳与 PodSpec 同步', true)
    pushEdge(kubeletId, runtimeId, 'api', 'CRI 容器启停调用', false)
  })

  // 3. Pods placed physically above their assigned Worker Node (or floating Pending queue)
  const podCountPerNode = new Map<string, number>()
  let unscheduledCount = 0

  pods.forEach((pod) => {
    const podId = keyOf(pod)
    const health = podHealth(pod)
    const assignedNodePos = pod.status.nodeName
      ? nodePosMap.get(pod.status.nodeName)
      : undefined

    let x: number
    let y: number
    let z: number

    if (assignedNodePos) {
      const slot = podCountPerNode.get(pod.status.nodeName!) ?? 0
      podCountPerNode.set(pod.status.nodeName!, slot + 1)
      const col = slot % 3
      const row = Math.floor(slot / 3)
      x = assignedNodePos[0] + (col - 1) * 1.55 * s
      y = assignedNodePos[1] + 1.9 + row * 1.25 + explodeY * 0.35
      z = assignedNodePos[2] - 0.65 * s + row * 0.6
    } else {
      x = -9.5 * s + unscheduledCount * 1.8 * s
      y = 5.5 + explodeY * 0.5
      z = -1.2 * s
      unscheduledCount += 1
    }

    const color =
      health === 'fault' ? '#ef4444' : health === 'pending' ? '#f59e0b' : '#10b981'

    pushNode({
      id: podId,
      componentId: 'pod',
      label: pod.metadata.name,
      sublabel: pod.status.phase,
      layer: 'workload',
      position: [x, y, z],
      color,
      health,
      namespace: pod.metadata.namespace,
      resourceKey: podId,
      resource: pod,
      containerCount: Math.max(1, pod.spec.containers.length),
    })

    // InstancedMesh child Container mini-cubes nested inside/alongside Pod
    if (options.visibleLayers.workload) {
      const cCount = Math.max(1, pod.spec.containers.length)
      for (let c = 0; c < cCount; c += 1) {
        const offset = (c - (cCount - 1) / 2) * 0.38
        containers.push({
          id: `${podId}:container:${c}`,
          podId,
          position: [x + offset, y, z],
          color: health === 'fault' ? '#fca5a5' : '#34d399',
          health,
        })
      }
    }

    if (pod.status.nodeName) {
      const nodeRes = k8sNodes.find((n) => n.metadata.name === pod.status.nodeName)
      if (nodeRes) {
        pushEdge(keyOf(nodeRes), podId, 'ownership', 'Pod 调度运行于 Node', false)
      }
    }
  })

  // 4. Workload Controllers Layer (Upper-Left / Mid-High)
  const wlY = 6.2 + explodeY * 0.8
  const wlX = -9.2 * s

  deployments.forEach((deploy, idx) => {
    const id = keyOf(deploy)
    pushNode({
      id,
      componentId: 'deployment',
      label: deploy.metadata.name,
      sublabel: `${deploy.status.readyReplicas}/${deploy.spec.replicas} Ready`,
      layer: 'workload',
      position: [wlX, wlY, (-2 + idx * 2.2) * s],
      color: '#2563eb',
      health: deploy.status.readyReplicas >= deploy.spec.replicas ? 'healthy' : 'pending',
      namespace: deploy.metadata.namespace,
      resourceKey: id,
      resource: deploy,
    })
  })

  replicaSets.forEach((rs, idx) => {
    const id = keyOf(rs)
    pushNode({
      id,
      componentId: 'replicaset',
      label: rs.metadata.name,
      sublabel: `RS ${rs.status.readyReplicas}/${rs.spec.replicas}`,
      layer: 'workload',
      position: [wlX + 3.2 * s, wlY - 0.5, (-2 + idx * 2.1) * s],
      color: '#16a34a',
      health: rs.status.readyReplicas >= rs.spec.replicas ? 'healthy' : 'pending',
      namespace: rs.metadata.namespace,
      resourceKey: id,
      resource: rs,
    })

    const ownerDeploy = rs.metadata.ownerReferences?.find((o) => o.kind === 'Deployment')
    const deploy = ownerDeploy
      ? deployments.find(
          (d) =>
            d.metadata.uid === ownerDeploy.uid || d.metadata.name === ownerDeploy.name
        )
      : undefined
    if (deploy) {
      pushEdge(keyOf(deploy), id, 'ownership', 'Deployment 拥有 ReplicaSet', false)
    }
  })

  statefulSets.forEach((sts, idx) => {
    const id = keyOf(sts)
    pushNode({
      id,
      componentId: 'statefulset',
      label: sts.metadata.name,
      sublabel: `STS ${sts.status.readyReplicas}/${sts.spec.replicas}`,
      layer: 'workload',
      position: [wlX, wlY - 1.6, (3.2 + idx * 2.2) * s],
      color: '#db2777',
      health: sts.status.readyReplicas >= sts.spec.replicas ? 'healthy' : 'pending',
      namespace: sts.metadata.namespace,
      resourceKey: id,
      resource: sts,
    })
  })

  daemonSets.forEach((ds, idx) => {
    const id = keyOf(ds)
    pushNode({
      id,
      componentId: 'daemonset',
      label: ds.metadata.name,
      sublabel: `DS ${ds.status.numberReady}/${ds.status.desiredNumberScheduled}`,
      layer: 'workload',
      position: [wlX + 3.2 * s, wlY - 1.8, (3.2 + idx * 2.2) * s],
      color: '#ea580c',
      health:
        ds.status.numberReady >= ds.status.desiredNumberScheduled ? 'healthy' : 'pending',
      namespace: ds.metadata.namespace,
      resourceKey: id,
      resource: ds,
    })
  })

  cronJobs.forEach((cj, idx) => {
    const id = keyOf(cj)
    pushNode({
      id,
      componentId: 'cronjob',
      label: cj.metadata.name,
      sublabel: cj.spec.schedule,
      layer: 'workload',
      position: [wlX, wlY + 1.8, (2.2 + idx * 2.2) * s],
      color: '#9333ea',
      health: cj.spec.suspend ? 'pending' : 'healthy',
      namespace: cj.metadata.namespace,
      resourceKey: id,
      resource: cj,
    })
  })

  jobs.forEach((job, idx) => {
    const id = keyOf(job)
    const health: HealthVisualState =
      job.status.condition === 'Failed'
        ? 'fault'
        : job.status.condition === 'Complete'
          ? 'healthy'
          : 'pending'
    pushNode({
      id,
      componentId: 'job',
      label: job.metadata.name,
      sublabel: `${job.status.condition ?? 'Running'} ${job.status.succeeded}/${job.spec.completions ?? 1}`,
      layer: 'workload',
      position: [wlX + 3.2 * s, wlY + 1.8, (2.2 + idx * 2.2) * s],
      color: health === 'fault' ? '#dc2626' : '#8b5cf6',
      health,
      namespace: job.metadata.namespace,
      resourceKey: id,
      resource: job,
    })
    const ownerCj = job.metadata.ownerReferences?.find((o) => o.kind === 'CronJob')
    const cj = ownerCj
      ? cronJobs.find(
          (c) => c.metadata.uid === ownerCj.uid || c.metadata.name === ownerCj.name
        )
      : undefined
    if (cj) {
      pushEdge(keyOf(cj), id, 'ownership', 'CronJob 定时创建 Job', false)
    }
  })

  hpas.forEach((hpa, idx) => {
    const id = keyOf(hpa)
    pushNode({
      id,
      componentId: 'hpa',
      label: hpa.metadata.name,
      sublabel: `HPA ${hpa.status.currentReplicas}/${hpa.spec.maxReplicas}`,
      layer: 'workload',
      position: [wlX - 2.8 * s, wlY + 0.6, (-1 + idx * 2.2) * s],
      color: '#06b6d4',
      health: 'healthy',
      namespace: hpa.metadata.namespace,
      resourceKey: id,
      resource: hpa,
    })

    const target = resources.find(
      (r) =>
        r.kind === hpa.spec.scaleTargetRef.kind &&
        r.metadata.name === hpa.spec.scaleTargetRef.name &&
        r.metadata.namespace === hpa.metadata.namespace
    )
    if (target) {
      pushEdge(id, keyOf(target), 'selection', 'HPA scaleTargetRef 弹性扩缩容', true)
    }
  })

  // Connect Workload Owners -> Pods (Ownership solid lines)
  pods.forEach((pod) => {
    const podId = keyOf(pod)
    for (const owner of pod.metadata.ownerReferences ?? []) {
      const ownerRes = resources.find(
        (r) =>
          r.kind === owner.kind &&
          (r.metadata.uid === owner.uid || r.metadata.name === owner.name) &&
          r.metadata.namespace === pod.metadata.namespace
      )
      if (ownerRes) {
        pushEdge(keyOf(ownerRes), podId, 'ownership', `${owner.kind} 拥有 Pod`, false)
      }
    }
  })

  // 5. Network Layer (Right)
  const netX = 9.5 * s
  const netY = 5.4 + explodeY * 0.6

  ingresses.forEach((ing, idx) => {
    const id = keyOf(ing)
    const hasMissingBackend = Boolean(ing.status.message)
    pushNode({
      id,
      componentId: 'ingress',
      label: ing.metadata.name,
      sublabel: hasMissingBackend ? '⚠ Backend 缺失' : 'L7 静态路由规则',
      layer: 'network',
      position: [netX + 1.8 * s, netY + 2.4, (-1.5 + idx * 2.2) * s],
      color: hasMissingBackend ? '#dc2626' : '#6366f1',
      health: hasMissingBackend ? 'fault' : 'healthy',
      namespace: ing.metadata.namespace,
      resourceKey: id,
      resource: ing,
    })
  })

  services.forEach((svc, idx) => {
    const id = keyOf(svc)
    pushNode({
      id,
      componentId: 'service',
      label: svc.metadata.name,
      sublabel: svc.spec.type,
      layer: 'network',
      position: [netX, netY, (-2 + idx * 2.4) * s],
      color: '#7c3aed',
      health: 'healthy',
      namespace: svc.metadata.namespace,
      resourceKey: id,
      resource: svc,
    })
  })

  endpointsList.forEach((ep, idx) => {
    const id = keyOf(ep)
    pushNode({
      id,
      componentId: 'endpoints',
      label: ep.metadata.name,
      sublabel: `${ep.addresses.length} Endpoints`,
      layer: 'network',
      position: [netX - 2.6 * s, netY - 0.6, (-2 + idx * 2.4) * s],
      color: ep.addresses.length > 0 ? '#a855f7' : '#f59e0b',
      health: ep.addresses.length > 0 ? 'healthy' : 'pending',
      namespace: ep.metadata.namespace,
      resourceKey: id,
      resource: ep,
    })

    const svc = services.find(
      (sItem) =>
        sItem.metadata.name === ep.metadata.name &&
        sItem.metadata.namespace === ep.metadata.namespace
    )
    if (svc) {
      pushEdge(keyOf(svc), id, 'selection', 'Service 选择 Endpoints', false)
    }

    ep.addresses.forEach((addr) => {
      const targetPod = pods.find(
        (p) =>
          p.metadata.name === addr.podName &&
          p.metadata.namespace === ep.metadata.namespace
      )
      if (targetPod) {
        pushEdge(id, keyOf(targetPod), 'traffic', '模拟服务转发流量', true)
      }
    })
  })

  ingresses.forEach((ing) => {
    const ingId = keyOf(ing)
    const names = new Set<string>()
    if (ing.spec.defaultBackend) names.add(ing.spec.defaultBackend.service.name)
    for (const rule of ing.spec.rules ?? []) {
      for (const p of rule.http?.paths ?? []) names.add(p.backend.service.name)
    }
    for (const svcName of names) {
      const target = services.find(
        (sv) =>
          sv.metadata.name === svcName && sv.metadata.namespace === ing.metadata.namespace
      )
      if (target) {
        pushEdge(ingId, keyOf(target), 'traffic', 'Ingress 静态路由指向 Service', true)
      }
    }
  })

  // 6. Config & Storage Layer (Bottom Front)
  const csY = -1.8 - explodeY * 0.7
  const csZ = 5.6 * s + explodeZ * 0.7

  configMaps.forEach((cm, idx) => {
    const id = keyOf(cm)
    pushNode({
      id,
      componentId: 'configmap',
      label: cm.metadata.name,
      sublabel: `ConfigMap (${Object.keys(cm.data).length})`,
      layer: 'config-storage',
      position: [(-6.5 + idx * 2.4) * s, csY, csZ],
      color: '#f59e0b',
      health: 'healthy',
      namespace: cm.metadata.namespace,
      resourceKey: id,
      resource: cm,
    })
  })

  secrets.forEach((sec, idx) => {
    const id = keyOf(sec)
    pushNode({
      id,
      componentId: 'secret',
      label: sec.metadata.name,
      sublabel: sec.type ?? 'Opaque',
      layer: 'config-storage',
      position: [(-1.5 + idx * 2.4) * s, csY, csZ],
      color: '#e11d48',
      health: 'healthy',
      namespace: sec.metadata.namespace,
      resourceKey: id,
      resource: sec,
    })
  })

  pvcs.forEach((pvc, idx) => {
    const id = keyOf(pvc)
    const health: HealthVisualState = pvc.status.phase === 'Bound' ? 'healthy' : 'pending'
    pushNode({
      id,
      componentId: 'pvc',
      label: pvc.metadata.name,
      sublabel: `PVC · ${pvc.status.phase}`,
      layer: 'config-storage',
      position: [(3.0 + idx * 2.4) * s, csY, csZ],
      color: health === 'healthy' ? '#14b8a6' : '#f59e0b',
      health,
      namespace: pvc.metadata.namespace,
      resourceKey: id,
      resource: pvc,
    })
  })

  pvs.forEach((pv, idx) => {
    const id = keyOf(pv)
    pushNode({
      id,
      componentId: 'pv',
      label: pv.metadata.name,
      sublabel: `PV · ${pv.spec.capacity}`,
      layer: 'config-storage',
      position: [(3.0 + idx * 2.6) * s, csY - 2.1 - explodeY * 0.3, csZ + 1.4 * s],
      color: '#059669',
      health: pv.status.phase === 'Released' ? 'pending' : 'healthy',
      resourceKey: id,
      resource: pv,
    })
  })

  pvcs.forEach((pvc) => {
    if (!pvc.status.volumeName) return
    const boundPv = pvs.find((pv) => pv.metadata.name === pvc.status.volumeName)
    if (boundPv) {
      pushEdge(keyOf(pvc), keyOf(boundPv), 'ownership', 'PVC 绑定至 PV', false)
    }
  })

  // Pod -> ConfigMap / Secret / PVC logical mounts
  pods.forEach((pod) => {
    const podId = keyOf(pod)
    for (const volume of pod.spec.volumes ?? []) {
      if (volume.configMap?.name) {
        const cm = configMaps.find(
          (c) =>
            c.metadata.name === volume.configMap!.name &&
            c.metadata.namespace === pod.metadata.namespace
        )
        if (cm) pushEdge(podId, keyOf(cm), 'selection', 'Pod 挂载 ConfigMap', false)
      }
      if (volume.secret?.secretName) {
        const sec = secrets.find(
          (sItem) =>
            sItem.metadata.name === volume.secret!.secretName &&
            sItem.metadata.namespace === pod.metadata.namespace
        )
        if (sec) pushEdge(podId, keyOf(sec), 'selection', 'Pod 挂载 Secret', false)
      }
      if (volume.persistentVolumeClaim?.claimName) {
        const pvc = pvcs.find(
          (pItem) =>
            pItem.metadata.name === volume.persistentVolumeClaim!.claimName &&
            pItem.metadata.namespace === pod.metadata.namespace
        )
        if (pvc) pushEdge(podId, keyOf(pvc), 'selection', 'Pod 挂载 PVC', false)
      }
    }
  })

  // 7. Namespace Layer: strictly represents LOGICAL resource scoping, orthogonal to physical Nodes!
  namespaces.forEach((ns, idx) => {
    const nsId = keyOf(ns)
    pushNode({
      id: nsId,
      componentId: 'namespace',
      label: `ns/${ns.metadata.name}`,
      sublabel: '逻辑隔离范围（非物理节点）',
      layer: 'namespace',
      position: [(-6.5 + idx * 5.2) * s, 7.6 + explodeY * 0.9, -6.2 * s - explodeZ * 0.4],
      color: '#0891b2',
      health: 'healthy',
      namespace: ns.metadata.name,
      resourceKey: nsId,
      resource: ns,
    })

    // Connect Namespace logically to top-level resources in that Namespace (NOT physical Nodes)
    const logicalMembers = [
      ...deployments,
      ...services,
      ...statefulSets,
      ...daemonSets,
    ].filter((r) => r.metadata.namespace === ns.metadata.name)
    logicalMembers.slice(0, 6).forEach((member) => {
      pushEdge(nsId, keyOf(member), 'selection', 'Namespace 逻辑资源隔离', false)
    })
  })

  return { nodes, edges, containers }
}
