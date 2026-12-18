"use client";
import { useState } from "react";
import { supabase, CUTOFF_HOURS, FEE_PERCENT, fmt } from "../../lib/supabase";

export default function My() {
  const [phone, setPhone] = useState("");
  const [rows, setRows] = useState(null);
  const [msg, setMsg] = useState("");

  const load = async () => {
    const { data } = await supabase.rpc("my_bookings", { ph: phone.trim() });
    setRows(data || []);
  };
  const feeFor = (r) => (new Date(r.starts_at) - new Date() < CUTOFF_HOURS * 36e5 ? Math.round((r.price * FEE_PERCENT) / 100) : 0);

  async function cancel(r) {
    const f = feeFor(r);
    if (!confirm(f ? `Cancelling now costs a fee of ₹${f}. Cancel this booking?` : "Cancel this booking for free?")) return;
    const { error } = await supabase.rpc("cancel", { bid: r.id, ph: phone.trim() });
    setMsg(error ? "Could not cancel this booking." : f ? `Cancelled. Fee of ₹${f} applies.` : "Cancelled. No fee.");
    load();
  }

  return (
    <section className="card">
      <h1>My bookings</h1>
      <input placeholder="Phone number used to book" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <button className="cta" onClick={load} disabled={phone.trim().length < 8}>Find my bookings</button>
      {msg && <p className="ok">{msg}</p>}
      {rows && rows.length === 0 && <p>No bookings found for this number.</p>}
      {rows?.map((r) => (
        <div key={r.id} className="policy" style={{ background: "#fff" }}>
          <strong>{r.service}</strong> with {r.barber}, {r.branch}<br />
          {fmt(r.starts_at)} <span className={"badge " + r.status}>{r.status}</span>
          {r.status === "confirmed" && new Date(r.starts_at) > new Date() && (
            <p><button className="ghost" onClick={() => cancel(r)}>Cancel booking</button></p>
          )}
        </div>
      ))}
    </section>
  );
}
