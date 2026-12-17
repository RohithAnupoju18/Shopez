import { useState } from 'react';
import { toast } from 'react-toastify';
import { errMsg } from '../api.js';

export default function AddressForm({ onSave, onCancel, initial }) {
  const [a, setA] = useState(initial || { label: 'Home', name: '', phone: '', line1: '', city: '', state: '', pincode: '', isDefault: false });
  const set = (k) => (e) => setA({ ...a, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try { await onSave(a); } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <form onSubmit={submit} className="row g-2 mt-1">
      <div className="col-md-4"><input className="form-control" placeholder="Label (Home/Work)" value={a.label} onChange={set('label')} /></div>
      <div className="col-md-4"><input className="form-control" placeholder="Full name" value={a.name} onChange={set('name')} required /></div>
      <div className="col-md-4"><input type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength="10" title="Enter a valid 10-digit Indian mobile number" className="form-control" placeholder="10-digit mobile number" value={a.phone} onChange={set('phone')} required /></div>
      <div className="col-12"><input className="form-control" placeholder="Address line" value={a.line1} onChange={set('line1')} required /></div>
      <div className="col-md-4"><input className="form-control" placeholder="City" value={a.city} onChange={set('city')} required /></div>
      <div className="col-md-4"><input className="form-control" placeholder="State" value={a.state} onChange={set('state')} required /></div>
      <div className="col-md-4"><input inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength="6" title="Enter a valid 6-digit Indian pincode" className="form-control" placeholder="6-digit pincode" value={a.pincode} onChange={set('pincode')} required /></div>
      <div className="col-12 d-flex gap-2">
        <button className="btn btn-dark btn-sm">Save address</button>
        {onCancel && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
