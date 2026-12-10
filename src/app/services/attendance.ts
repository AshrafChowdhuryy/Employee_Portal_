
import { Injectable } from '@angular/core';
import { Attendance } from '../models/attendance/attendance.model';

@Injectable({
  providedIn: 'root'
})
export class AttendanceService {

  private readonly storageKey = 'attendance';

  private attendanceRecords: Attendance[] = [];

  constructor() {
    this.loadAttendance();
  }

  // Load attendance from localStorage
  private loadAttendance(): void {
    const savedData = localStorage.getItem(this.storageKey);

    if (savedData) {
      try {
        this.attendanceRecords = JSON.parse(savedData) as Attendance[];
      } catch {
        this.attendanceRecords = [];
      }
    }
  }

  // Save attendance to localStorage
  private saveAttendance(): void {
    localStorage.setItem(
      this.storageKey,
      JSON.stringify(this.attendanceRecords)
    );
  }

  // Get all attendance records
  getAttendance(): Attendance[] {
    return [...this.attendanceRecords];
  }

  // Add attendance
  addAttendance(record: Attendance): void {
    this.attendanceRecords.push(record);
    this.saveAttendance();
  }

  // Update attendance
  updateAttendance(updatedRecord: Attendance): void {
    this.attendanceRecords = this.attendanceRecords.map(record =>
      record.id === updatedRecord.id ? updatedRecord : record
    );

    this.saveAttendance();
  }

  // Delete attendance
  deleteAttendance(id: string): void {
    this.attendanceRecords = this.attendanceRecords.filter(
      record => record.id !== id
    );

    this.saveAttendance();
  }
}
