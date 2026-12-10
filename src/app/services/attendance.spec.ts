import { TestBed } from '@angular/core/testing';
import { Attendance } from '../models/attendance/attendance.model';
import { AttendanceService } from './attendance';

describe('AttendanceService', () => {
  let service: AttendanceService;
  const record: Attendance = {
    id: 'attendance-1',
    employeeId: 'employee-1',
    date: '2026-11-12',
    checkIn: '09:00',
    checkOut: '17:00',
    status: 'Present',
  };

  beforeEach(() => {
    localStorage.removeItem('attendance');
    TestBed.configureTestingModule({});
    service = TestBed.inject(AttendanceService);
  });

  afterEach(() => {
    localStorage.removeItem('attendance');
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('adds attendance records and persists them', () => {
    service.addAttendance(record);

    expect(service.getAttendance()).toEqual([record]);
    expect(JSON.parse(localStorage.getItem('attendance') ?? '[]')).toEqual([record]);
  });

  it('updates the matching attendance record', () => {
    service.addAttendance(record);
    const updatedRecord: Attendance = { ...record, status: 'Late' };

    service.updateAttendance(updatedRecord);

    expect(service.getAttendance()).toEqual([updatedRecord]);
  });

  it('deletes the attendance record with the matching id', () => {
    service.addAttendance(record);

    service.deleteAttendance(record.id);

    expect(service.getAttendance()).toEqual([]);
    expect(JSON.parse(localStorage.getItem('attendance') ?? '[]')).toEqual([]);
  });
});