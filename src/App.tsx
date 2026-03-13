import { useState, useEffect } from 'react';

import RoomHeader from './RoomHeader';
import Timeclock from './Timeclock';
import 'react-datepicker/dist/react-datepicker.css';


export default function App() {
  const [currentTime, setCurrentTime] = useState(
    new Date().toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    })
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
      }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-purple-900 text-white py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <RoomHeader currentTime={currentTime} />
        <Timeclock />
      </div>
    </div>
  );
}