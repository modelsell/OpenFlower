import { describe, expect, it, vi } from 'vitest'
import { clearUpAllModeData, clearUpAllModeDataCate } from '@/utils/wishCommon'

vi.mock('@/components/common', () => ({ SvgIcon: {} }))
vi.mock('@/store', () => ({ useAuthStore: vi.fn() }))

describe('chat model category headings', () => {
  const modelType = { label: '用户自定义 API', val: '1' }
  const emptyCategory = { id: 2, name: '暂无模型', icon: 'Baidu' }
  const activeCategory = { id: 3, name: '可用分类', icon: 'OpenAI' }
  const categorizedModel = { model: 'categorized-model', category_id: '3' }
  const uncategorizedModel = { model: 'uncategorized-model', category_id: 4 }
  const catalog = {
    modelTypeList: [modelType],
    modelMaps: { '1': [uncategorizedModel, categorizedModel] },
    modelCategory: [emptyCategory, activeCategory],
  }

  it('skips empty headings and keeps grouped and uncategorized models selectable', () => {
    expect(clearUpAllModeData(catalog)).toEqual([
      { name: activeCategory.name, icon: activeCategory.icon, disabled: true },
      expect.objectContaining({ value: categorizedModel.model }),
      expect.objectContaining({ value: uncategorizedModel.model }),
    ])
  })

  it('retains category metadata for callers that render their own category controls', () => {
    const { allCate, allModel } = clearUpAllModeDataCate(catalog, true)

    expect(allCate).toEqual([emptyCategory, activeCategory])
    expect(allModel.map(model => model.value)).toEqual([categorizedModel.model, uncategorizedModel.model])
    expect(allModel[0].cateInfo?.name).toBe(activeCategory.name)
  })
})
