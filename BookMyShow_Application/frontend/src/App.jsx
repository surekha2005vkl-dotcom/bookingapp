import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:4000";

export default function App() {
  const [showId, setShowId] = useState("");
  const [seats, setSeats] = useState([]);
  const [seatId, setSeatId] = useState("A4");
  const [name, setName] = useState("");
  const [bookingId, setBookingId] = useState("");
  const [status, setStatus] = useState("");
  const [heldBy, setHeldBy] = useState("");
  const [snapshot, setSnapshot] = useState(null);

  const loadAll = async () => {
    const s = await fetch(`${API}/show`).then(r => r.json());
    const seats = await fetch(`${API}/seats`).then(r => r.json());
    setShowId(s.showId);
    setSeats(seats);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const seed = async () => {
    const r = await fetch(`${API}/seed`, { method: "POST" }).then(r => r.json());
    setShowId(r.showId);
    setStatus("");
    setBookingId("");
    setSnapshot(null);
    loadAll();
  };

  const hold = async () => {
    const r = await fetch(`${API}/hold`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seatId, name })
    }).then(r => r.json());

    setStatus("HELD ✅");
    setBookingId(r.bookingId);
    setHeldBy(name);
    setSnapshot(r.seatSnapshot);
    loadAll();
  };

  const confirm = async () => {
    await fetch(`${API}/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId })
    });
    setStatus("BOOKED");
    loadAll();
  };

  const cancel = async () => {
    await fetch(`${API}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId })
    });
    setStatus("");
    setBookingId("");
    loadAll();
  };

  return (
    <div className="page">
      <h1 className="title">Seat Booking</h1>

      <div className="row">
        <button className="btn btn-blue" onClick={seed}>Seed Show + 30 Seats</button>
        <button className="btn btn-blue" onClick={loadAll}>Refresh Seats</button>
      </div>

      <div className="row">
        <label>ShowId:</label>
        <input value={showId} readOnly />
        <label>Seat:</label>
        <select value={seatId} onChange={e => setSeatId(e.target.value)}>
          {seats.map(s => (
            <option key={s.seatId}>{s.seatId}</option>
          ))}
        </select>
      </div>

      <div className="row">
        <label>Name:</label>
        <input value={name} onChange={e => setName(e.target.value)} />
        <button className="btn btn-blue" onClick={hold}>Checkout (Hold Seat)</button>
        <button className="btn btn-blue" onClick={confirm}>Confirm (mock payment)</button>
        <button className="btn btn-blue" onClick={cancel}>Cancel Hold</button>
      </div>

      <div className="status">
        <div>Status: <b>{status}</b></div>
        <div>bookingId: {bookingId}</div>
        <div>held by: {heldBy}</div>
      </div>

      <h3>Seat Snapshot</h3>
      {snapshot ? (
        <pre className="snapshot">{JSON.stringify(snapshot, null, 2)}</pre>
      ) : (
        <div className="no-snapshot">No snapshot available</div>
      )}

      <h3>All Seats</h3>
      <div className="legend">
        <div className="legend-item"><span className="swatch available"/> Available</div>
        <div className="legend-item"><span className="swatch held"/> Held</div>
        <div className="legend-item"><span className="swatch booked"/> Booked</div>
      </div>
      <div className="grid">
        {seats.map(s => (
          <div key={s.seatId} className={`seat ${s.status ? s.status.toLowerCase() : ""}`}>
            <b>{s.seatId}</b>
            <div className="seat-status">{s.status}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
