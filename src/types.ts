export interface User {
  id: string;
  email: string;
  displayName: string;
}

export interface Room {
  id: string;
  name: string;
  capacity: number;
  location: string;
}

export interface Booking {
  id: string;
  roomId: string;
  startAt: string;
  endAt: string;
  title: string;
  status: "active" | "cancelled";
  bookerName: string;
  isMine: boolean;
}

export interface MyBooking {
  id: string;
  roomId: string;
  roomName: string;
  roomLocation: string;
  startAt: string;
  endAt: string;
  title: string;
  status: "active" | "cancelled";
  createdAt: string;
  cancelledAt: string | null;
}

