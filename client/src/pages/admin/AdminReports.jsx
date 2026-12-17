import { useEffect, useState } from 'react';
import api, { money } from '../../api.js';
import Loader from '../../components/Loader.jsx';
import { SalesLine, SimpleBar } from '../../components/Charts.jsx';

export default function AdminReports() {
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  useEffect(() => { setD(null); api.get('/admin/reports/sales', { params: { days } }).then((r) => setD(r.data)); }, [days]);

  const exportCsv = () => {
    const rows = [['Date', 'Orders', 'Sales'], ...d.daily.map((x) => [x.date, x.orders, x.sales])];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `sales-report-${days}d.csv`; a.click();
  };

  return (
    <>
      <div className="d-flex justify-content-between mb-3"><h4>Sales & inventory reports</h4>
        <div className="d-flex gap-2">
          <select className="form-select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option>
          </select>
          <button className="btn btn-outline-dark text-nowrap" disabled={!d} onClick={exportCsv}>Export CSV</button>
        </div></div>
      {!d ? <Loader /> : (
        <div className="row g-3">
          <div className="col-12"><div className="card"><div className="card-body"><h6>Daily sales</h6><SalesLine data={d.daily} /></div></div></div>
          <div className="col-lg-6"><div className="card"><div className="card-body"><h6>Sales by category (₹)</h6><SimpleBar data={d.byCategory} x="category" y="sales" name="Sales" color="#ff7a00" /></div></div></div>
          <div className="col-lg-6"><div className="card"><div className="card-body"><h6>Sales by seller (₹)</h6><SimpleBar data={d.bySeller} x="seller" y="sales" name="Sales" color="#198754" /></div></div></div>
          <div className="col-12"><div className="card"><div className="card-body">
            <h6>Category breakdown</h6>
            <table className="table table-sm mb-0"><thead><tr><th>Category</th><th>Units</th><th>Sales</th></tr></thead>
              <tbody>{d.byCategory.map((c) => <tr key={c.category}><td>{c.category}</td><td>{c.units}</td><td>{money(c.sales)}</td></tr>)}</tbody></table>
          </div></div></div>
        </div>
      )}
    </>
  );
}
