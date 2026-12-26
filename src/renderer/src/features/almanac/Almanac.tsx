import { useMemo } from 'react'
import { ChevronLeft, ChevronRight, Compass } from 'lucide-react'
import { almanac } from '../../../../domain/calendar'
import { calendarWeek, firstDate, lastDate, localDate, moveDate } from '../../../../domain/week'
import { useToday } from '../../app/today'
import { update, useApp } from '../../state'
import { PageTitle } from '../../ui/Controls'
import './almanac.css'

export default function Almanac() {
  const today = useToday()
  const picked = useApp(state => state.almanacDate)
  const selected = picked || today.solar
  const current = selected === today.solar
  const data = useMemo(() => current ? today : almanac(localDate(selected)), [current, selected, today])
  const week = useMemo(() => calendarWeek(selected), [selected])

  function choose(date: string) {
    if (date < firstDate || date > lastDate) return
    update({ almanacDate: date === today.solar ? '' : date })
  }

  return <div className="page almanac-page">
    <PageTitle title={current ? '今日黄历' : '黄历查询'} english="Almanac">
      <div className="date-picker">
        <button className="icon" aria-label="前一天" disabled={selected <= firstDate} onClick={() => choose(moveDate(selected, -1))}>
          <ChevronLeft /></button>
        <input aria-label="黄历日期" type="date" value={selected} min={firstDate} max={lastDate}
          onChange={event => choose(event.target.value)} />
        <button className="icon" aria-label="后一天" disabled={selected >= lastDate} onClick={() => choose(moveDate(selected, 1))}>
          <ChevronRight /></button>
        <button className="chip" disabled={current} onClick={() => choose(today.solar)}>回到今天</button>
      </div>
    </PageTitle>

    <div className="almanac-week" role="group" aria-label="本周日期">
      {week.map(item => <button key={item.date} aria-label={item.date + ' 星期' + item.week}
        disabled={item.disabled} aria-pressed={item.date === selected} onClick={() => choose(item.date)}>
        <small>周{item.week}</small><span>{item.day}</span><small>{item.label}</small>
      </button>)}
    </div>

    <div className="almanac-summary">
      <div><h2>{data.lunar}　{data.week}</h2><p>{data.ganzhi}</p></div>
      <div><h2>{data.term}</h2><p>下个节气　{data.next}</p></div>
    </div>
    <div className="almanac-lists">
      {[data.yi, data.ji].map((words, i) => <div key={i} className="panel">
        <strong data-phase={i ? '火' : '木'}>{i ? '忌' : '宜'}</strong>
        <p>{words.map((word, index) => <span key={index}>{word}</span>)}</p>
      </div>)}
    </div>
    <div className="almanac-directions">
      {data.directions.map(([name, direction]) => <span key={name}>
        <Compass />{name}<b>{direction}</b>
      </span>)}
    </div>
    <div className="panel almanac-advice">
      <div><h2>{current ? '今日提示' : '当日提示'}</h2><small>值日星神　{data.star}</small></div>
      <p>{current ? data.advice : data.advice.replace(/^今日/, '当日')}</p>
    </div>
  </div>
}
