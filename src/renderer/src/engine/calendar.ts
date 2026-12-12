import { Lunar, LunarMonth, LunarYear, Solar } from 'lunar-typescript'

export interface Birth {
  name: string
  gender: '男' | '女'
  lunar: boolean
  year: number
  month: number
  day: number
  hour: number
  minute: number
}
export const phases = ['木','火','土','金','水'] as const
type Phase = typeof phases[number]
export const branches = [...'子丑寅卯辰巳午未申酉戌亥']
export const lunarMonths = [...'正二三四五六七八九十冬腊']
export const pad = (n: number) => String(n).padStart(2,'0')
export function months(year: number, lunar: boolean) {
  return lunar ? LunarYear.fromYear(year).getMonthsInYear().map(m => m.getMonth()) :
    Array.from({length:12},(_,i) => i+1)
}
export function monthDays({year, month, lunar}: Birth) {
  return lunar ? LunarMonth.fromYm(year,month)?.getDayCount() ?? 0 :
    month >= 1 && month <= 12 ? new Date(year,month,0).getDate() : 0
}

const traits = {
  木:['重视成长，善于把零散的想法连成方向。计划受阻时容易紧绷，给变化留出分枝的空间。','把长期目标拆成学习与实践的两条线，定期看投入是否带来成长。','习惯推动彼此进步，记得先问对方是否需要建议。','学习与拓展'],
  火:['表达直接，愿意分享热情。兴奋时容易承诺过多，适合在回应前停一拍。','发挥表达和组织优势，为高峰后的收尾预留精力，分清曝光和实收。','热情容易带动气氛，也给慢热的一方保留回应时间。','展示与交流'],
  土:['擅长承接复杂事务，重视稳定和守信。积压太多责任时要学会分工。','适合长期积累与流程管理，定期盘点固定成本和闲置资源。','常以照料表达在意，试着把自己的需求也说出来。','巩固与整理'],
  金:['看重标准与边界，判断利落。遇到含糊处时，先听完不同意见再下结论。','适合分析、筛选与质量把关，比较投入产出时也考虑长期合作。','坦诚有助信任，表达判断前先回应对方的心情。','取舍与精进'],
  水:['善于观察和转变视角，容易捕捉细微变化。信息太多时要为决定设期限。','适合研究与信息整合，及时把观察转成可交付成果，梳理收支节奏。','理解力强，重要的期待仍需当面确认，减少反复揣测。','观察与应变']
}

export function chart(birth: Birth, today = new Date()) {
  const {year,month,day,hour,minute,lunar,gender} = birth
  if (![year,month,day,hour,minute].every(Number.isInteger) || day < 1 || day > monthDays(birth) ||
      hour < 0 || hour > 23 || minute < 0 || minute > 59) throw new Error('请检查出生日期和时间')
  const date = lunar ? Lunar.fromYmdHms(year,month,day,hour,minute,0) :
    Solar.fromYmdHms(year,month,day,hour,minute,0).getLunar()
  const solar = date.getSolar()
  const ec = date.getEightChar()
  ec.setSect(2)
  const pillars = (['Year','Month','Day','Time'] as const).map((p,i) => ({
    label: ['年柱','月柱','日柱','时柱'][i],
    text: ec[`get${p}`]() as string,
    wx: ec[`get${p}WuXing`](),
    hidden: ec[`get${p}HideGan`](),
    god: ec[`get${p}ShiShenGan`](),
    minor: ec[`get${p}ShiShenZhi`](),
    sound: ec[`get${p}NaYin`]()
  }))
  const visible = pillars.map(p => p.wx).join('')
  const distribution = phases.map(element => {
    const count = [...visible].filter(c => c === element).length
    return {element, count, percent: count * 12.5}
  })
  const master = pillars[2].wx[0] as Phase
  const at = (offset: number) => phases[(phases.indexOf(master) + offset) % 5]
  // 仅作扶抑参考：去日干，月令算三份，其余干支各一份。
  const support = [...visible].reduce((n,x,i) => n + (i === 4 || (x !== master && x !== at(4)) ? 0 : i === 3 ? 3 : 1), 0)
  const strength = support >= 6 ? '偏强' : support <= 3 ? '偏弱' : '中和'
  const useful = support >= 6 ? [at(1),at(2)] : support <= 3 ? [at(4),master] :
    distribution.slice().sort((a,b) => a.count-b.count).slice(0,2).map(e => e.element)
  const yun = ec.getYun(gender === '男' ? 1 : 0)
  const luck = yun.getDaYun(9).slice(1).map(d => ({
    age: d.getStartAge(), text: d.getGanZhi(), from: d.getStartYear(), to: d.getEndYear()
  }))
  const current = Solar.fromDate(today).getLunar().getEightChar()
  const annual = current.getYearWuXing()[0] as Phase
  const [character,career,love] = traits[master]
  return {
    pillars, distribution, master, strength, useful, support, luck,
    solar: solar.toYmdHms().slice(0,16), lunar: date.toString(),
    animal: date.getYearShengXiaoExact(), sign: solar.getXingZuo() + '座',
    start: `${yun.getStartYear()}岁${yun.getStartMonth()}个月${yun.getStartDay()}天起运 · ${yun.getStartSolar().toYmd()} · ${yun.isForward() ? '顺' : '逆'}行`,
    notes: [
      ['性格特质', pillars[2].text[0] + master + '日主，' + character],
      ['事业财运', career + '可借' + useful[0] + '的意象，侧重' + traits[useful[0]][3] + '。'],
      ['感情婚姻', love],
      ['流年提示', current.getYear() + '年天干属' + annual + '，主题为' + traits[annual][3] + '。' +
        (useful.includes(annual) ? '与喜用参考相合，可从小规模尝试中观察反馈。' : '兼顾' + traits[useful[0]][3] + '，避免节奏过于单一。')]
    ]
  }
}

export function almanac(now: Date) {
  const solar = Solar.fromDate(now)
  const l = solar.getLunar()
  const next = l.getNextJieQi(true)
  return {
    solar: solar.toYmd(), week: '星期' + solar.getWeekInChinese(), lunar: l.toString(),
    ganzhi: l.getYearInGanZhiByLiChun() + '年 ' + l.getMonthInGanZhi() + '月 ' + l.getDayInGanZhi() + '日',
    term: l.getJieQi() || l.getPrevJieQi(true).getName() + '时节', next: next.getName() + ' ' + next.getSolar().toYmd().slice(5),
    star: l.getDayTianShen() + ' · ' + l.getDayTianShenType() + ' · ' + l.getDayTianShenLuck(),
    yi: l.getDayYi(), ji: l.getDayJi(),
    directions: [['财神',l.getDayPositionCaiDesc()],['喜神',l.getDayPositionXiDesc()],['福神',l.getDayPositionFuDesc()]],
    advice: '今日宜关注' + traits[l.getEightChar().getDayWuXing()[0] as Phase][3] + '。' +
      (l.getDayTianShenLuck() === '吉' ? '选一件需要主动沟通的事，在精力充足时完成。' : '留一点空白，先检查手上事务的细节，再决定下一步。')
  }
}
