const COLORS = {
  placed: 'secondary', confirmed: 'info', packed: 'primary', out_for_delivery: 'warning', delivered: 'success',
  cancelled: 'danger', return_requested: 'warning', return_approved: 'info', return_rejected: 'danger', returned: 'dark',
  pending: 'warning', approved: 'success', rejected: 'danger', paid: 'success', refunded: 'dark', reversed: 'dark',
};

export default function StatusBadge({ status }) {
  return <span className={`badge bg-${COLORS[status] || 'secondary'} text-capitalize`}>{String(status).replace(/_/g, ' ')}</span>;
}
