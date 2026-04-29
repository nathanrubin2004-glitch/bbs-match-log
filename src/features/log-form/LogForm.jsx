import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import DurationPicker from './DurationPicker'
import MeetingTypePicker from './MeetingTypePicker'

export default function LogForm({ onSuccess }) {
  const { session, little } = useAuth()
  const [date, setDate]               = useState(new Date().toISOString().split('T')[0])
  const [duration, setDuration]       = useState(null)
  const [meetingType, setMeetingType] = useState('')
  const [notes, setNotes]             = useState('')
  const [loading, setLoading]         = useState(false)
  const [error, setError]             = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!duration)    { setError('Please select a duration.');     return }
    if (!meetingType) { setError('Please select a meeting type.'); return }
    setError(''); setLoading(true)
    const { error: err } = await supabase.from('meeting_logs').insert({
      big_id: session.user.id, little_id: little.id,
      date, duration_minutes: duration, meeting_type: meetingType, notes: notes || null,
    })
    setLoading(false)
    if (err) { setError(err.message); return }
    setDuration(null); setMeetingType(''); setNotes('')
    setDate(new Date().toISOString().split('T')[0])
    onSuccess?.()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-1.5">Date of Meeting</label>
          <input type="date" required value={date} onChange={e => setDate(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-[16px] sm:text-sm outline-none focus:border-bbbs-blue-mid focus:ring-2 focus:ring-blue-100" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-1.5">Duration</label>
          <DurationPicker value={duration} onChange={setDuration} />
        </div>
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-800 mb-2">Meeting Type</label>
        <MeetingTypePicker value={meetingType} onChange={setMeetingType} />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-800 mb-1.5">
          Notes <span className="text-gray-400 font-normal text-xs ml-1">optional</span>
        </label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={4}
          placeholder="What did you do together? Any highlights or concerns to share with your coordinator?"
          className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-[16px] sm:text-sm outline-none focus:border-bbbs-blue-mid focus:ring-2 focus:ring-blue-100 resize-y" />
      </div>
      <div className="flex justify-end">
        <button type="submit" disabled={loading}
          className="w-full sm:w-auto bg-bbbs-orange hover:bg-orange-600 text-white font-semibold rounded-lg px-8 py-3 text-sm transition-colors disabled:opacity-60">
          {loading ? 'Saving…' : 'Save Meeting Log'}
        </button>
      </div>
    </form>
  )
}
