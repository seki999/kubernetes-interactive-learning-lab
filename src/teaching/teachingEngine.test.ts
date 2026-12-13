import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DialogueEngine,
  HighlightEngine,
  PracticeEngine,
  QuizEngine,
  SceneEngine,
  SpeechEngine,
  TimelineEngine,
  formatFourLinePodcastScript,
  isEquivalentKubectlCommand,
  progressEngine,
  subscribeTeachingEvents,
  resetTeachingEventBusForTests,
  useTeachingStore,
  type RichQuizQuestion,
  type TeachingScript,
} from './index'
import { emitDomainEvent } from '@/simulation/event-bus/eventBus'
import { useEtcdStore } from '@/kubernetes/api-server/store'
import { useProgressStore } from '@/stores/useProgressStore'
import { ensureDefaultClusterSeed } from '@/kubernetes/api-server/bootstrap'

const SAMPLE_SCRIPT: TeachingScript = {
  id: 'test-script',
  refId: 'test',
  category: 'course',
  title: '测试脚本',
  titleEn: 'Test Script',
  summary: '测试总结',
  summaryEn: 'Test Summary',
  steps: [
    {
      id: 's1',
      speaker: 'alex',
      phase: 'scenario',
      topic: 'Topic A',
      zh: '第一步中文讲解内容',
      en: 'Step 1 English narration',
      highlightComponents: ['api-server'],
      cameraTarget: { position: [0, 10, 15], lookAt: [0, 5, 0] },
      yamlLines: [1, 4],
      animation: {
        type: 'api-sync',
        sourceComponent: 'api-server',
        targetComponent: 'etcd',
      },
    },
    {
      id: 's2',
      speaker: 'ken',
      phase: 'question',
      topic: 'Topic B',
      zh: '第二步等待模拟事件',
      en: 'Step 2 awaiting real domain event',
      highlightComponents: ['pod'],
      waitForEvent: 'POD_READY',
    },
    {
      id: 's3',
      speaker: 'alex',
      phase: 'summary',
      topic: 'Topic B',
      zh: '第三步总结内容',
      en: 'Step 3 summary',
      highlightComponents: ['pod'],
    },
  ],
}

