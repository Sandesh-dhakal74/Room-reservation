interface RoomHeaderProps {
  currentTime: string;
}

export default function RoomHeader({ currentTime }: RoomHeaderProps) {
  return (
    <div className="text-center mb-8 bg-black text-white">
      <h1 className="text-4xl font-extrabold text-white mb-2">
        Room A103 – Study Room
      </h1>
      <p className="text-3xl text-white">{currentTime}</p>
    </div>
  );
}
