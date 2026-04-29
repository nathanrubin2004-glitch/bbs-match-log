const DURATIONS = [
  { label: '30m',  value: 30  },
  { label: '1h',   value: 60  },
  { label: '1.5h', value: 90  },
  { label: '2h',   value: 120 },
  { label: '2.5h', value: 150 },
  { label: '3h+',  value: 181 },
]
const LABELS = { 30:'30 min',60:'60 min',90:'90 min',120:'120 min',150:'150 min',181:'180+ min' }

export default function DurationPicker({ value, onChange }) {
  return (
    <>
      <div className="flex flex-wrap gap-2 sm:hidden">
        {DURATIONS.map(d => (
          <button key={d.value} type="button" onClick={() => onChange(d.value)}
            className={`px-4 py-3 min-h-[48px] rounded-lg border-2 text-sm font-semibold transition-all ${
              value === d.value
                ? 'bg-bbbs-blue-light border-bbbs-blue text-bbbs-blue'
                : 'bg-gray-100 border-gray-200 text-gray-600'
            }`}>{d.label}</button>
        ))}
      </div>
      <select value={value ?? ''} onChange={e => onChange(Number(e.target.value))}
        className="hidden sm:block w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-bbbs-blue-mid focus:ring-2 focus:ring-blue-100 bg-white">
        <option value="" disabled>Select duration</option>
        {DURATIONS.map(d => <option key={d.value} value={d.value}>{LABELS[d.value]}</option>)}
      </select>
    </>
  )
}
