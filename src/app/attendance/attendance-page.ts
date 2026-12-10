import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';

import { Attendance } from '../models/attendance/attendance.model';
import { Employee } from '../models/employee.model';
import { AttendanceService } from '../services/attendance';
import { EmployeeService } from '../services/employee';
import { NotificationService } from '../services/notification';

interface AttendanceRow {
  employee: Employee;
  attendance: Attendance | null;
}

interface AttendanceCalendarCell {
  date: string | null;
  day: number | null;
  attendanceCount: number;
}

@Component({
  selector: 'app-attendance-page',
  imports: [CommonModule],
  templateUrl: './attendance-page.html',
  styleUrl: './attendance-page.css',
})
export class AttendancePage implements OnInit {
  @ViewChild('employeeIdField') private employeeIdInputElement?: ElementRef<HTMLInputElement>;

  readonly todayDate = this.getLocalDate();
  readonly weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  selectedDate = this.todayDate;
  calendarMonth = this.getFirstDayOfMonth(new Date());
  isCalendarOpen = false;
  employeeIdInput = '';
  rows: AttendanceRow[] = [];
  lastScannedEmployee: Employee | null = null;
  lastScanAction = '';
  scanMessage = '';
  scanMessageType: 'success' | 'error' | 'info' = 'success';

  constructor(
    private readonly attendanceService: AttendanceService,
    private readonly employeeService: EmployeeService,
    private readonly notificationService: NotificationService,
  ) {}

  get presentEmployees(): AttendanceRow[] {
    const presentRecords = this.attendanceService.getAttendance().filter(
      record =>
        record.date === this.todayDate &&
        Boolean(record.checkIn) &&
        !record.checkOut,
    );

    return this.employeeService.getEmployees().flatMap(employee => {
      const attendance = presentRecords.find(
        record =>
          record.employeeId.trim().toLowerCase() === String(employee.id).trim().toLowerCase(),
      );

      return attendance ? [{ employee, attendance }] : [];
    });
  }

  getWorkingDuration(attendance: Attendance | null): string {
    if (!attendance?.checkIn) {
      return '—';
    }
    if (!attendance.checkOut) {
      return 'In progress';
    }

    const checkInMinutes = this.toMinutes(attendance.checkIn);
    const checkOutMinutes = this.toMinutes(attendance.checkOut);
    if (checkInMinutes === null || checkOutMinutes === null || checkOutMinutes < checkInMinutes) {
      return '—';
    }

    const durationMinutes = checkOutMinutes - checkInMinutes;
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    return `${hours}h ${minutes}m`;
  }

  get calendarMonthTitle(): string {
    return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' })
      .format(this.calendarMonth);
  }

  get calendarCells(): AttendanceCalendarCell[] {
    const year = this.calendarMonth.getFullYear();
    const month = this.calendarMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    const attendanceCounts = new Map<string, number>();

    for (const record of this.attendanceService.getAttendance()) {
      if (record.date.startsWith(monthPrefix)) {
        attendanceCounts.set(record.date, (attendanceCounts.get(record.date) ?? 0) + 1);
      }
    }

    return Array.from({ length: cellCount }, (_, index) => {
      const day = index - firstWeekday + 1;
      if (day < 1 || day > daysInMonth) {
        return { date: null, day: null, attendanceCount: 0 };
      }

      const date = this.getLocalDate(new Date(year, month, day));
      return {
        date,
        day,
        attendanceCount: attendanceCounts.get(date) ?? 0,
      };
    });
  }

  ngOnInit(): void {
    this.loadRows();
  }

  onIdInput(event: Event): void {
    this.employeeIdInput = (event.target as HTMLInputElement).value;
  }

  onScanSubmit(event: Event): void {
    event.preventDefault();
    this.processScan();
  }

  selectDate(date: string): void {
    this.selectedDate = date;
    this.isCalendarOpen = false;
    this.loadRows();
  }

  toggleCalendar(): void {
    this.isCalendarOpen = !this.isCalendarOpen;
  }

  showPreviousMonth(): void {
    this.calendarMonth = new Date(
      this.calendarMonth.getFullYear(),
      this.calendarMonth.getMonth() - 1,
      1,
    );
  }

  showNextMonth(): void {
    this.calendarMonth = new Date(
      this.calendarMonth.getFullYear(),
      this.calendarMonth.getMonth() + 1,
      1,
    );
  }

