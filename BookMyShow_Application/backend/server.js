const express = require("express");
const cors = require("cors");
const { v4: uuid } = require("uuid");
const mongoose = require("mongoose");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bookmyshow";

let showId = uuid();

// Mongoose models
const seatSchema = new mongoose.Schema({
  seatId: { type: String, required: true, unique: true },
  status: { type: String, default: "AVAILABLE" },
  holdSeatAt: { type: Date, default: null },
  bookedBy: { type: String, default: null },
  bookedAt: { type: Date, default: null },
  holdId: { type: String, default: null }
}, { collection: 'seats' });

const bookingSchema = new mongoose.Schema({
  bookingId: { type: String, required: true, unique: true },
  seatId: { type: String, required: true },
  name: { type: String, required: true },
  status: { type: String, default: 'HELD' },
  createdAt: { type: Date, default: Date.now }
}, { collection: 'bookings' });

const Seat = mongoose.model('Seat', seatSchema);
const Booking = mongoose.model('Booking', bookingSchema);

async function ensureSeatsSeeded() {
  const count = await Seat.countDocuments();
  if (count === 0) {
    const docs = [];
    for (let i = 1; i <= 30; i++) {
      docs.push({ seatId: `A${i}`, status: 'AVAILABLE' });
    }
    await Seat.insertMany(docs);
    console.log('Seeded seats into MongoDB');
  }
}

mongoose.connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    console.log('Connected to MongoDB');
    await ensureSeatsSeeded();
    app.listen(PORT, () => console.log(`Backend running at http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

/* -------- APIs -------- */

app.post("/seed", async (req, res) => {
  showId = uuid();
  await Seat.deleteMany({});
  const docs = [];
  for (let i = 1; i <= 30; i++) {
    docs.push({ seatId: `A${i}`, status: 'AVAILABLE' });
  }
  await Seat.insertMany(docs);
  await Booking.deleteMany({});
  res.json({ showId });
});

app.get("/show", (req, res) => {
  res.json({ showId });
});

app.get("/seats", async (req, res) => {
  const all = await Seat.find({}).sort({ seatId: 1 }).lean();
  res.json(all);
});

app.post("/hold", async (req, res) => {
  const { seatId, name } = req.body;
  const holdId = uuid();
  const bookingId = uuid();

  // Atomically change seat from AVAILABLE to HELD
  const seat = await Seat.findOneAndUpdate(
    { seatId, status: 'AVAILABLE' },
    { status: 'HELD', holdSeatAt: new Date(), holdId },
    { new: true }
  ).lean();

  if (!seat) return res.status(400).json({ error: 'Seat not available' });

  const booking = new Booking({ bookingId, seatId, name, status: 'HELD' });
  await booking.save();

  res.json({ status: 'HELD', bookingId, heldBy: name, seatSnapshot: seat });
});

app.post('/confirm', async (req, res) => {
  const { bookingId } = req.body;
  const booking = await Booking.findOne({ bookingId }).lean();
  if (!booking) return res.status(400).json({});

  const seat = await Seat.findOneAndUpdate(
    { seatId: booking.seatId },
    { status: 'BOOKED', bookedBy: booking.name, bookedAt: new Date(), holdSeatAt: null, holdId: null },
    { new: true }
  ).lean();

  await Booking.updateOne({ bookingId }, { status: 'BOOKED' });

  res.json({ status: 'BOOKED', seat });
});

app.post('/cancel', async (req, res) => {
  const { bookingId } = req.body;
  const booking = await Booking.findOne({ bookingId }).lean();
  if (!booking) return res.json({});

  const seat = await Seat.findOneAndUpdate(
    { seatId: booking.seatId },
    { status: 'AVAILABLE', holdSeatAt: null, holdId: null },
    { new: true }
  ).lean();

  await Booking.deleteOne({ bookingId });
  res.json({ status: 'CANCELLED' });
});
