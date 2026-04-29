const TYPES = [
  { label: 'In-Person',         icon: '🤝', value: 'In-Person' },
  { label: 'Outing / Activity', icon: '🎡', value: 'Outing / Activity' },
  { label: 'Virtual',           icon: '💻', value: 'Virtual' },
  { label: 'School Visit',      icon: '🏫', value: 'School Visit' },
  { label: 'Community Event',   icon: '🌟', value: 'Community Event' },
]

export default function MeetingTypePicker({ value, onChange }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 sm:hidden">
        {TYPES.map(t => (
          <button key={t.value} type="button" onClick={() => onChange(t.value)}
            className={`flex flex-col items-center justify-center gap-1.5 min-h-[72px] rounded-xl border-2 text-sm font-semibold transition-all ${
              value === t.value
                ? 'bg-bbbs-blue border-bbbs-blue text-white'
                : 'bg-gray-100 border-gray-200 text-gray-600'
            }`}>
            <span className="text-2xl">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>
      <div className="hidden sm:flex flex-wrap gap-2">
        {TYPES.map(t => (
          <button key={t.value} type="button" onClick={() => onChange(t.value)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border-2 transition-all ${
              value === t.value
                ? 'bg-bbbs-blue border-bbbs-blue text-white font-semibold'
                : 'bg-white border-gray-200 text-gray-600 hover:border-bbbs-blue-mid hover:text-bbbs-blue-mid'
            }`}>{t.label}</button>
        ))}
      </div>
    </>
  )
}
