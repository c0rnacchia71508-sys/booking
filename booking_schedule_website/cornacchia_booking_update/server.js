const express = require("express");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const db = new Database(process.env.DB_PATH || "bookings.db");
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

db.exec(`CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  service TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(date,time)
)`);

const validDate = d => /^\\d{4}-\\d{2}-\\d{2}$/.test(d);
const validTime = t => /^([0-1]\\d|2[0-3]):(00|30)$/.test(t);

async function notifyGoogleScript(eventType, booking) {
  const url = process.env.GAS_WEB_APP_URL;
  const secret = process.env.GAS_SECRET;
  if (!url || !secret) {
    console.warn("Calendar/email webhook not configured; booking saved without notification.");
    return;
  }
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({secret, eventType, booking})
    });
    if (!response.ok) console.error("Google Apps Script webhook returned", response.status);
    else console.log("Google Apps Script notification accepted.");
  } catch (err) { console.error("Notification webhook error:", err.message); }
}

app.get("/api/slots", (req,res) => {
  const date = req.query.date;
  if (!validDate(date)) return res.status(400).json({error:"Invalid date."});
  const taken = db.prepare("SELECT time FROM bookings WHERE date=?").all(date).map(r=>r.time);
  const slots=[];
  for(let hour=9;hour<17;hour++){
    for(const minute of [0,30]){
      const time=String(hour).padStart(2,"0")+":"+String(minute).padStart(2,"0");
      slots.push({time,available:!taken.includes(time)});
    }
  }
  res.json(slots);
});

app.post("/api/bookings", async (req,res) => {
  const {name,email,service,date,time,notes=""}=req.body||{};
  if(!name?.trim() || !email?.trim() || !service?.trim() || !validDate(date) || !validTime(time))
    return res.status(400).json({error:"Please complete all required fields with a valid date and time."});
  const hour=Number(time.slice(0,2));
  if(hour<9 || hour>=17) return res.status(400).json({error:"Appointments are available from 9 AM to 5 PM."});
  try {
    const result=db.prepare("INSERT INTO bookings(name,email,service,date,time,notes) VALUES(?,?,?,?,?,?)")
      .run(name.trim(),email.trim(),service.trim(),date,time,String(notes).slice(0,1000));
    const booking={id:result.lastInsertRowid,name:name.trim(),email:email.trim(),service:service.trim(),date,time,notes:String(notes).slice(0,1000)};
    res.status(201).json({message:"Booking confirmed.",booking});
    notifyGoogleScript("BOOKING_CREATED",booking);
  } catch(err) {
    if(String(err).includes("UNIQUE")) return res.status(409).json({error:"That time was just booked. Please choose another slot."});
    console.error(err); res.status(500).json({error:"Unable to save booking."});
  }
});

app.post("/api/bookings/:id/cancel", async (req,res) => {
  const id=Number(req.params.id);
  const booking=db.prepare("SELECT * FROM bookings WHERE id=?").get(id);
  if(!booking) return res.status(404).json({error:"Booking not found."});
  db.prepare("DELETE FROM bookings WHERE id=?").run(id);
  res.json({message:"Booking cancelled."});
  notifyGoogleScript("BOOKING_CANCELLED",booking);
});

const port=process.env.PORT||3000;
app.listen(port,()=>console.log("Booking app listening on port "+port));
