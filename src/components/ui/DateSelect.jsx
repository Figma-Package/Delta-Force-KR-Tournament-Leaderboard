import Select from './Select'

const pad = (n) => String(n).padStart(2, '0')
const range = (from, to, unit) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    value: from + i,
    label: `${from + i}${unit}`,
  }))

/** 연·월·일 드롭다운. value는 'YYYY-MM-DD'이고, 미정이면 null입니다. */
export default function DateSelect({ value, onChange, ariaLabel }) {
  const [y, m, d] = value?.split('-').map(Number) ?? []
  const thisYear = new Date().getFullYear()
  const lastDay = (year, month) => new Date(year, month, 0).getDate()

  // 31일을 고른 채 2월로 옮기면 그 달의 마지막 날로 맞춥니다.
  const set = (year, month = 1, date = 1) =>
    onChange(year ? `${year}-${pad(month)}-${pad(Math.min(date, lastDay(year, month)))}` : null)

  return (
    <div className="dateselect">
      <Select
        ariaLabel={`${ariaLabel} 연도`}
        value={y ?? null}
        options={[
          { value: null, label: '미정' },
          ...range(Math.min(thisYear - 2, y ?? thisYear), Math.max(thisYear + 2, y ?? 0), '년'),
        ]}
        onChange={(year) => set(year, m, d)}
      />
      {y && (
        <>
          <Select
            ariaLabel={`${ariaLabel} 월`}
            value={m}
            options={range(1, 12, '월')}
            onChange={(month) => set(y, month, d)}
          />
          <Select
            ariaLabel={`${ariaLabel} 일`}
            value={d}
            options={range(1, lastDay(y, m), '일')}
            onChange={(date) => set(y, m, date)}
          />
        </>
      )}
    </div>
  )
}
