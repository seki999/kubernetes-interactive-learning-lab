import { describe, expect, it } from 'vitest'
import { formatCoverageReportMarkdown, runContentCoverageAudit } from './contentAudit'

describe('内容完整性自动化检查（2.0 全量教学覆盖率）', () => {
  it('全部课程、命令、YAML模板、Trace场景、3D组件、实验与故障场景覆盖率均为 100%', () => {
    const report = runContentCoverageAudit()

    for (const cat of report.categories) {
      expect(
        cat.missingIds,
        `${cat.category} 存在缺失教学内容：${cat.missingIds.join(', ')}`
      ).toEqual([])
      expect(cat.coveragePercent).toBe(100)
    }

    expect(report.overallCoveragePercent).toBe(100)
    expect(report.overallTotal).toBeGreaterThanOrEqual(150)

    // Verify all 8 required quiz question types exist across the curriculum
    expect(report.allQuizTypesCovered).toEqual(
      expect.arrayContaining([
        'single',
        'multiple',
        'boolean',
        'command',
        'yaml-fill',
        'fault-analysis',
        'component-relation',
        'state-verify',
      ])
    )

    const markdown = formatCoverageReportMarkdown(report)
    expect(markdown).toContain('100%')
  })
})
