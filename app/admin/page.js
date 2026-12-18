"use client";
import { useEffect, useState } from "react";
import { supabase, fmt } from "../../lib/supabase";

const STATUSES = ["confirmed", "completed", "no_show", "cancelled"];

export default function Admin() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [rows, setRows] = useState([]);
  const [branchFilter, setBranchFilter] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user || null));
  }, []);

  const load = async () => {
    const { data } = await supabase
      .from("bookings")
      .select("*, barbers(name), services(name, price), branches(name)")
      .order("starts_at", { ascending: true });
    setRows(data || []);
  };
  useEffect(() => { if (user) load(); }, [user]);

  async function login() {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: pw });
    if (error) return setErr("Wrong email or password.");
    setUser(data.user);
  }
  async function setStatus(id, status) {
    await supabase.from("bookings").update({ status }).eq("id", id);
    load();
  }

  if (!user)
    return (
      <section className="card">
        <h1>Shop admin</h1>
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className="cta" onClick={login}>Sign in</button>
        {err && <p className="err">{err}</p>}
      </section>
    );

  const branches = [...new Set(rows.map((r) => r.branches?.name))];
  const shown = rows.filter((r) => !branchFilter || r.branches?.name === branchFilter);
  const upcoming = shown.filter((r) => r.status === "confirmed" && new Date(r.starts_at) > new Date()).length;

  return (
    <>
      <section className="card">
        <h1>All bookings</h1>
        <p>{upcoming} upcoming confirmed. Free slots are everything in the shop hours not listed here.</p>
        <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} style={{ padding: ".5rem" }}>
          <option value="">All branches</option>
          {branches.map((b) => <option key={b}>{b}</option>)}
        </select>{" "}
        <button className="ghost" onClick={() => supabase.auth.signOut().then(() => setUser(null))}>Sign out</button>
      </section>
      <div className="wrap card">
        <table>
          <thead><tr><th>Slot</th><th>Branch</th><th>Barber</th><th>Service</th><th>Customer</th><th>Booked on</th><th>Status</th><th>Fee</th></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td>{fmt(r.starts_at)}</td>
                <td>{r.branches?.name}</td>
                <td>{r.barbers?.name}</td>
                <td>{r.services?.name}</td>
                <td>{r.customer_name}<br />{r.phone}</td>
                <td>{fmt(r.created_at)}</td>
                <td>
                  <select value={r.status} onChange={(e) => setStatus(r.id, e.target.value)}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td>{r.fee ? `₹${r.fee}` : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p>No bookings yet.</p>}
      </div>
    </>
  );
}
