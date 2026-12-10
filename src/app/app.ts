
import { DatePipe } from '@angular/common';
import { Component, ElementRef, HostListener, signal, ViewChild } from '@angular/core';
import { AttendancePage } from './attendance/attendance-page';
import { AdminProfile } from './admin-profile/admin-profile';
import { EmployeeForm } from './employees/employee-form/employee-form';
import { EmployeeList } from './employees/employee-list/employee-list';
import { HelpCenter } from './help-center/help-center';
import { Employee } from './models/employee.model';
import { Task } from './models/task.model';
import { AttendanceService } from './services/attendance';
import { EmployeeService } from './services/employee';
import { NotificationService, PortalNotification } from './services/notification';
import { TaskService } from './services/task';
import { TaskPage } from './tasks/task-page';

@Component({
  imports: [AdminProfile, AttendancePage, DatePipe, EmployeeForm, EmployeeList, HelpCenter, TaskPage],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  @ViewChild('employeeSearch') private employeeSearch?: ElementRef<HTMLInputElement>;
  @ViewChild(EmployeeList) private employeeList?: EmployeeList;
  private dashboardLoadingTimer: ReturnType<typeof setTimeout> | null = null;
  private dashboardCountTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly attendanceService: AttendanceService,
    private readonly employeeService: EmployeeService,
    private readonly notificationService: NotificationService,
    private readonly taskService: TaskService,
  ) {
    this.startDashboardLoading();
  }

  protected readonly title = signal('employee-portal');
  dashboardLoading = signal(true);
  animatedTotalEmployees = signal(0);
  animatedPresentTodayCount = signal(0);
  animatedAbsentTodayCount = signal(0);
  animatedActiveTasksCount = signal(0);

  get totalEmployees(): number {
    return this.employeeService.getEmployees().length;
  }

  get presentTodayCount(): number {
    const checkedInEmployeeIds = new Set(
      this.attendanceService
        .getAttendance()
        .filter(
          attendance =>
            attendance.date === this.getLocalDate() &&
            Boolean(attendance.checkIn) &&
            attendance.status !== 'Absent',
        )
        .map(attendance => attendance.employeeId.trim().toLowerCase()),
    );

    return this.employeeService.getEmployees().filter(employee =>
      checkedInEmployeeIds.has(String(employee.id).trim().toLowerCase()),
    ).length;
  }

  get absentTodayCount(): number {
    return Math.max(0, this.totalEmployees - this.presentTodayCount);
  }

  get attendanceStatusCounts(): Array<{
    label: string;
    count: number;
    className: 'attendance-intime' | 'attendance-late' | 'attendance-early-leave';
  }> {
    const inTimeEmployeeIds = new Set<string>();
    const lateEmployeeIds = new Set<string>();
    const earlyLeaveEmployeeIds = new Set<string>();
    const employeeIds = new Set(
      this.employeeService.getEmployees().map(employee => String(employee.id).trim().toLowerCase()),
    );
    for (const attendance of this.attendanceService.getAttendance()) {
      if (attendance.date !== this.getLocalDate()) {
        continue;
      }

      const employeeId = attendance.employeeId.trim().toLowerCase();
      if (!employeeIds.has(employeeId)) {
        continue;
      }

      if (attendance.checkIn && attendance.status !== 'Absent') {
        if (this.isInTime(attendance.checkIn)) {
          inTimeEmployeeIds.add(employeeId);
        } else {
          lateEmployeeIds.add(employeeId);
        }
      }

      if (attendance.checkOut && this.isBeforeSixPm(attendance.checkOut)) {
        earlyLeaveEmployeeIds.add(employeeId);
      }
    }

    for (const employeeId of inTimeEmployeeIds) {
      lateEmployeeIds.delete(employeeId);
    }

    const inTimeCount = inTimeEmployeeIds.size;
    const lateCount = lateEmployeeIds.size;
    return [
      { label: 'In Time', count: inTimeCount, className: 'attendance-intime' },
      { label: 'Late', count: lateCount, className: 'attendance-late' },
      {
        label: 'Early Leave',
        count: earlyLeaveEmployeeIds.size,
        className: 'attendance-early-leave',
      },
    ];
  }

  get attendanceOverviewGradient(): string {
    const counts = this.attendanceStatusCounts;
    return this.createOverviewGradient(
      counts.map(status => status.count),
      ['#39b68b', '#f0b65b', '#ef6464'],
    );
  }

  get attendanceStatusCountTotal(): number {
    return this.attendanceStatusCounts.reduce((sum, status) => sum + status.count, 0);
  }

  get activeTasksCount(): number {
    return this.taskService.getTasks().filter(task => task.status === 'In Progress').length;
  }

  get totalTasksCount(): number {
    return this.taskService.getTasks().length;
  }

  get taskStatusCounts(): Array<{
    label: string;
    count: number;
    className: 'task-pending' | 'task-progress' | 'task-completed';
  }> {
    const tasks = this.taskService.getTasks();
    return [
      {
        label: 'Pending',
        count: tasks.filter(task => task.status === 'Pending').length,
        className: 'task-pending',
      },
      {
        label: 'In Progress',
        count: tasks.filter(task => task.status === 'In Progress').length,
        className: 'task-progress',
      },
      {
        label: 'Completed',
        count: tasks.filter(task => task.status === 'Completed').length,
        className: 'task-completed',
      },
    ];
  }

  get taskOverviewGradient(): string {
    const counts = this.taskStatusCounts;
    return this.createOverviewGradient(
      counts.map(status => status.count),
      ['#f0b65b', '#648be8', '#39b68b'],
    );
  }

  get recentTasks(): Task[] {
    return this.taskService.getTasks().slice(0, 4);
  }

  private getLocalDate(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private isInTime(checkIn: string): boolean {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(checkIn);
    if (!match) {
      return false;
    }

    return Number(match[1]) * 60 + Number(match[2]) <= 10 * 60;
  }

  private isBeforeSixPm(checkOut: string): boolean {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(checkOut);
    if (!match) {
      return false;
    }

    return Number(match[1]) * 60 + Number(match[2]) < 18 * 60;
  }

  private createOverviewGradient(counts: number[], colors: string[]): string {
    const total = counts.reduce((sum, count) => sum + count, 0);
    if (total === 0) {
      return 'conic-gradient(#e9edf4 0deg 360deg)';
    }

    let startAngle = 0;
    const segments = counts.map((count, index) => {
      const endAngle = startAngle + (count / total) * 360;
      const segment = `${colors[index]} ${startAngle}deg ${endAngle}deg`;
      startAngle = endAngle;
      return segment;
    });

    return `conic-gradient(${segments.join(', ')})`;
  }

  // Main page selection
  selectedPage = signal<
    | 'dashboard'
    | 'employees'
    | 'attendance'
    | 'tasks'
    | 'assign-task'
    | 'edit-task'
    | 'help'
    | 'admin-profile'
  >('dashboard');
  taskBeingEdited = signal<Task | null>(null);
  sidebarCollapsed = signal(false);

  // Employee subpage selection
  employeeView = signal<'add' | 'list'>('list');
  employeeToEdit = signal<Employee | null>(null);
  searchText = signal('');
  notificationsOpen = false;

  get notifications(): PortalNotification[] {
    return this.notificationService.getNotifications();
  }

  get unreadNotificationCount(): number {
    return this.notificationService.getUnreadCount();
  }

  toggleNotifications(): void {
    this.notificationsOpen = !this.notificationsOpen;
  }

  markNotificationAsRead(notification: PortalNotification): void {
    this.notificationService.markAsRead(notification.id);
  }

  markAllNotificationsAsRead(): void {
    this.notificationService.markAllAsRead();
  }

  // Open Dashboard
  showDashboard(): void {
    this.selectedPage.set('dashboard');
    this.startDashboardLoading();
  }

  // Open Employee section
  showEmployees(): void {
    this.selectedPage.set('employees');
    this.employeeView.set('list');
  }

  showAttendance(): void {
    this.selectedPage.set('attendance');
  }

  showTasks(): void {
    this.taskBeingEdited.set(null);
    this.selectedPage.set('tasks');
  }

  showTaskEdit(task: Task): void {
    if (task.status === 'Completed') {
      return;
    }

    this.taskBeingEdited.set(task);
    this.selectedPage.set('edit-task');
  }

  showTaskAssignment(): void {
    this.selectedPage.set('assign-task');
  }

  showHelpCenter(): void {
    this.selectedPage.set('help');
  }

  showAdminProfile(): void {
    this.selectedPage.set('admin-profile');
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update(collapsed => !collapsed);
  }

  private startDashboardLoading(): void {
    if (this.dashboardLoadingTimer !== null) {
      clearTimeout(this.dashboardLoadingTimer);
    }
    if (this.dashboardCountTimer !== null) {
      clearInterval(this.dashboardCountTimer);
      this.dashboardCountTimer = null;
    }

    this.dashboardLoading.set(true);
    this.animatedTotalEmployees.set(0);
    this.animatedPresentTodayCount.set(0);
    this.animatedAbsentTodayCount.set(0);
    this.animatedActiveTasksCount.set(0);
    this.dashboardLoadingTimer = setTimeout(() => {
      this.dashboardLoading.set(false);
      this.dashboardLoadingTimer = null;
      this.startDashboardCountUp();
    }, 250);
  }

  private startDashboardCountUp(): void {
    const targets = [
      this.totalEmployees,
      this.presentTodayCount,
      this.absentTodayCount,
      this.activeTasksCount,
    ];
    const starts = targets.map(target => target > 0 ? 1 : 0);
    const counters = [
      this.animatedTotalEmployees,
      this.animatedPresentTodayCount,
      this.animatedAbsentTodayCount,
      this.animatedActiveTasksCount,
    ];

    counters.forEach((counter, index) => counter.set(starts[index]));
    const startedAt = Date.now();
    const duration = 1000;

    this.dashboardCountTimer = setInterval(() => {
      const progress = Math.min((Date.now() - startedAt) / duration, 1);
      counters.forEach((counter, index) => {
        counter.set(Math.round(starts[index] + (targets[index] - starts[index]) * progress));
      });

      if (progress === 1 && this.dashboardCountTimer !== null) {
        clearInterval(this.dashboardCountTimer);
        this.dashboardCountTimer = null;
      }
    }, 30);
  }

  // Open Employee Add page
  showEmployeeAdd(): void {
    this.employeeToEdit.set(null);
    this.employeeView.set('add');
  }

  editEmployee(employee: Employee): void {
    this.employeeToEdit.set(employee);
    this.employeeView.set('add');
  }

  // Open Employee List page
  showEmployeeList(): void {
    this.employeeView.set('list');
  }

  goBack(): void {
    this.showEmployeeList();
  }

  // Return to Employee List after adding
  onEmployeeAdded(): void {
    this.employeeToEdit.set(null);
    this.employeeView.set('list');
  }

  onSearch(event: Event): void {
    this.searchText.set((event.target as HTMLInputElement).value);
  }

  onSearchTextChange(searchText: string): void {
    this.searchText.set(searchText);
  }

  @HostListener('document:keydown', ['$event'])
  onGlobalKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (this.selectedPage() === 'employees' && this.employeeView() === 'list') {
        this.employeeList?.focusSearch();
      } else {
        this.employeeSearch?.nativeElement.focus();
      }
    }
  }
}