  showToday(): void {
    this.selectedDate = this.todayDate;
    this.calendarMonth = this.getFirstDayOfMonth(new Date());
    this.isCalendarOpen = false;
    this.loadRows();
  }

  processScan(): void {
    if (this.selectedDate !== this.todayDate) {
      this.scanMessage = 'Select today on the calendar to record attendance scans.';
      this.scanMessageType = 'info';
      return;
    }

    const employeeId = this.employeeIdInput.trim().toLowerCase();
    if (!employeeId) {
      return;
    }

    const employee = this.employeeService.getEmployees().find(
      candidate => String(candidate.id).trim().toLowerCase() === employeeId,
    );

    if (!employee) {
      this.lastScannedEmployee = null;
      this.lastScanAction = '';
      this.scanMessage = `No employee found with ID "${this.employeeIdInput.trim()}".`;
      this.scanMessageType = 'error';
      this.clearScanInput();
      return;
    }

    this.lastScannedEmployee = employee;
    const now = new Date();
    const date = this.getLocalDate(now);
    const time = this.getLocalTime(now);
    const existingAttendance = this.attendanceService.getAttendance().find(
      record =>
        record.date === date &&
        record.employeeId.trim().toLowerCase() === String(employee.id).trim().toLowerCase(),
    );

    if (existingAttendance?.checkOut) {
      this.lastScanAction = 'Already checked out';
      this.scanMessage = `${employee.name} already checked out at ${existingAttendance.checkOut}. Further scans are ignored.`;
      this.scanMessageType = 'info';
      this.clearScanInput();
      return;
    }

    if (existingAttendance) {
      const attendance: Attendance = {
        ...existingAttendance,
        checkOut: time,
        departureStatus: this.getDepartureStatus(now),
      };
      this.attendanceService.updateAttendance(attendance);
      this.notificationService.addNotification(
        'attendance',
        'Attendance updated',
        `${employee.name} checked out at ${time}.`,
      );
      this.lastScanAction = `Check-out recorded at ${time}`;
      this.scanMessage = `${employee.name} checked out. ${attendance.departureStatus}.`;
      this.scanMessageType = 'success';
    } else {
      const status = this.isLateCheckIn(now) ? 'Late' : 'Present';
      const attendance: Attendance = {
        id: `${employee.id}-${date}`,
        employeeId: String(employee.id),
        date,
        checkIn: time,
        checkOut: '',
        status,
      };
      this.attendanceService.addAttendance(attendance);
      this.notificationService.addNotification(
        'attendance',
        'Attendance recorded',
        `${employee.name} checked in. Status: ${status}.`,
      );
      this.lastScanAction = `Check-in recorded at ${time}`;
      this.scanMessage = `${employee.name} checked in. Status: ${status}.`;
      this.scanMessageType = 'success';
    }

    this.loadRows();
    this.clearScanInput();
  }

  private loadRows(): void {
    const dailyAttendance = this.attendanceService
      .getAttendance()
      .filter(record => record.date === this.selectedDate);

    this.rows = this.employeeService.getEmployees().map(employee => {
      const attendance = dailyAttendance.find(
        record =>
          record.employeeId.trim().toLowerCase() === String(employee.id).trim().toLowerCase(),
      ) ?? null;

      return { employee, attendance };
    });
  }

  private isLateCheckIn(date: Date): boolean {
    return date.getHours() > 10 ||
      (date.getHours() === 10 &&
        (date.getMinutes() > 0 || date.getSeconds() > 0 || date.getMilliseconds() > 0));
  }

  private getDepartureStatus(date: Date): NonNullable<Attendance['departureStatus']> {
    if (date.getHours() < 14) {
      return 'Half Day';
    }
    if (date.getHours() < 17) {
      return 'Early Leave';
    }
    return 'On Time';
  }

  private getLocalDate(date: Date = new Date()): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private getFirstDayOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  private getLocalTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${hours}:${minutes}`;
  }

  private toMinutes(time: string): number | null {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
    if (!match) {
      return null;
    }

    return Number(match[1]) * 60 + Number(match[2]);
  }

  private clearScanInput(): void {
    this.employeeIdInput = '';
    this.employeeIdInputElement?.nativeElement.focus();
  }
}
