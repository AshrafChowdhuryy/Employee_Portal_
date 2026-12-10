import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { App } from './app';
import { Attendance } from './models/attendance/attendance.model';
import { Employee } from './models/employee.model';
import { AttendanceService } from './services/attendance';
import { EmployeeService } from './services/employee';

describe('App attendance summary', () => {
  const employees: Employee[] = [
    {
      id: 'employee-1',
      name: 'Alex Morgan',
      email: 'alex@example.com',
      designation: 'Coordinator',
      department: 'Operations',
      joiningDate: '2025-01-15',
    },
    {
      id: 'employee-2',
      name: 'Sam Lee',
      email: 'sam@example.com',
      designation: 'Analyst',
      department: 'Finance',
      joiningDate: '2025-02-01',
    },
    {
      id: 'employee-3',
      name: 'Taylor Kim',
      email: 'taylor@example.com',
      designation: 'Assistant',
      department: 'Support',
      joiningDate: '2025-03-01',
    },
  ];

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 12, 12, 0));

    const records: Attendance[] = [
      {
        id: 'attendance-1',
        employeeId: 'employee-1',
        date: '2026-11-12',
        checkIn: '09:00',
        checkOut: '',
        status: 'Present',
      },
      {
        id: 'attendance-2',
        employeeId: 'employee-2',
        date: '2026-11-12',
        checkIn: '10:15',
        checkOut: '',
        status: 'Late',
      },
      {
        id: 'attendance-3',
        employeeId: 'employee-3',
        date: '2026-11-11',
        checkIn: '09:00',
        checkOut: '',
        status: 'Present',
      },
    ];

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        {
          provide: AttendanceService,
          useValue: { getAttendance: () => records },
        },
        {
          provide: EmployeeService,
          useValue: { getEmployees: () => employees },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts checked-in and late employees as present and the rest as absent', () => {
    const app = TestBed.createComponent(App).componentInstance;

    expect(app.totalEmployees).toBe(3);
    expect(app.presentTodayCount).toBe(2);
    expect(app.absentTodayCount).toBe(1);
  });

  it('counts dashboard statistics up to their exact values after loading', () => {
    const app = TestBed.createComponent(App).componentInstance;

    vi.advanceTimersByTime(1);
    expect(app.animatedTotalEmployees()).toBe(1);
    vi.advanceTimersByTime(1);

    expect(app.animatedTotalEmployees()).toBe(app.totalEmployees);
    expect(app.animatedPresentTodayCount()).toBe(app.presentTodayCount);
    expect(app.animatedAbsentTodayCount()).toBe(app.absentTodayCount);
    expect(app.animatedActiveTasksCount()).toBe(app.activeTasksCount);
  });
});
