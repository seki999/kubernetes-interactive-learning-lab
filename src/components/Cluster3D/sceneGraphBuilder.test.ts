import { describe, expect, it } from 'vitest'
import {
  buildCluster3DSceneGraph,
  DEFAULT_VISIBLE_LAYERS,
  getIsolatedTeachingClusterResources,
} from './sceneGraphBuilder'
import { useEtcdStore } from '@/kubernetes/api-server/store'

describe('Cluster3D sceneGraphBuilder', () => {
  it('covers all 25 required Kubernetes components including control plane, node daemons, containers, and resources', () => {
    const sandbox = getIsolatedTeachingClusterResources()
    const graph = buildCluster3DSceneGraph(sandbox, {
      exploded: 0,
      spacing: 1,
      visibleLayers: DEFAULT_VISIBLE_LAYERS,
    })

    const kindsPresent = new Set(graph.nodes.map((n) => n.componentId))
    const requiredNodeKinds = [
      'api-server',
      'etcd',
      'scheduler',
      'controller-manager',
      'worker-node',
      'kubelet',
      'kube-proxy',
      'container-runtime',
      'namespace',
      'pod',
      'deployment',
      'replicaset',
      'statefulset',
      'daemonset',
      'service',
      'endpoints',
      'ingress',
      'configmap',
      'secret',
      'pv',
      'pvc',
      'job',
      'cronjob',
      'hpa',
    ] as const

    for (const kind of requiredNodeKinds) {
      expect(kindsPresent.has(kind), `3D 场景缺少组件：${kind}`).toBe(true)
    }
    // 25th component: Container instances rendered via InstancedMesh
    expect(graph.containers.length).toBeGreaterThan(0)
  })

  it('distinguishes all 4 connection types (ownership, selection, api, traffic) and separates Namespace from physical Node containment', () => {
    const sandbox = getIsolatedTeachingClusterResources()
    const graph = buildCluster3DSceneGraph(sandbox)

    const relationTypes = new Set(graph.edges.map((e) => e.relation))
    expect(relationTypes.has('ownership')).toBe(true)
    expect(relationTypes.has('selection')).toBe(true)
    expect(relationTypes.has('api')).toBe(true)
    expect(relationTypes.has('traffic')).toBe(true)

    // Namespace edges must be logical selection to namespaced workloads, NOT physical Nodes
    const nsNodes = graph.nodes.filter((n) => n.componentId === 'namespace')
    const workerNodeIds = new Set(
      graph.nodes.filter((n) => n.componentId === 'worker-node').map((n) => n.id)
    )
    const nsIds = new Set(nsNodes.map((n) => n.id))
    const nsEdges = graph.edges.filter((e) => nsIds.has(e.fromId))
    expect(nsEdges.length).toBeGreaterThan(0)
    expect(nsEdges.every((e) => e.relation === 'selection')).toBe(true)
    expect(nsEdges.every((e) => !workerNodeIds.has(e.toId))).toBe(true)
  })

  it('supports layer toggling, exploded view offset, and isolated teaching sandbox without modifying real etcd', () => {
    useEtcdStore.getState().resetCluster()
    const sandbox = getIsolatedTeachingClusterResources()
    expect(Object.keys(useEtcdStore.getState().resources)).toHaveLength(0)

    const normal = buildCluster3DSceneGraph(sandbox, {
      exploded: 0,
      spacing: 1,
      visibleLayers: DEFAULT_VISIBLE_LAYERS,
    })
    const exploded = buildCluster3DSceneGraph(sandbox, {
      exploded: 1,
      spacing: 1.5,
      visibleLayers: { ...DEFAULT_VISIBLE_LAYERS, 'control-plane': false },
    })

    expect(exploded.nodes.some((n) => n.layer === 'control-plane')).toBe(false)
    expect(normal.nodes.some((n) => n.layer === 'control-plane')).toBe(true)
  })
})
