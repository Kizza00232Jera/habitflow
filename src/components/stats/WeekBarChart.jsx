import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell } from 'recharts'

export default function WeekBarChart({ data }) {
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
              <Cell key={`done-${i}`} fill="#F97316" />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
