export default function Stat({ label, value, variant = 'dark' }) {
  return (
    <div className="col-6 col-lg-3 mb-3">
      <div className="card stat-card h-100"><div className="card-body">
        <div className="text-muted small">{label}</div>
        <div className={`value text-${variant}`}>{value}</div>
      </div></div>
    </div>
  );
}
