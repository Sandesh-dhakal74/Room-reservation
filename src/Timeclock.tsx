import React, { useState, useEffect } from 'react';
//useState to hold component state and chnage UI at the time of rendering
//useEffect to run side-effects for example timer

//  type: alias booking status to prevent typos; it's like enum
type BookingStatus = 'booked' | 'reserved';

// Booking interface, interface: shape object
interface Booking {
  id: string;
  name: string;
  email: string;
  date: string;    // "YYYY-MM-DD"
  start: string;   // "HH:mm"
  end: string;     // "HH:mm"
  status: BookingStatus;
}
//Booking id
function makeBookingId() {
  return crypto.randomUUID();
}

//  compare if two time ranges overlap
function isOverlap(startA: string, endA: string, startB: string, endB: string) {
  return !(endA <= startB || startA >= endB);
}

//  format a Date to "YYYY-MM-DD" for easy to read
function getLocalDateStr(dateObj = new Date()) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  // string convert number to string and +1 because 0-based months, jan = 0 , padstart so that it has two letter 06
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// create a Date object from "YYYY-MM-DD" in LOCAL timezone for easy to calculate
function createLocalDate(dateStr: string) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export default function Timeclock() {

  // Bookings state
  const [bookings, setBookings] = useState<Booking[]>(() => {
  const saved = localStorage.getItem('room_bookings');
  if (!saved) return [];

const parsed = JSON.parse(saved) as Partial<Booking>[];
return parsed.map((b) => ({
  id: b.id ?? makeBookingId(),
  name: b.name ?? '',
  email: b.email ?? '',
  date: b.date ?? '',
  start: b.start ?? '',
  end: b.end ?? '',
  status: b.status === 'reserved' ? 'reserved' : 'booked',
}));
});
  // Show/hide the scheduling form
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  // Form data
  const [formData, setFormData] = useState({ name: '', email: '' });
  // Date & time inputs
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedEndDate, setSelectedEndDate] = useState<Date | null>(null);
  const [selectedStart, setSelectedStart] = useState<Date | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<Date | null>(null);
  // Tick state to force re-render each minute
  const [, setTick] = useState(0);


  // Save to localStorage whenever bookings change
  useEffect(() => {
    console.log("Saving bookings:", bookings);
    localStorage.setItem('room_bookings', JSON.stringify(bookings));
  }, [bookings]);

  // Tick every minute to update "now"
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  // Current date & time
  const today = getLocalDateStr();
  const nowHM = new Date().toTimeString().slice(0, 5);

  // Filter and sort today's bookings
  const todayBookings = bookings
    .filter(b => b.date === today)
    .sort((a, b) => a.start.localeCompare(b.start));

  // Check if a booking overlaps any existing one with the actual date, 
  // in previous function overlaps it just check the tiny time but here it checks withe the actual dates 
  function hasConflict(newBooking: Booking) {
    return bookings.some(
      b => b.date === newBooking.date
        && isOverlap(newBooking.start, newBooking.end, b.start, b.end)
    );
  }

  // Booking handler
  const handleBook = () => {
    const { name, email } = formData;
    if (!name || !email || !selectedDate || !selectedStart || !selectedEnd) {
      alert('Fill all fields');
      return;
    }

    const startStr = selectedStart.toTimeString().slice(0, 5);
    const endStr = selectedEnd.toTimeString().slice(0, 5);

    // Determine end date (if optional end-date not chosen, use start-date)
    const endDate = selectedEndDate || selectedDate;

    // Build full list of dates between start and end inclusive
    const dates: Date[] = [];
    const cursor = new Date(selectedDate);
    while (cursor <= endDate) {
      dates.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }

    // new bookings array
    const newBookings: Booking[] = [];

    if (dates.length > 1) {
    // Multi-day: SAME daily window on EACH day
    if (endStr < startStr) {
      alert('Overnight time ranges are not supported for multi-day bookings. Pick an end time after the start time.');
      return;
    }
    dates.forEach((d) => {
      const dateStr = getLocalDateStr(d);
      if (startStr === endStr) {
        alert('Start and end time cannot be the same.');
        return;
      }
      newBookings.push({
        id: makeBookingId(),
        name,
        email,
        date: dateStr,
        start: startStr,
        end: endStr,
        status: 'booked',
      });
    });
  } else {
    // Single-day behavior 
    const d = dates[0];
    const dateStr = getLocalDateStr(d);

    // Single-day overnight (e.g., 22:00 -> 02:00): split across midnight
    if (endStr < startStr) {
      newBookings.push(
        {id: makeBookingId(), name, email, date: dateStr, start: startStr, end: '23:59', status: 'booked' },
        {
          id: makeBookingId(), name, email, date: getLocalDateStr(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)),
          start: '00:00', end: endStr, status: 'booked',
        }
      );
     } else {
      // Normal single-day
      if (startStr === endStr) {
        alert('Start and end time cannot be the same.');
        return;
      }
      newBookings.push({id: makeBookingId(),name, email, date: dateStr, start: startStr, end: endStr, status: 'booked' });
    }
  }

    // Conflict-check all
    for (let nb of newBookings) {
      if (hasConflict(nb)) {
        alert(`Conflict on ${nb.date} (${nb.start}-${nb.end}). Pick different slots.`);
        return;
      }
    }

    // Commit
    setBookings(prev => [...prev, ...newBookings]);
    setShowScheduleForm(false);
    setFormData({ name: '', email: '' });
    setSelectedDate(null);
    setSelectedEndDate(null);
    setSelectedStart(null);
    setSelectedEnd(null);
    alert(`Booked ${newBookings.length} slot(s)!`);
  };

  // Change status handlers
  const handleCheckIn = (b: Booking) =>
    setBookings(prev => prev.map(x => x.id === b.id ? { ...x, status: 'reserved' } : x));
  const handleCheckOut = (b: Booking) =>
    setBookings(prev => prev.filter(x => x.id !== b.id));

  // Check if a booking is currently active
  const isCurrent = (b: Booking) =>
    b.date === today && nowHM >= b.start && nowHM < b.end;

  // Room status banner setup
  const current = todayBookings.find(isCurrent);
  const roomStatus = current
    ? {
        status: current.status === 'reserved' ? 'occupied' : 'booked',
        color:  current.status === 'reserved' ? 'bg-red-500' : 'bg-yellow-500',
        text:   (current.status === 'reserved' ? 'OCCUPIED' : 'BOOKED'),
        booking: current
      }
    : { status:'available', color:'bg-green-500', text:'AVAILABLE', booking:null };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8">
      {/* Status Banner */}
      <div className="relative overflow-hidden">
        <div className={`${roomStatus.color} p-6 shadow-2xl relative`}>
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse"/>
          <div className="relative text-center">
            <h2 className="text-3xl font-bold text-white">
              ROOM STATUS: {roomStatus.text}
            </h2>
            {roomStatus.booking && (
              <p className="text-lg text-white/90 mt-2">
                {roomStatus.booking.name} • {roomStatus.booking.start} - {roomStatus.booking.end}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Schedule & Info */}
      <div className="flex flex-col md:flex-row items-start md:space-x-8 space-y-6">
        <div className="flex-1 border-2 border-white p-6 bg-black rounded-lg">
          <h3 className="text-2xl font-bold text-white mb-4 border-b border-white pb-2">
            Today's Schedule ({today})
          </h3>
          <div className="space-y-3">
            {todayBookings.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-2xl text-white">Room is open</p>
                <p className="text-lg text-gray-400 mt-2">No bookings today</p>
              </div>
            ) : todayBookings.map((b) => (
              <div
                key={b.id}
                className={`p-4 border rounded-lg ${
                  isCurrent(b)
                    ? 'border-blue-400 bg-blue-900/20'
                    : 'border-gray-600 bg-gray-800/30'
                }`}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center space-x-4">
                    <span className="text-xl text-white font-mono">
                      {b.start} - {b.end}:
                    </span>
                    <span className="text-xl text-white">{b.name}</span>
                    <span className={`px-2 py-1 text-sm font-medium rounded ${
                      b.status === 'reserved'
                        ? 'text-green-400 bg-green-900/40'
                        : 'text-yellow-400 bg-yellow-900/30'
                    }`}>
                      ({b.status.toUpperCase()})
                    </span>
                  </div>
                  <div className="flex space-x-2">
                    {isCurrent(b) && b.status === 'booked' && (
                      <button
                        onClick={() => handleCheckIn(b)}
                        className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded">
                        Check In
                      </button>
                    )}
                    {isCurrent(b) && b.status === 'reserved' && (
                      <button
                        onClick={() => handleCheckOut(b)}
                        className="px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded">
                        Check Out
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col space-y-4 w-full md:w-auto">
          <button
            onClick={() => setShowScheduleForm(true)}
            className="border-2 border-white px-8 py-4 text-2xl text-white bg-black hover:bg-white hover:text-black rounded-lg">
            Schedule
          </button>
          <div className="border-2 border-white p-4 bg-black text-white rounded-lg">
            <h4 className="text-lg font-bold mb-2 border-b border-white pb-1">Room Info</h4>
            <p>Capacity: 6 people</p>
            <p>Limit: 2 Hours</p>
          </div>
        </div>
      </div>

      {/* Booking Form Modal */}
      {showScheduleForm && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-zinc-900 border-2 border-white rounded-2xl p-6 w-full max-w-md mx-auto shadow-2xl">
            <h2 className="text-2xl font-extrabold text-white mb-4 border-b border-white pb-2 text-center">
              Schedule Room
            </h2>

            <label className="block text-white mb-1">Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full p-2 mb-3 bg-zinc-950 text-white border border-zinc-600 rounded"
              placeholder="Enter your name"
            />

            <label className="block text-white mb-1">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
              className="w-full p-2 mb-3	bg-zinc-950 text-white border border-zinc-600 rounded"
              placeholder="email@knox.edu"
            />

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-white mb-1">Start Date</label>
                <input
                  type="date"
                  value={selectedDate ? getLocalDateStr(selectedDate) : ''}
                  onChange={e => setSelectedDate(e.target.value ? createLocalDate(e.target.value) : null)}
                  className="w-full p-2 bg-zinc-950 text-white border border-zinc-600 rounded"
                  min={today}
                  style={{ colorScheme: 'dark' }}
                />
              </div>

              <div>
                <label className="block text-white mb-1">End Date (Optional)</label>
                <input
                  type="date"
                  value={selectedEndDate ? getLocalDateStr(selectedEndDate) : ''}
                  onChange={e => setSelectedEndDate(e.target.value ? createLocalDate(e.target.value) : null)}
                  className="w-full p-2 bg-zinc-950 text-white border border-zinc-600 rounded"
                  min={selectedDate ? getLocalDateStr(selectedDate) : today}
                  style={{ colorScheme: 'dark' }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-white mb-1">Start Time</label>
                <input
                  type="time"
                  value={selectedStart ? selectedStart.toTimeString().slice(0,5) : ''}
                  onChange={e => {
                    if (!selectedDate || !e.target.value) return setSelectedStart(null);
                    const [h, m] = e.target.value.split(':').map(Number);
                    const base = new Date(selectedDate);
                    base.setHours(h, m, 0, 0);
                    setSelectedStart(base);
                  }}
                  className="w-full p-2 bg-zinc-950 text-white border border-zinc-600 rounded"
                  style={{ colorScheme: 'dark' }}
                />
              </div>

              <div>
                <label className="block text-white mb-1">End Time</label>
                <input
                  type="time"
                  value={selectedEnd ? selectedEnd.toTimeString().slice(0,5) : ''}
                  onChange={e => {
                    if (!selectedDate || !e.target.value) return setSelectedEnd(null);
                    const [h, m] = e.target.value.split(':').map(Number);
                    const base = new Date(selectedDate);
                    base.setHours(h, m, 0, 0);
                    setSelectedEnd(base);
                  }}
                  className="w-full p-2 bg-zinc-950 text-white border border-zinc-600 rounded"
                  style={{ colorScheme: 'dark' }}
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleBook}
                className="flex-1 p-2 bg-green-700 text-white rounded hover:bg-green-600">
                Book Room
              </button>
              <button
                type="button"
                onClick={() => setShowScheduleForm(false)}
                className="flex-1 p-2 bg-red-700 text-white rounded hover:bg-red-600">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
