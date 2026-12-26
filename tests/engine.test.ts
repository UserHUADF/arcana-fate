import { expect, it, describe } from 'vitest'
import { deck, suits } from '../src/domain/data/tarot-deck'
import { hexagrams } from '../src/domain/data/iching-hexagrams'
import { cast, cut, draw, line, shuffle, spreads, type Toss } from '../src/domain/oracle'
import { chart, almanac, months, type Birth } from '../src/domain/calendar'
import { fitWindow, minimumSize } from '../src/shared/layout'
import { coinRecord, tarotRecord, birthRecord, parseAnswer } from '../src/domain/record'
import { promptFor } from '../src/domain/reading'

describe('离线数据', () => {
  it('78 张牌身份与释义完整', () => {
    expect(deck).toHaveLength(78)
    expect(suits.map(s => deck.filter(c => c.suit === s).length)).toEqual([22,14,14,14,14])
    for (const key of ['id','code','nameEn','nameZh','meaningUpright','meaningReversed'] as const)
      expect(new Set(deck.map(c => c[key])).size).toBe(78)
    for (const c of deck) {
      expect(Object.keys(c).sort()).toEqual('id code nameZh nameEn arcana suit number element keywordsUpright keywordsReversed meaningUpright meaningReversed love career wealth advice'.split(' ').sort())
      expect(c.arcana).toBe(c.suit === suits[0] ? 'major' : 'minor')
      expect(Number.isInteger(c.number)).toBe(true)
      expect(c.keywordsUpright.length).toBeGreaterThan(1)
      expect(c.keywordsReversed.length).toBeGreaterThan(1)
      expect(Object.values(c).every(v => typeof v === 'number' || Boolean(v?.length))).toBe(true)
    }
  })
  it('64 卦穷尽全部六位编码', () => {
    expect(hexagrams).toHaveLength(64)
    expect(hexagrams.map(h => h.code).sort()).toEqual(Array.from({length:64},(_,i) => i.toString(2).padStart(6,'0')))
    expect(new Set(hexagrams.map(h => h.name)).size).toBe(64)
    expect(hexagrams.every(h => Object.values(h).every(Boolean))).toBe(true)
  })
})
it('三钱四象，初爻在下，老阴老阳才变', () => {
  const samples: Toss[] = [[2,2,2],[2,2,3],[2,3,3],[3,3,3]]
  expect(samples.map(s => line(s).label)).toEqual(['老阴','少阳','少阴','老阳'])
  const reading = cast([1,2,0,3,1,2].map(i => samples[i]))
  expect(reading.original.name).toBe('泽雷随')
  expect(reading.changed.name).toBe('水火既济')
  expect(cast(Array(6).fill(samples[3])).changed.name).toBe('坤为地')
  expect(() => cast([])).toThrow()
})
for (const spread of spreads) it(spread.name + '洗切与不放回抽牌', () => {
  for (const percent of [0,30,100]) {
    let pile = cut(shuffle())
    expect(new Set(pile).size).toBe(78)
    const cards = spread.slots.map(slot => {
      const {remaining,pick} = draw(pile, 4, slot, percent)
      pile = remaining
      if (percent !== 30) expect(pick.reversed).toBe(percent === 100)
      return pick.card.id
    })
    expect(new Set(cards).size).toBe(spread.slots.length)
    expect(pile.length).toBe(78 - cards.length)
    expect(pile.every(c => !cards.includes(c.id))).toBe(true)
  }
})
const birth: Birth = {name:'',gender:'男',lunar:false,year:2000,month:1,day:1,hour:12,minute:0}
it('区分明确结论、判断依据不足与旧版解读',()=>{
  expect(parseAnswer('【结论】他本周不会主动联系你。\n未来牌显示停滞。')).toEqual({
    conclusion:'他本周不会主动联系你。',body:'未来牌显示停滞。',retry:false
  })
  expect(parseAnswer('【无法判断】请说明 A 和 B 分别是什么。')).toMatchObject({retry:true,body:'请说明 A 和 B 分别是什么。'})
  for(const vague of ['【结论】两种情况都有可能。','可能会，也可能不会。','无法判断。请明确所问的时间。','【结论】无法判断，信息不足','**【无法判断】**无法区分两个选项'])
    expect(parseAnswer(vague).retry).toBe(true)
  expect(parseAnswer('能。\n不能只看逆位数量。').retry).toBe(false)
  expect(parseAnswer('先和对方确认时间。').body).toBe('先和对方确认时间。')
})
it('AI 只把实际输入的问题标为提问，保留盘面和原问题的语气',()=>{
  const cards=[{card:deck[0],slot:'核心启示',reversed:false}]
  for(const q of ['他这周会不会联系我？','我这样做对不对？','这次能通过吗？','如何改善这段关系？']) {
    const coin=promptFor(coinRecord(q,Array(6).fill([2,2,3])))
    const tarot=promptFor(tarotRecord(q,'每日指引',cards))
    expect(coin).toContain('【提问】'+q+'\n【盘面】\n六爻起卦')
    expect(tarot).toContain('【提问】'+q+'\n【盘面】\n塔罗占卜')
    expect(coin).toContain('本卦')
    expect(tarot).toContain(cards[0].card.nameZh)
  }
  expect(promptFor(tarotRecord('每日指引','每日指引',cards))).not.toContain('【提问】')
  const chartPrompt=promptFor(birthRecord({...birth,name:'测试称呼'}))
  expect(chartPrompt).not.toMatch(/【提问】|测试称呼/)
})
it.each([
  [birth,'己卯 丙子 戊午 戊午'],
  [{...birth,lunar:true,year:2024},'甲辰 丙寅 甲辰 庚午'],
  [{...birth,year:2024,month:2,day:10},'甲辰 丙寅 甲辰 庚午'],
  [{...birth,year:2023,lunar:true,month:-2,hour:8,minute:30},'癸卯 乙卯 己卯 戊辰']
] as const)('公农历及闰月四柱 %s', (b,expected) => {
  const result = chart(b)
  expect(result.pillars.map(p => p.text).join(' ')).toBe(expected)
  expect(result.distribution.reduce((n,e) => n + e.percent,0)).toBe(100)
  expect(result.luck).toHaveLength(8)
  expect(result.luck[0].to - result.luck[0].from).toBe(9)
})
it('校验月份与节日', () => {
  expect(() => chart({...birth,month:2,day:30})).toThrow()
  expect(months(2023,true)).toContain(-2)
  expect(almanac(new Date(2024,1,10)).lunar).toContain('正月初一')
})
it('窗口宽高分别适配工作区，最小尺寸不会超过小屏幕', () => {
  expect(fitWindow({width:1280,height:672})).toEqual({width:1280,height:672})
  expect(fitWindow({width:1000,height:550})).toEqual({width:1000,height:550})
  expect(fitWindow({width:2560,height:1440})).toEqual({width:1280,height:820})
  expect(minimumSize({width:640,height:480})).toEqual({minWidth:640,minHeight:480})
})
