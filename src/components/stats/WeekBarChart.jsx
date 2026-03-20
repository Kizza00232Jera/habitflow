import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell } from 'recharts'
import { useSettingsStore } from '../../store/settingsStore'

const ACCENT_COLORS = { orange: '#F97316', pink: '#ECCBC9' }

export default function WeekBarChart({ data }) {
  const accentColor = useSettingsStore((s) => s.settings.accentColor || 'orange')
  const fillColor = ACCENT_COLORS[accentColor] || ACCENT_COLORS.orange

  // data: [{ day: 'Mon', completed: 3, total: 5 }, ...]
  return (
    <div className="h-[140px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={2} barSize={14}>
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 10, fill: '#9CA3AF', fontFamily: 'DM Mono' }}
          />
          <YAxis hide />
          <Bar dataKey="total" radius={[4, 4, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={`total-${i}`} fill="#2A2A2A" />
            ))}
          </Bar>
          <Bar dataKey="completed" radius={[4, 4, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={`done-${i}`} fill={fillColor} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
