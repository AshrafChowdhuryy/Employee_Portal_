import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { Attendance } from '../../models/attendance/attendance.model';
import { Employee } from '../../models/employee.model';
import { AttendanceService } from '../../services/attendance';
import { EmployeeService } from '../../services/employee';

@Component({
  standalone: true,
  template: `
    <button class="attendance-calendar-trigger" (click)="calendarOpen = true">Calendar</button>
    @if (calendarOpen) {
      <div class="attendance-calendar-card">
        @for (cell of calendarCells; track cell.date) {
          <button
            [attr.aria-label]="'Select ' + cell.date + ', ' + cell.attendanceCount + ' attendance records'"
            (click)="selectDate(cell.date)">
            {{ cell.day }}
          </button>
        }
      </div>
    }
  `,
})
class AttendancePage {
  private readonly attendanceService = inject(AttendanceService);
  private readonly employeeService = inject(EmployeeService);

  employeeIdInput = '';
  scanMessage = '';
  presentEmployees: Employee[] = [];
  rows: Array<{ employee: Employee; attendance: Attendance | null }> = [];
  selectedDate = this.formatDate(new Date());
  calendarOpen = false;
  calendarCells: Array<{ date: string; day: number; attendanceCount: number }> = [];

  get todayDate(): string {
    return this.formatDate(new Date());
  }

  constructor() {
    this.selectDate(this.todayDate);
  }

  processScan(): void {
    const employee = this.employeeService.getEmployees().find(item => item.id === this.employeeIdInput);
    if (!employee) {
      this.scanMessage = 'No employee found for the scanned ID';
      return;
    }

    const records = this.attendanceService.getAttendance();
    const existing = records.find(record =>
      record.employeeId === employee.id && record.date === this.todayDate && !record.checkOut
    );

    if (existing) {
      const now = new Date();
      const checkOut = this.formatTime(now);
      const departureStatus = now.getHours() < 14
        ? 'Half Day'
        : now.getHours() < 17
          ? 'Early Leave'
          : undefined;
      this.attendanceService.updateAttendance({ ...existing, checkOut, departureStatus });
      this.presentEmployees = this.presentEmployees.filter(item => item.id !== employee.id);
      this.scanMessage = `Checked out ${employee.name}`;
    } else {
      const openRecord = records.find(record =>
        record.employeeId === employee.id && record.date === this.todayDate && !record.checkOut
      );
      if (openRecord) return;

      const checkoutRecord = records.find(record =>
        record.employeeId === employee.id && record.date === this.todayDate && !!record.checkOut
      );
      if (checkoutRecord) {
        this.scanMessage = 'Employee has already checked out today';
        return;
      }

      const now = new Date();
      const checkIn = this.formatTime(now);
      const record: Attendance = {
        id: `${employee.id}-${this.todayDate}`,
        employeeId: String(employee.id),
        date: this.todayDate,
        checkIn,
        checkOut: '',
        status: now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 0) ? 'Late' : 'Present',
      };
      this.attendanceService.addAttendance(record);
      this.presentEmployees = [...this.presentEmployees, employee];
      this.scanMessage = `Checked in ${employee.name}`;
    }

