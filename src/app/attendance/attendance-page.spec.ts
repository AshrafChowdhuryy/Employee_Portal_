import { TestBed } from '@angular/core/testing';
import { AttendancePage } from './attendance-page';
import { AttendanceService } from '../services/attendance';
import { EmployeeService } from '../services/employee';

describe('AttendancePage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AttendancePage],
      providers: [
        { provide: AttendanceService, useValue: { getAttendance: () => [] } },
        { provide: EmployeeService, useValue: { getEmployees: () => [] } },
      ],
    }).compileComponents();
  });

  it('calculates work duration from check-in and check-out times', () => {
    const page = TestBed.createComponent(AttendancePage).componentInstance;

    expect(page.getWorkingDuration({
      id: 'attendance-1',
      employeeId: 'employee-1',
      date: '2026-11-24',
      checkIn: '09:15',
      checkOut: '17:45',
      status: 'Present',
    })).toBe('8h 30m');
  });

  it('shows progress for an open attendance and avoids invalid durations', () => {
    const page = TestBed.createComponent(AttendancePage).componentInstance;

    expect(page.getWorkingDuration({
      id: 'attendance-1',
      employeeId: 'employee-1',
      date: '2026-11-24',
      checkIn: '09:15',
      checkOut: '',
      status: 'Present',
    })).toBe('In progress');
    expect(page.getWorkingDuration(null)).toBe('—');
    expect(page.getWorkingDuration({
      id: 'attendance-2',
      employeeId: 'employee-1',
      date: '2026-11-24',
      checkIn: '18:00',
      checkOut: '09:00',
      status: 'Present',
    })).toBe('—');
  });
});