describe('Unified Teaching Engine (8 Subsystems)', () => {
  beforeEach(() => {
    resetTeachingEventBusForTests()
    useProgressStore.getState().resetProgress()
    useEtcdStore.getState().resetCluster()
    ensureDefaultClusterSeed()
  })

  it('DialogueEngine manages Alex & Ken script steps and topic navigation', () => {
    const engine = new DialogueEngine()
    const first = engine.loadScript(SAMPLE_SCRIPT, 0)
    expect(first?.id).toBe('s1')
    expect(engine.getSpeakerProfile(first).name).toBe('Alex')
    expect(engine.getTopics().map((t) => t.topic)).toEqual(['Topic A', 'Topic B'])
    expect(engine.getNextTopicIndex()).toBe(1)
    engine.setStepIndex(1)
    expect(engine.getSpeakerProfile().name).toBe('Ken')
    expect(engine.getPrevTopicIndex()).toBe(0)
  })

  it('HighlightEngine and SceneEngine emit synchronized teaching events', () => {
    const highlight = new HighlightEngine()
    const scene = new SceneEngine()
    const seen: string[] = []
    subscribeTeachingEvents((ev) => seen.push(ev.type))

    highlight.applyStep(SAMPLE_SCRIPT.steps[0])
    scene.applyStep(SAMPLE_SCRIPT.steps[0])

    expect(highlight.getState().components).toEqual(['api-server'])
    expect(highlight.getState().yamlLines).toEqual([1, 4])
    expect(scene.getCameraTarget()?.position).toEqual([0, 10, 15])
    expect(seen).toContain('HIGHLIGHT_CHANGED')
    expect(seen).toContain('CAMERA_TARGET_CHANGED')
    expect(seen).toContain('ANIMATION_TRIGGERED')
  })

  it('SpeechEngine enforces user-gesture unlock and degrades cleanly without SpeechSynthesis', () => {
    const speech = new SpeechEngine()
    const fallbackSpy = vi.fn()

    // Before user gesture unlock
    const blocked = speech.speak({
      stepId: 's1',
      speaker: 'alex',
      zhText: '测试',
      enText: 'test',
      language: 'zh',
      rate: 1,
      onFallback: fallbackSpy,
    })
    expect(blocked).toBe(false)
    expect(fallbackSpy).toHaveBeenCalled()

    // Unlock gesture in jsdom (where SpeechSynthesis is unavailable)
    speech.markUserGestureUnlocked()
    const degraded = speech.speak({
      stepId: 's1',
      speaker: 'alex',
      zhText: '测试',
      enText: 'test',
      language: 'zh',
      rate: 1,
      onFallback: fallbackSpy,
    })
    expect(degraded).toBe(false)
  })

  it('TimelineEngine advances waitForEvent steps when real K8s domain events fire', () => {
    const timeline = new TimelineEngine()
    timeline.loadScript(SAMPLE_SCRIPT, 1)
    expect(timeline.getIsPlaying()).toBe(false)

    // Firing POD_READY from the real K8s simulation event bus should advance step s2 -> s3
    emitDomainEvent({ type: 'POD_READY', payload: { podName: 'demo-pod' } })
    expect(useProgressStore.getState().scriptBookmarks['test-script']).toBe(2)
    timeline.dispose()
  })

  it('PracticeEngine accepts equivalent kubectl commands and verifies actual cluster state', () => {
    expect(
      isEquivalentKubectlCommand('kubectl get po -A', [
        'kubectl get pods --all-namespaces',
      ])
    ).toBe(true)
    expect(
      isEquivalentKubectlCommand('kubectl get deploy', ['kubectl get deployments'])
    ).toBe(true)

    const practice = new PracticeEngine()
    const result = practice.verify(
      {
        id: 'p1',
        promptZh: '检查 node-1 存在',
        promptEn: 'Verify node-1 exists',
        verifyState: ({ resources }) => ({
          passed: resources.some(
            (r) => r.kind === 'Node' && r.metadata.name === 'node-1'
          ),
          messageZh: '通过',
          messageEn: 'Passed',
        }),
      },
      {}
    )
    expect(result.passed).toBe(true)
  })

  it('QuizEngine evaluates all 8 question types and ProgressEngine tracks wrong questions & review plans', () => {
    const quiz = new QuizEngine()
    const questions: RichQuizQuestion[] = [
      {
        id: 'q1',
        type: 'single',
        topic: 'Pod',
        questionZh: '单选',
        questionEn: 'Single',
        options: ['A', 'B'],
        correctIndex: 1,
        explanationZh: '解析',
        explanationEn: 'Exp',
      },
      {
        id: 'q2',
        type: 'multiple',
        topic: 'ControlPlane',
        questionZh: '多选',
        questionEn: 'Multi',
        options: ['A', 'B', 'C'],
        correctIndices: [0, 2],
        explanationZh: '解析',
        explanationEn: 'Exp',
      },
      {
        id: 'q3',
        type: 'boolean',
        topic: 'Secret',
        questionZh: '判断',
        questionEn: 'Bool',
        options: ['正确', '错误'],
        correctIndex: 1,
        explanationZh: '解析',
        explanationEn: 'Exp',
      },
      {
        id: 'q4',
        type: 'command',
        topic: 'kubectl',
        questionZh: '命令',
        questionEn: 'Cmd',
        acceptedCommands: ['kubectl get pods'],
        explanationZh: '解析',
        explanationEn: 'Exp',
      },
      {
        id: 'q5',
        type: 'yaml-fill',
        topic: 'YAML',
        questionZh: '填空',
        questionEn: 'Fill',
        expectedFillValues: ['v1', 'nginx:1.27'],
        explanationZh: '解析',
        explanationEn: 'Exp',
      },
      {
        id: 'q6',
        type: 'fault-analysis',
        topic: 'Fault',
        questionZh: '故障',
        questionEn: 'Fault',
        options: ['Pending', 'CrashLoopBackOff'],
        correctIndex: 1,
        explanationZh: '解析',
        explanationEn: 'Exp',
      },
      {
        id: 'q7',
        type: 'component-relation',
        topic: 'Relation',
        questionZh: '关系',
        questionEn: 'Rel',
        options: ['Service', 'Node'],
        correctIndex: 0,
        explanationZh: '解析',
        explanationEn: 'Exp',
      },
      {
        id: 'q8',
        type: 'state-verify',
        topic: 'Cluster',
        questionZh: '状态验证',
        questionEn: 'State',
        verifyCluster: (res) => res.some((r) => r.kind === 'Node'),
        explanationZh: '解析',
        explanationEn: 'Exp',
      },
    ]

    const evaluation = quiz.evaluateQuiz('mod-test', questions, {
      q1: { type: 'single', selectedIndex: 1 },
      q2: { type: 'multiple', selectedIndices: [0, 2] },
      q3: { type: 'boolean', selectedIndex: 0 }, // intentionally wrong
      q4: { type: 'command', command: 'kubectl get po' }, // equivalent!
      q5: { type: 'yaml-fill', values: ['v1', 'nginx:1.27'] },
      q6: { type: 'fault-analysis', selectedIndex: 1 },
      q7: { type: 'component-relation', selectedIndex: 0 },
      q8: { type: 'state-verify', checked: true },
    })

    expect(evaluation.total).toBe(8)
    expect(evaluation.correct).toBe(7)
    expect(evaluation.wrongRecords).toHaveLength(1)
    expect(evaluation.wrongRecords[0].topic).toBe('Secret')

    progressEngine.recordWrongQuestions(evaluation.wrongRecords)
    expect(progressEngine.getWeakTopics()).toEqual([{ topic: 'Secret', count: 1 }])

    progressEngine.addReviewItem({
      title: '复习 Secret',
      topic: 'Secret',
      targetRoute: '/courses/secret',
      dueDate: '2026-12-13',
    })
    expect(useProgressStore.getState().reviewPlan).toHaveLength(1)
  })

  it('defaults to Chinese-only playback & subtitles and formats strict 4-line Speaker 1-4 podcast scripts', () => {
    const storeState = useTeachingStore.getState()
    expect(storeState.language).toBe('zh')
    expect(storeState.subtitleMode).toBe('zh')

    const podcastScript: TeachingScript = {
      id: 'podcast-sample',
      refId: 'lb',
      category: 'cluster',
      title: '负载均衡器',
      titleEn: 'Load Balancer',
      summary: '摘要',
      summaryEn: 'Summary',
      steps: [
        {
          id: 'p1',
          speaker: 'ken',
          phase: 'question',
          topic: 'LB',
          zh: '等一下，负载均衡器到底在忙什么？',
          en: 'Wait a second, what exactly does a load balancer do?',
          highlightComponents: ['service'],
        },
        {
          id: 'p2',
          speaker: 'alex',
          phase: 'principle',
          topic: 'LB',
          zh: '想象一下食堂的分餐员，把顾客引导到不同窗口。但真正的负载均衡器是根据配置的算法与健康状态分发请求，而不一定选择队伍最短的窗口。',
          en: 'Think of a cafeteria attendant who directs customers to different counters. A real load balancer, though, distributes requests based on its configured algorithm and health information, rather than always choosing the shortest queue.',
          highlightComponents: ['service'],
        },
      ],
    }

    const formatted = formatFourLinePodcastScript(podcastScript)
    const lines = formatted.split('\n')
    expect(lines).toHaveLength(4)
    expect(lines[0]).toBe('Speaker 1: 等一下，负载均衡器到底在忙什么？')
    expect(lines[1]).toMatch(/^Speaker 2: /)
    expect(lines[2]).toBe(
      'Speaker 3: Wait a second, what exactly does a load balancer do?'
    )
    expect(lines[3]).toMatch(/^Speaker 4: /)
  })
})
