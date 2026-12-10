import { TestBed } from '@angular/core/testing';
import { AttendanceService } from './services/attendance';
import { EmployeeService } from './services/employee';
import { Task } from './models/task.model';
import { NotificationService } from './services/notification';
import { TaskService } from './services/task';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    localStorage.removeItem('notifications');
    localStorage.removeItem('attendance');
    localStorage.removeItem('employees');
    localStorage.removeItem('tasks');
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Dashboard');
  });

  it('opens a dedicated task assignment page from the sidebar', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const assignTaskLink = fixture.nativeElement.querySelector(
      '[aria-label="Assign Task"]',
    ) as HTMLAnchorElement;

    assignTaskLink.click();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.task-form-card h2')?.textContent).toContain('Assign a task');
    expect(compiled.querySelector('.task-list-panel')).toBeNull();
  });

  it('opens task editing on its own page and returns to the task list', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const task: Task = {
      id: 'task-1',
      title: 'Prepare report',
      description: '',
      assigneeId: '',
      dueDate: '',
      priority: 'Medium',
      status: 'Pending',
    };

    fixture.componentInstance.showTaskEdit(task);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Edit Task');
    expect(compiled.querySelector('.task-list-panel')).toBeNull();

    (compiled.querySelector('.topbar-back-button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.selectedPage()).toBe('tasks');
  });

  it('opens the Help and Support page from the sidebar card', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    (fixture.nativeElement.querySelector('[aria-label="Open Help and Support"]') as HTMLButtonElement)
      .click();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.help-center-heading h1')?.textContent)
      .toContain('Help & Support');
    expect(compiled.querySelectorAll('.help-guide-card')).toHaveLength(5);
    expect(fixture.componentInstance.selectedPage()).toBe('help');
  });

  it('opens the admin profile page from the sidebar profile', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    (fixture.nativeElement.querySelector('[aria-label="View Admin User profile"]') as HTMLButtonElement)
      .click();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.admin-profile-heading h1')?.textContent)
      .toContain('Administrator Profile');
    expect(compiled.querySelector('.admin-role-badge')?.textContent).toContain('Administrator');
    expect(fixture.componentInstance.selectedPage()).toBe('admin-profile');
  });

  it('shows unread notifications and marks an opened notification as read', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const notificationService = TestBed.inject(NotificationService);
    notificationService.addNotification('task', 'Task assigned', 'A report was assigned.');
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.icon-button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.notification-item strong')?.textContent)
      .toContain('Task assigned');
    expect(fixture.nativeElement.querySelector('.notification-badge')?.textContent?.trim())
      .toBe('1');

    (fixture.nativeElement.querySelector('.notification-item') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(notificationService.getUnreadCount()).toBe(0);
    expect(fixture.nativeElement.querySelector('.notification-badge')).toBeNull();
  });

  it('shows attendance and task status counts in the dashboard overviews', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const employees = TestBed.inject(EmployeeService);
    const attendance = TestBed.inject(AttendanceService);
    const tasks = TestBed.inject(TaskService);
    const today = new Date();
    const todayDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    employees.addEmployee({
      id: 'E001',
      name: 'Alex Morgan',
      email: 'alex@example.com',
      designation: 'Coordinator',
      department: 'Operations',
      joiningDate: '2025-01-15',
    });
    employees.addEmployee({
      id: 'E002',
      name: 'Jamie Lee',
      email: 'jamie@example.com',
      designation: 'Analyst',
      department: 'Finance',
      joiningDate: '2025-02-01',
    });
    employees.addEmployee({
      id: 'E003',
      name: 'Taylor Kim',
      email: 'taylor@example.com',
      designation: 'Assistant',
      department: 'Support',
      joiningDate: '2025-03-01',
    });
    attendance.addAttendance({
      id: 'E001-today',
      employeeId: 'E001',
      date: todayDate,
      checkIn: '10:00',
      checkOut: '',
      status: 'Present',
    });
    attendance.addAttendance({
      id: 'E002-today',
      employeeId: 'E002',
      date: todayDate,
      checkIn: '10:10',
      checkOut: '',
      status: 'Late',
    });
    attendance.addAttendance({
      id: 'E003-today',
      employeeId: 'E003',
      date: todayDate,
      checkIn: '09:00',
      checkOut: '17:59',
      status: 'Present',
    });
    tasks.addTask({
      title: 'Pending report',
      description: '',
      assigneeId: 'E001',
      dueDate: '',
      priority: 'Medium',
      status: 'Pending',
    });
    tasks.addTask({
      title: 'Ongoing report',
      description: '',
      assigneeId: 'E002',
      dueDate: '',
      priority: 'Medium',
      status: 'In Progress',
    });
    tasks.addTask({
      title: 'Finished report',
      description: '',
      assigneeId: 'E003',
      dueDate: '',
      priority: 'Medium',
      status: 'Completed',
    });

    fixture.componentInstance.dashboardLoading.set(false);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const attendanceOverview = compiled.querySelector(
      '.attendance-panel .overview-legend',
    )?.textContent;
    const taskOverview = compiled.querySelector('.task-panel .overview-legend')?.textContent;
    expect(attendanceOverview).toContain('In Time2');
    expect(attendanceOverview).toContain('Late1');
    expect(attendanceOverview).toContain('Early Leave1');
    expect(taskOverview).toContain('Pending1');
    expect(taskOverview).toContain('In Progress1');
    expect(taskOverview).toContain('Completed1');
    expect(compiled.querySelectorAll('.overview-donut')).toHaveLength(2);
    expect(compiled.querySelector('.task-panel .view-button')).toBeNull();
  });
});