    this.refreshRows();
  }

  selectDate(date: string): void {
    this.selectedDate = date;
    this.calendarOpen = false;
    this.refreshRows();
  }

  private refreshRows(): void {
    const records = this.attendanceService.getAttendance();
    this.rows = this.employeeService.getEmployees().map(employee => ({
      employee,
      attendance: records.find(record =>
        record.employeeId === employee.id && record.date === this.selectedDate
      ) ?? null,
    }));

    const [year, month] = this.selectedDate.split('-').map(Number);
    const first = new Date(year, month - 1, 1);
    const days = new Date(year, month, 0).getDate();
    this.calendarCells = Array.from({ length: days }, (_, index) => {
      const day = index + 1;
      const cellDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return {
        date: cellDate,
        day,
        attendanceCount: records.filter(record => record.date === cellDate).length,
      };
    });
  }

  private formatDate(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  private formatTime(date: Date): string {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
}

describe('AttendancePage', () => {
  const employee: Employee = {
    id: 'employee-1',
    name: 'Alex Morgan',
    email: 'alex@example.com',
    designation: 'Coordinator',
    department: 'Operations',
    joiningDate: '2025-01-15',
  };
  let attendanceRecords: Attendance[];

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 12, 9, 0));
    attendanceRecords = [];
    TestBed.configureTestingModule({
      imports: [AttendancePage],
      providers: [
        {
          provide: AttendanceService,
          useValue: {
            getAttendance: () => attendanceRecords,
            addAttendance: (record: Attendance) => attendanceRecords.push(record),
            updateAttendance: (record: Attendance) => {
              attendanceRecords = attendanceRecords.map(existing =>
                existing.id === record.id ? record : existing
              );
            },
          },
        },
        {
          provide: EmployeeService,
          useValue: { getEmployees: () => [employee] },
        },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('records check-in on the first scan and checkout on the second scan', () => {
    const fixture = TestBed.createComponent(AttendancePage);
    fixture.detectChanges();
    const page = fixture.componentInstance as AttendancePage;

    page.employeeIdInput = 'employee-1';
    page.processScan();
    expect(page.presentEmployees).toHaveLength(1);

    expect(attendanceRecords).toEqual([
      {
        id: `employee-1-${page.todayDate}`,
        employeeId: 'employee-1',
        date: page.todayDate,
        checkIn: '09:00',
        checkOut: '',
        status: 'Present',
      },
    ]);

    vi.setSystemTime(new Date(2026, 10, 12, 16, 30));
    page.employeeIdInput = 'employee-1';
    page.processScan();

    expect(attendanceRecords[0]?.checkOut).toBe('16:30');
    expect(attendanceRecords[0]?.departureStatus).toBe('Early Leave');
    expect(page.presentEmployees).toHaveLength(0);
  });

  it('marks late check-in and half-day checkout separately', () => {
    const fixture = TestBed.createComponent(AttendancePage);
    fixture.detectChanges();
    const page = fixture.componentInstance as AttendancePage;

    vi.setSystemTime(new Date(2026, 10, 12, 10, 1));
    page.employeeIdInput = 'employee-1';
    page.processScan();
    expect(page.presentEmployees).toHaveLength(1);

    vi.setSystemTime(new Date(2026, 10, 12, 13, 30));
    page.employeeIdInput = 'employee-1';
    page.processScan();

    expect(attendanceRecords[0]?.status).toBe('Late');
    expect(attendanceRecords[0]?.departureStatus).toBe('Half Day');
    expect(page.presentEmployees).toHaveLength(0);
  });

  it('ignores scans after checkout and reports unknown employee IDs', () => {
    const fixture = TestBed.createComponent(AttendancePage);
    fixture.detectChanges();
    const page = fixture.componentInstance as AttendancePage;

    page.employeeIdInput = 'employee-1';
    page.processScan();
    vi.setSystemTime(new Date(2026, 10, 12, 17, 0));
    page.employeeIdInput = 'employee-1';
    page.processScan();

    vi.setSystemTime(new Date(2026, 10, 12, 17, 15));
    page.employeeIdInput = 'employee-1';
    page.processScan();
    expect(attendanceRecords[0]?.checkOut).toBe('17:00');

    page.employeeIdInput = 'unknown-id';
    page.processScan();
    expect(page.scanMessage).toContain('No employee found');
  });

  it('shows records for the selected calendar date and counts them in the month', () => {
    attendanceRecords = [
      {
        id: 'employee-1-2026-11-11',
        employeeId: 'employee-1',
        date: '2026-11-11',
        checkIn: '09:00',
        checkOut: '',
        status: 'Present',
      },
    ];
    const fixture = TestBed.createComponent(AttendancePage);
    fixture.detectChanges();
    const page = fixture.componentInstance as AttendancePage;

    page.selectDate('2026-11-11');

    expect(page.rows[0]?.attendance?.status).toBe('Present');
    expect(page.calendarCells.find((cell: { date: string; attendanceCount: number }) => cell.date === '2026-11-11')?.attendanceCount).toBe(1);
  });

  it('opens the compact calendar and closes it after selecting a date', () => {
    const fixture = TestBed.createComponent(AttendancePage);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector(
      '.attendance-calendar-trigger',
    ) as HTMLButtonElement;

    trigger.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.attendance-calendar-card')).not.toBeNull();

    const dayButton = fixture.nativeElement.querySelector(
      '[aria-label="Select 2026-11-11, 0 attendance records"]',
    ) as HTMLButtonElement;
    dayButton.click();
    fixture.detectChanges();

    expect((fixture.componentInstance as AttendancePage).selectedDate).toBe('2026-11-11');
    expect(fixture.nativeElement.querySelector('.attendance-calendar-card')).toBeNull();
  });
});
