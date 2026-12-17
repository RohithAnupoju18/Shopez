import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';

const COLORS = ['#ff7a00', '#0d6efd', '#198754', '#dc3545', '#6f42c1', '#20c997', '#6c757d', '#fd7e14', '#0dcaf0', '#212529'];

export function SalesLine({ data, height = 280 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" fontSize={12} /><YAxis fontSize={12} /><Tooltip /><Legend />
        <Line type="monotone" dataKey="sales" name="Sales (₹)" stroke="#ff7a00" strokeWidth={2} />
        <Line type="monotone" dataKey="orders" name="Orders" stroke="#0d6efd" strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function SimpleBar({ data, x, y, name, height = 280, color = '#0d6efd' }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey={x} fontSize={12} /><YAxis fontSize={12} /><Tooltip />
        <Bar dataKey={y} name={name || y} fill={color} /></BarChart>
    </ResponsiveContainer>
  );
}

export function StatusPie({ data, height = 280 }) {
  const rows = data.map((d) => ({ name: String(d.status).replace(/_/g, ' '), value: d.count }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart><Pie data={rows} dataKey="value" nameKey="name" outerRadius={90} label>
        {rows.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
      </Pie><Tooltip /><Legend /></PieChart>
    </ResponsiveContainer>
  );
}
