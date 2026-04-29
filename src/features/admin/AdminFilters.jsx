const TYPES = ['In-Person','Outing / Activity','Virtual','School Visit','Community Event']

export default function AdminFilters({ filters, onChange, onApply, onClear }) {
  const inp = 'w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm bg-gray-50 outline-none focus:border-bbbs-blue-mid focus:bg-white'
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm">
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">Big's Name</label>
          <input type="text" value={filters.bigName} placeholder="Search by name…" className={inp}
            onChange={e => onChange({ ...filters, bigName: e.target.value })} />
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">Date From</label>
          <input type="date" value={filters.dateFrom} className={inp}
            onChange={e => onChange({ ...filters, dateFrom: e.target.value })} />
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">Date To</label>
          <input type="date" value={filters.dateTo} className={inp}
            onChange={e => onChange({ ...filters, dateTo: e.target.value })} />
        </div>
        <div className="flex-1 min-w-[160px]">
          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">Meeting Type</label>
          <select value={filters.meetingType} className={inp}
            onChange={e => onChange({ ...filters, meetingType: e.target.value })}>
            <option value="">All Types</option>
            {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <button onClick={onApply}
          className="bg-bbbs-blue hover:bg-bbbs-blue-mid text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap">
          Apply Filters
        </button>
        <button onClick={onClear}
          className="border border-gray-200 text-gray-600 hover:border-gray-400 font-semibold px-4 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap">
          Clear
        </button>
      </div>
    </div>
  )
}
