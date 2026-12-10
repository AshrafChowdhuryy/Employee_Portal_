export type AttendanceDepartureStatus = 'Early Leave' | 'Half Day' | 'On Time';

export interface Attendance {
  id: string;
  employeeId: string;
  date: string;
  checkIn: string;
  checkOut: string;
  status: 'Present' | 'Absent' | 'Late' | 'Half Day';
  departureStatus?: AttendanceDepartureStatus;
}