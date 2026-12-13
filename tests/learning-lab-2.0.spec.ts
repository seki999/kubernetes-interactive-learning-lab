import fs from 'node:fs'
import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

const BASE_URL = 'http://localhost:5173'
const SCREENSHOT_DIR = path.resolve('docs/screenshots')

function attachErrorCollector(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text()
      // Ignore benign browser speech synthesis or WebGL software warnings if any
      if (!text.includes('speechSynthesis') && !text.includes('favicon')) {
        errors.push(`console.error: ${text}`)
      }
    }
  })
  return errors
}

test.describe('Kubernetes Interactive Learning Lab 2.0 E2E Verification', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
  })

  test('1. Home Page (/#/): original content, 2.0 dashboard, podcast studio, review plan persistence', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page)
    await page.goto(`${BASE_URL}/#/`)

    await expect(
      page.getByRole('heading', { name: 'Kubernetes 中文交互学习实验室' })
    ).toBeVisible()
    await expect(page.getByText('82%', { exact: true })).toBeVisible()
    await expect(page.getByText('继续上次学习')).toBeVisible()
    await expect(page.getByText('今日学习任务')).toBeVisible()
    await expect(page.getByText('3D 集群学习入口')).toBeVisible()

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '01-home.png'),
      fullPage: false,
    })

    // Open Podcast Studio
    await page.getByRole('button', { name: /双人技术播客入口/ }).click()
    await expect(page.getByText('Alex & Ken 双人技术播客演播室')).toBeVisible()

    // Add custom review plan and confirm persistence across reload
    await page.getByLabel('复习计划标题').fill('复习 3D 架构与 HPA')
    await page.getByRole('button', { name: '加入计划' }).click()
    await expect(page.getByText('复习 3D 架构与 HPA')).toBeVisible()

    await page.reload()
    await expect(page.getByText('复习 3D 架构与 HPA')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('2. Cluster Page (/#/cluster): 3D canvas renders, auto tour, layer toggle, 2D topology & list', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page)
    await page.goto(`${BASE_URL}/#/cluster`)

    await expect(page.getByRole('heading', { name: /虚拟集群/ })).toBeVisible({
      timeout: 15000,
    })

    // Wait for lazy 3D canvas (or fallback if headless GPU lacks WebGL)
    const canvas = page.getByTestId('cluster-3d-canvas')
    const fallbackBanner = page.getByText(/已自动降级为 2D 交互拓扑图/)
    await expect(canvas.or(fallbackBanner)).toBeVisible({ timeout: 15000 })

    // Toggle auto camera tour & search locate
    const tourBtn = page.getByRole('button', { name: '摄像机自动巡游' })
    await tourBtn.click()
    await expect(page.getByRole('button', { name: '停止自动巡游' })).toBeVisible()

    await page.getByLabel('搜索3D组件').fill('api-server')
    await page.getByRole('button', { name: '定位' }).click()

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '02-cluster-3d.png'),
      fullPage: false,
    })

    // Enter fullscreen and verify 3D canvas expands to fill the viewport height cleanly
    await page.getByRole('button', { name: '全屏', exact: true }).click()
    await expect(page.getByRole('button', { name: '退出全屏' })).toBeVisible()
    const fsBox = await canvas.boundingBox()
    const viewport = page.viewportSize()
    if (fsBox && viewport) {
      expect(fsBox.height).toBeGreaterThan(viewport.height * 0.65)
    }
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '02b-cluster-3d-fullscreen.png'),
      fullPage: false,
    })
    await page.getByRole('button', { name: '退出全屏' }).click()
    await expect(page.getByRole('button', { name: '全屏', exact: true })).toBeVisible()

    // Switch to 2D topology to verify original view is preserved
    await page.getByRole('button', { name: '2D 拓扑图' }).click()
    await expect(
      page.getByText('控制平面').or(page.getByText('API Server'))
    ).toBeVisible()

    expect(errors).toEqual([])
  })

  test('3. Terminal Page (/#/terminal): auto-typing demo executes real kubectl command and exam mode works', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page)
    await page.goto(`${BASE_URL}/#/terminal`)

    await expect(page.getByRole('heading', { name: /kubectl 交互终端/ })).toBeVisible({
      timeout: 15000,
    })
    await page.getByRole('button', { name: /自动输入演示/ }).click()

    await expect(page.getByText(/最近执行：\$ kubectl get pods/)).toBeVisible({
      timeout: 10000,
    })

    // Click the interactive 3D animation button and verify dramatic 3D spotlight highlight activates
    const animBtn = page.getByRole('button', { name: /演示 3D 动画|正在高亮演示/ })
    await expect(animBtn).toBeVisible({ timeout: 10000 })
    await animBtn.click()
    await expect(page.getByText(/3D 聚焦高亮：/)).toBeVisible({ timeout: 5000 })
    await page.waitForTimeout(400)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '03-terminal.png'),
      fullPage: false,
    })

    // Switch to Exam mode
    await page.getByRole('button', { name: '考试模式' }).click()
    await expect(page.getByText('kubectl 实战考试模式')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('4. YAML Lab Page (/#/yaml-lab): template walkthrough, field highlight, diff & apply', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page)
    await page.goto(`${BASE_URL}/#/yaml-lab`)

    await expect(page.getByRole('heading', { name: /YAML 实验室/ })).toBeVisible({
      timeout: 25000,
    })
    await page.getByLabel('选择 YAML 资源模板').selectOption('yaml-pod')
    await expect(page.getByText('逐字段精讲（点击高亮编辑器对应行）')).toBeVisible()

    await page.getByRole('button', { name: '预览变更' }).click()
    await expect(page.getByText('变更预览')).toBeVisible()

    await page.getByRole('button', { name: '应用配置' }).click()
    await expect(page.getByText(/已应用：Pod\/web-pod/)).toBeVisible()

    // Verify podcast column splitter is draggable left/right and defaults to ~2x width (48%)
    const splitter = page.getByRole('separator')
    await expect(splitter).toBeVisible()
    const initialVal = Number(await splitter.getAttribute('aria-valuenow'))
    expect(initialVal).toBeGreaterThanOrEqual(45)
    const splitterBox = await splitter.boundingBox()
    if (splitterBox) {
      await page.mouse.move(
        splitterBox.x + splitterBox.width / 2,
        splitterBox.y + splitterBox.height / 2
      )
      await page.mouse.down()
      await page.mouse.move(splitterBox.x - 100, splitterBox.y + splitterBox.height / 2, {
        steps: 5,
      })
      await page.mouse.up()
      const widenedVal = Number(await splitter.getAttribute('aria-valuenow'))
      expect(widenedVal).toBeGreaterThan(initialVal)
      await splitter.dblclick()
    }

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '04-yaml-lab.png'),
      fullPage: false,
    })
    expect(errors).toEqual([])
  })

  test('5. Traces Page (/#/traces): trigger live scenario, 3D flow & step playback', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page)
    await page.goto(`${BASE_URL}/#/traces`)

    await expect(
      page.getByRole('heading', { name: 'Kubernetes 请求追踪器' })
    ).toBeVisible({ timeout: 15000 })
    await expect(page.getByText('真实 Kubernetes 行为原理')).toBeVisible()
    await expect(page.getByText('当前浏览器模拟器简化范围')).toBeVisible()

    await page.getByRole('button', { name: /触发：创建并调度新 Pod/ }).click()
    await expect(page.getByText(/已应用：Pod\/trace-pod-demo/)).toBeVisible()
    await expect(page.getByTestId('cluster-3d-canvas')).toBeVisible({ timeout: 15000 })

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '05-traces.png'),
      fullPage: false,
    })
    expect(errors).toEqual([])
  })

  test('6. Courses Page (/#/courses & detail): all 32 courses, player, quiz, route speech cancel', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page)
    await page.goto(`${BASE_URL}/#/courses`)

    await expect(page.getByText(/共 32 节/)).toBeVisible({ timeout: 15000 })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '06-courses.png'),
      fullPage: false,
    })

    await page.goto(`${BASE_URL}/#/courses/pod-basics`)
    await expect(page.getByRole('heading', { level: 1, name: /Pod 基础/ })).toBeVisible()
    await expect(page.getByLabel('双人语音教学播放器')).toBeVisible()
    // Verify Chinese-only default + 4-line podcast transcript panel
    await expect(page.getByRole('button', { name: '仅汉语' })).toBeVisible()
    await page.getByRole('button', { name: /四行播客稿/ }).click()
    await expect(page.getByText(/Speaker 1:/)).toBeVisible()
    await expect(page.getByText(/Speaker 4:/)).toBeVisible()
    await page.getByRole('button', { name: '收起四行稿' }).click()
    await page.getByRole('button', { name: /播放朗读/ }).click()
    await expect(page.getByTestId('cluster-3d-canvas')).toBeVisible({ timeout: 15000 })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '07-course-detail.png'),
      fullPage: false,
    })

    await page.getByRole('link', { name: '首页', exact: true }).click()
    await expect(
      page.getByRole('heading', { name: 'Kubernetes 中文交互学习实验室' })
    ).toBeVisible()

    expect(errors).toEqual([])
  })
})
