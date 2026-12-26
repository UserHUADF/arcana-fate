import { useMemo, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, Clock3, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react'
import { lunarMonths, monthDays, months, pad, type Birth } from '../../../../domain/calendar'
import { birthRecord } from '../../../../domain/record'
import { createDraft } from '../../app/draft'
import { message, notify, showResult, useApp } from '../../state'
import { PageTitle } from '../../ui/Controls'
import { alternateDate, branchTitle, changeBirth, hourBranch, initialBirth, range } from './model'
import { HourDial } from './HourDial'
import './birth.css'

const useBirth = createDraft({ birth: initialBirth, precise: true })
const hours = range(24)
const minutes = range(60)

export function BirthForm() {
  const retry = useApp.getState().retry
  const [draft, setDraft] = useBirth(retry?.kind === '八字排盘' ? { birth: retry.birth, precise: true } : undefined)
  const { birth, precise } = draft
  const branch = hourBranch(birth.hour)
  const effective = precise ? birth : { ...birth, hour: branch * 2, minute: 0 }
  const edited = !precise || (Object.keys(initialBirth) as (keyof Birth)[]).some(key => birth[key] !== initialBirth[key])
  const years = range(Math.max(new Date().getFullYear(), birth.year) - 1899, 1900).reverse()
  const alternate = useMemo(() => alternateDate(birth), [birth.year, birth.month, birth.day, birth.lunar])

  function change(patch: Partial<Birth>) {
    setDraft(current => ({ ...current, birth: changeBirth(current.birth, patch) }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    try {
      showResult(birthRecord(effective))
    } catch (error) {
      notify(message(error))
    }
  }

  function select(key: 'year' | 'month' | 'day' | 'hour' | 'minute', label: string, values: number[], text: (n: number) => string) {
    return <select aria-label={label} value={effective[key]} onChange={event => change({ [key]: Number(event.target.value) })}>
      {values.map(value => <option key={value} value={value}>{text(value)}</option>)}
    </select>
  }

  return <div className="page birth-page">
    <form className="birth-form" onSubmit={submit}>
      <PageTitle title="八字排盘" english="Four Pillars">
        {edited && <button className="link" type="button" onClick={() => setDraft({ birth: initialBirth, precise: true })}>
          <RotateCcw />重置
        </button>}
      </PageTitle>
      <div className="birth-person">
        <label>
          <span className="birth-label">姓名或称呼 <small>选填</small></span>
          <input value={birth.name} maxLength={20} placeholder="请输入称呼" autoComplete="off"
            onChange={event => change({ name: event.target.value })} />
        </label>
        <div role="group" aria-label="性别">
          <div className="birth-label">性别</div>
          <div className="seg">{(['男', '女'] as const).map(gender =>
            <button key={gender} type="button" aria-pressed={birth.gender === gender}
              onClick={() => change({ gender })}>{gender}</button>)}</div>
        </div>
      </div>
      <div>
        <div className="birth-label">
          <CalendarDays />出生日期
          <div className="calendar-switch" role="group" aria-label="历法">
            <button type="button" aria-pressed={!birth.lunar} onClick={() => change({ lunar: false })}>公历</button>
            <button type="button" aria-pressed={birth.lunar} onClick={() => change({ lunar: true })}>农历</button>
          </div>
        </div>
        <div className="birth-date">
          {select('year', '出生年份', years, year => year + ' 年')}
          {select('month', '出生月份', months(birth.year, birth.lunar), month => {
            const name = birth.lunar ? (month < 0 ? '闰' : '') + lunarMonths[Math.abs(month) - 1] : pad(month)
            return name + ' 月'
          })}
          {select('day', '出生日期', range(monthDays(birth), 1), day => pad(day) + ' 日')}
        </div>
        <small className="birth-hint" aria-live="polite">{alternate}</small>
      </div>
      <div>
        <div className="birth-label">
          <Clock3 />出生时间
          <button type="button" className="link" onClick={() => setDraft({ birth, precise: !precise })}>
            <RefreshCw />{precise ? '切换十二时辰' : '切换精确时间'}
          </button>
        </div>
        {precise ? <div className="birth-time">
          {select('hour', '出生小时', hours, hour => pad(hour) + ' 时')}
          {select('minute', '出生分钟', minutes, minute => pad(minute) + ' 分')}
        </div> : select('hour', '出生时辰', range(12).map(i => i * 2), hour => branchTitle(hour / 2) + '　·　取 ' + pad(hour) + ':00')}
        <small className="birth-hint">{precise ? '请填出生地钟表时间，也可在时辰盘点选。' : '取对应时辰的整点，子时按当日 00:00 计算。'}</small>
      </div>
      <div className="birth-submit">
        <button className="primary wide" type="submit">开始排盘<ArrowRight /></button>
        <p className="quiet"><ShieldCheck />本机排盘，使用 AI 解读时会发送出生信息</p>
      </div>
    </form>
    <HourDial selected={branch} choose={index => change({ hour: index * 2, minute: 0 })} />
  </div>
}
