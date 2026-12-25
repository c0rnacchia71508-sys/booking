// Free Gmail notification + Google Calendar event automation.
// Set ADMIN_EMAIL to the address that should receive alerts.
// Deploy as Web app: Execute as "Me"; access "Anyone". Use a strong WEBHOOK_SECRET.
const ADMIN_EMAIL = "C0rnacchia7.15.08@gmail.com";
const WEBHOOK_SECRET = "REPLACE_WITH_A_LONG_RANDOM_SECRET";
const CALENDAR_ID = "primary";

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    if (body.secret !== WEBHOOK_SECRET) return output({ok:false,error:"Unauthorized"});
    const booking = body.booking || {};
    if (!booking.date || !booking.time || !booking.name) return output({ok:false,error:"Missing booking fields"});
    const eventType = body.eventType;
    const title = "Cornacchia Tech Support — " + booking.service + " (" + booking.name + ")";
    const start = new Date(booking.date + "T" + booking.time + ":00");
    const end = new Date(start.getTime() + 30*60*1000);
    const calendar = CalendarApp.getCalendarById(CALENDAR_ID);
    const description = "Customer: " + booking.name + "\nEmail: " + booking.email +
      "\nService: " + booking.service + "\nDetails: " + (booking.notes || "") +
      "\nBooking ID: " + booking.id;
    if (eventType === "BOOKING_CREATED") {
      const event = calendar.createEvent(title, start, end, {description:description,guests:booking.email,sendInvites:true});
      event.addPopupReminder(60);
      GmailApp.sendEmail(ADMIN_EMAIL, "New booking: " + booking.date + " " + booking.time,
        "New appointment booking:\n\n" + description + "\n\nCalendar event created; 1-hour popup reminder set.");
      GmailApp.sendEmail(booking.email, "Booking confirmation — Cornacchia Tech Support",
        "Your appointment is confirmed.\n\nDate: " + booking.date + "\nTime: " + booking.time +
        "\nService: " + booking.service + "\n\nThank you!");
    } else if (eventType === "BOOKING_CANCELLED") {
      const events = calendar.getEvents(start, end, {search: "Booking ID: " + booking.id});
      events.forEach(event => event.deleteEvent());
      GmailApp.sendEmail(ADMIN_EMAIL, "Booking cancelled: " + booking.date + " " + booking.time,
        "Booking cancellation received:\n\n" + description);
      GmailApp.sendEmail(booking.email, "Appointment cancelled — Cornacchia Tech Support",
        "Your appointment for " + booking.date + " at " + booking.time + " has been cancelled.");
    }
    return output({ok:true});
  } catch (err) {
    return output({ok:false,error:String(err)});
  }
}
function output(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}