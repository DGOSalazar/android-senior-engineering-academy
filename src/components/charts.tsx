import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const axis = { stroke: 'var(--muted)', fontSize: 11, tickLine: false, axisLine: false } as const
const tooltipStyle = {
  contentStyle: { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12, color: 'var(--fg)' },
  labelStyle: { color: 'var(--muted)' },
  cursor: { fill: 'color-mix(in srgb, var(--primary) 8%, transparent)' },
}

export function SimpleBars({ data, x, y, unit = '', height = 200, color = 'var(--primary)', max }: { data: object[]; x: string; y: string; unit?: string; height?: number; color?: string; max?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
        <XAxis dataKey={x} {...axis} interval={0} />
        <YAxis {...axis} allowDecimals={false} domain={max !== undefined ? [0, max] : undefined} />
        <Tooltip {...tooltipStyle} formatter={(v) => [`${v}${unit}`, y]} />
        <Bar dataKey={y} fill={color} radius={[4, 4, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function HBars({ data, height }: { data: { name: string; value: number }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height ?? data.length * 30 + 20}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="3 3" />
        <XAxis type="number" domain={[0, 100]} {...axis} unit="%" />
        <YAxis
          type="category" dataKey="name" {...axis} width={150}
          tick={({ x, y, payload }: { x: number | string; y: number | string; payload: { value: string } }) => (
            <text x={Number(x) - 4} y={Number(y)} dy={4} textAnchor="end" fontSize={11} fill="var(--muted)">{payload.value}</text>
          )}
        />
        <Tooltip {...tooltipStyle} formatter={(v) => [`${v}%`, 'Mastery']} />
        <Bar dataKey="value" fill="var(--primary)" radius={[0, 4, 4, 0]} maxBarSize={16} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function SimpleLine({ data, x, y, unit = '', height = 200, domain }: { data: object[]; x: string; y: string; unit?: string; height?: number; domain?: [number, number] }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
        <XAxis dataKey={x} {...axis} />
        <YAxis {...axis} domain={domain} />
        <Tooltip {...tooltipStyle} formatter={(v) => [v == null ? 'no reviews' : `${v}${unit}`, y]} />
        <Line type="monotone" dataKey={y} stroke="var(--success)" strokeWidth={2} dot={{ r: 3 }} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  )
}
