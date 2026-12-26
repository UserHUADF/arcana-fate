import { describe, expect, it, vi } from 'vitest'
import { almanac, chart, monthDays, months, type Birth } from '../src/domain/calendar'
import { deck } from '../src/domain/data/tarot-deck'
import { cast, cut, draw, line, randomBelow, readingSummary, type Toss } from '../src/domain/oracle'
import { promptFor, questionFor, searchable, sections } from '../src/domain/reading'
import { birthRecord, coinRecord, parseAnswer, tarotRecord } from '../src/domain/record'

const birth: Birth = {
  name: '示例访客', gender: '女', year: 2000, month: 2, day: 29, hour: 23, minute: 59, lunar: false
}
const daily = [{ card: deck[0], slot: '核心启示', reversed: false }]

describe('日期与时间边界', () => {
  it('公历世纪闰年与农历闰月分别检查', () => {
    expect(monthDays({ ...birth, year: 1900 })).toBe(28)
    expect(monthDays(birth)).toBe(29)
    expect(chart(birth).solar).toBe('2000-02-29 23:59')
    const leap = { ...birth, lunar: true, year: 2023, month: -2 }
    expect(monthDays(leap)).toBe(29)
    expect(monthDays({ ...leap, year: 2024 })).toBe(0)
    expect(() => chart({ ...leap, day: 30 })).toThrow('出生日期')
    expect(() => chart({ ...leap, year: 2024 })).toThrow('出生日期')
  })

  it('非法输入在调用历法库前拒绝', () => {
    const cases = [
      { year: 1899 }, { year: 1900 }, { year: NaN }, { month: 13 }, { month: -2 },
      { lunar: true, month: 0 }, { day: 0 }, { hour: 24 }, { minute: 60 }, { minute: 2.5 }
    ]
    for (const patch of cases) expect(() => chart({ ...birth, ...patch })).toThrow('出生日期')
    expect(() => months(Infinity, true)).toThrow('年份')
    expect(() => chart(birth, new Date(NaN))).toThrow('排盘日期')
    expect(() => almanac(new Date(NaN))).toThrow('黄历日期')
  })
})

describe('随机操作', () => {
  it('拒绝越界的随机数范围，处理不能等分的尾段', () => {
    for (const n of [-1, 0, 0.5, NaN, Infinity, 2 ** 32 + 1]) {
      expect(() => randomBelow(n)).toThrow(RangeError)
    }
    const random = vi.spyOn(crypto, 'getRandomValues')
    try {
      random.mockImplementationOnce(array => {
        ;(array as Uint32Array)[0] = 0xffffffff
        return array
      }).mockImplementationOnce(array => {
        ;(array as Uint32Array)[0] = 11
        return array
      })
      expect(randomBelow(10)).toBe(1)
      expect(random).toHaveBeenCalledTimes(2)
    } finally {
      random.mockRestore()
    }
  })

  it('抽牌不改变牌堆，拒绝空堆、越界索引、无效逆位概率与空牌位', () => {
    const cards = deck.slice(0, 3)
    const { remaining, pick } = draw(cards, 1, '现在', 100)
    expect(cards).toEqual(deck.slice(0, 3))
    expect(pick).toEqual({ card: deck[1], slot: '现在', reversed: true })
    expect(remaining).toEqual([deck[0], deck[2]])
    expect(() => cut([])).toThrow(RangeError)
    expect(() => cut([cards[0]])).toThrow(RangeError)
    for (const i of [-1, 3, 1.5, NaN]) expect(() => draw(cards, i, '现在', 0)).toThrow(RangeError)
    for (const p of [-1, 101, 1.5, NaN]) expect(() => draw(cards, 1, '现在', p)).toThrow(RangeError)
    expect(() => draw(cards, 1, ' ', 0)).toThrow('牌位')
    expect(() => readingSummary([])).toThrow('抽牌')
  })

  it('铜钱仅可取 2 或 3，稀疏数组不可跳过检查', () => {
    expect(() => line([2, 2, 4])).toThrow('铜钱')
    expect(() => line([1, 3, 3])).toThrow('铜钱')
    expect(() => cast(new Array<Toss>(6))).toThrow('铜钱')
  })
})

describe('记录与联网摘要', () => {
  it('按行提取结论，兼容 Windows 换行与粗体标签', () => {
    expect(parseAnswer('**【结论】** 可以。  \r\n请继续。')).toEqual({
      retry: false, conclusion: '可以。', body: '请继续。'
    })
  })

  it('显式问题优先，只有旧档才从标题恢复提问', () => {
    const name = '每日指引'
    const old = tarotRecord(name, name, daily)
    const asked = tarotRecord(name, name, daily, '  每日指引  ')
    expect(questionFor(old)).toBe('')
    expect(questionFor({ ...old, title: '今天关注什么？' })).toBe('今天关注什么？')
    expect(questionFor(asked)).toBe(name)
    expect(promptFor(asked)).toMatch(/^【提问】每日指引\n【盘面】/)
    expect(promptFor(tarotRecord('今天的记录', name, daily, ''))).not.toContain('【提问】')
  })

  it('称呼和旧 AI 回复仅用于本地搜索，导出段落与提示词均省略', () => {
    const entry = { ...birthRecord(birth), ai: '此前生成的解读' }
    expect(searchable(entry)).toContain(birth.name)
    expect(searchable(entry)).toContain(entry.ai)
    expect(promptFor(entry)).not.toMatch(/示例访客|此前生成的解读/)
    expect(sections(entry).flat().join('')).not.toMatch(/示例访客|此前生成的解读/)
    expect(searchable(tarotRecord('每日指引', '每日指引', daily))).toContain('the fool')
  })

  it('存档快照与可变的表单、铜钱和抽牌输入相互独立', () => {
    const form = { ...birth }
    const tosses: Toss[] = Array.from({ length: 6 }, () => [2, 2, 3])
    const cards = structuredClone(daily)
    const a = birthRecord(form)
    const b = coinRecord('今天关注什么？', tosses)
    const c = tarotRecord('每日指引', '每日指引', cards)
    form.hour = 5
    tosses[0][0] = 3
    cards[0].card.nameZh = '修改内容'
    expect(a.birth.hour).toBe(birth.hour)
    expect(b.tosses[0][0]).toBe(2)
    expect(c.cards[0].card.nameZh).toBe(deck[0].nameZh)
  })

  it('不完整、重复牌、错误牌位不能保存成一轮已完成的占卜', () => {
    const three = ['过去', '现在', '未来'].map(slot => ({ ...daily[0], slot }))
    expect(() => tarotRecord('提问', '圣三角牌阵', three)).toThrow('重复')
    expect(() => tarotRecord('提问', '每日指引', [three[0]])).toThrow('牌位')
    expect(() => tarotRecord('提问', '每日指引', [])).toThrow('牌位')
  })
})
