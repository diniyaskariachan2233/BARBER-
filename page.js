"use client";
import { useEffect, useState } from "react";
import { supabase, CUTOFF_HOURS, FEE_PERCENT, fmt } from "../lib/supabase";

const OPEN = 10, CLOSE = 20, STEP = 30; // shop hours 10:00-20:00 IST, 30-min slots
const pad = (n) => String(n).padStart(2, "0");

export default function Home() {
  const [branches, setBranches] = useState([]);
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [branch, setBranch] = useState(null);
  const [service, setService] = useState(null);
  const [barber, setBarber] = useState(null);
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState([]);
  const [slot, setSlot] = useState(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [agree, setAgree] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(null);

  useEffect(() => {
    (async () => {
      setBranches((await supabase.from("branches").select().order("id")).data || []);
      setServices((await supabase.from("services").select().order("id")).data || []);
      setBarbers((await supabase.from("barbers").select().order("id")).data || []);
    })();
  }, []);

  useEffect(() => {
    if (!barber || !date) return;
    setSlot(null);
    const a = new Date(`${date}T00:00:00+05:30`);
    const z = new Date(a.getTime() + 864e5);
    supabase.rpc("busy", { b: barber.id, a: a.toISOString(), z: z.toISOString() }).then((r) => setBusy(r.data || []));
  }, [barber, date, done]);

  const slots = [];
  if (service && barber && date) {
    for (let m = OPEN * 60; m + service.minutes <= CLOSE * 60; m += STEP) {
      const start = new Date(`${date}T${pad(Math.floor(m / 60))}:${pad(m % 60)}:00+05:30`);
      const end = new Date(start.getTime() + service.minutes * 60000);
      const taken = start < new Date() || busy.some((x) => new Date(x.starts_at) < end && new Date(x.ends_at) > start);
      slots.push({ start, taken, label: start.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }) });
    }
  }

  async function confirm() {
    setMsg("");
    const { data, error } = await supabase.rpc("book", {
      p_barber: barber.id, p_service: service.id, p_name: name.trim(), p_phone: phone.trim(), p_start: slot.toISOString(),
    });
    if (error) return setMsg("That chair was just taken. Pick another time.");
    setDone({ id: data, when: slot });
  }

  if (done)
    return (
      <div className="card">
        <h2>You're booked</h2>
        <p className="ok">{service.name} with {barber.name} at {branch.name}</p>
        <p>{fmt(done.when)}. Look up or cancel this booking any time under <a href="/my">My bookings</a> using {phone}.</p>
        <button className="cta" onClick={() => location.reload()}>Book another</button>
      </div>
    );

  const branchBarbers = barbers.filter((b) => b.branch_id === branch?.id);
  const fee = service ? Math.round((service.price * FEE_PERCENT) / 100) : 0;

  return (
    <>
      <section className="card">
        <h1>Take a seat.</h1>
        <p>Pick your branch, service and time. Taken slots are struck out so you only see what's free.</p>
      </section>

      <section className="card">
        <h2>Choose a branch</h2>
        <div className="opts">
          {branches.map((b) => (
            <button key={b.id} className={"opt" + (branch?.id === b.id ? " on" : "")} onClick={() => { setBranch(b); setBarber(null); setSlot(null); }}>
              {b.name}<small>{b.address}</small>
            </button>
          ))}
        </div>
      </section>

      {branch && (
        <section className="card">
          <h2>Choose a service</h2>
          <div className="opts">
            {services.map((s) => (
              <button key={s.id} className={"opt" + (service?.id === s.id ? " on" : "")} onClick={() => { setService(s); setSlot(null); }}>
                {s.name}<small>{s.minutes} min · ₹{s.price}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {branch && service && (
        <section className="card">
          <h2>Choose your barber</h2>
          <div className="opts">
            {branchBarbers.map((b) => (
              <button key={b.id} className={"opt" + (barber?.id === b.id ? " on" : "")} onClick={() => setBarber(b)}>{b.name}</button>
            ))}
          </div>
        </section>
      )}

      {barber && (
        <section className="card">
          <h2>Pick a day and time</h2>
          <input type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
          {date && (
            <div className="slots">
              {slots.map((s) => (
                <button key={s.label} disabled={s.taken} className={"opt" + (slot?.getTime() === s.start.getTime() ? " on" : "")} onClick={() => setSlot(s.start)}>{s.label}</button>
              ))}
            </div>
          )}
        </section>
      )}

      {slot && (
        <section className="card">
          <h2>Your details</h2>
          <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
          <input placeholder="Phone number" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <div className="policy">
            <strong>Cancellation policy.</strong> Cancel more than {CUTOFF_HOURS} hours before your slot and it's free. Inside {CUTOFF_HOURS} hours, a fee of ₹{fee} ({FEE_PERCENT}%) applies.
          </div>
          <label><input type="checkbox" style={{ width: "auto" }} checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I accept the cancellation policy</label>
          <p><button className="cta" disabled={!agree || name.trim().length < 2 || phone.trim().length < 8} onClick={confirm}>Confirm booking</button></p>
          {msg && <p className="err">{msg}</p>}
        </section>
      )}
    </>
  );
}
