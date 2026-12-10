import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { Employee } from '../models/employee.model';
import { TaskStatus } from '../models/task.model';
import { TaskService } from '../services/task';
import { EmployeeService } from '../services/employee';
import { TaskPage } from './task-page';

describe('TaskPage', () => {
  const employee: Employee = {
    id: 'E001',
    name: 'Alex Morgan',
    email: 'alex@example.com',
    designation: 'Coordinator',
    department: 'Operations',
    joiningDate: '2025-01-15',
  };
  const secondEmployee: Employee = {
    id: 'E002',
    name: 'Jamie Lee',
    email: 'jamie@example.com',
    designation: 'Analyst',
    department: 'Finance',
    joiningDate: '2025-02-01',
  };

  beforeEach(() => {
    localStorage.removeItem('tasks');
    localStorage.removeItem('notifications');
    TestBed.configureTestingModule({
      imports: [TaskPage],
      providers: [
        { provide: EmployeeService, useValue: { getEmployees: () => [employee, secondEmployee] } },
      ],
    });
  });

  afterEach(() => {
    localStorage.removeItem('tasks');
    localStorage.removeItem('notifications');
    vi.restoreAllMocks();
  });

  it('creates a task, assigns it, and persists the new task', () => {
    const fixture = TestBed.createComponent(TaskPage);
    const page = fixture.componentInstance;
    page.draft = {
      title: '  Prepare report  ',
      description: 'Monthly summary',
      assigneeId: 'E001',
      dueDate: '2026-12-01',
      priority: 'High',
    };

    page.saveTask();

    expect(page.tasks).toHaveLength(1);
    expect(page.tasks[0]).toMatchObject({
      title: 'Prepare report',
      assigneeId: 'E001',
      priority: 'High',
      status: 'Pending',
    });
    expect(JSON.parse(localStorage.getItem('tasks') ?? '[]')).toEqual(page.tasks);
  });

  it('filters tasks by status and updates task status', () => {
    const page = TestBed.createComponent(TaskPage).componentInstance;
    page.draft.title = 'Prepare report';
    page.saveTask();

    const task = page.tasks[0]!;
    const select = document.createElement('select');
    select.innerHTML = '<option value="In Progress">In Progress</option>';
    select.value = 'In Progress';
    const event = new Event('change');
    Object.defineProperty(event, 'target', { value: select });
    page.updateStatus(task, event);

    expect(page.tasks[0]?.status).toBe('In Progress');
    expect(page.inProgressCount).toBe(1);
    page.statusFilter = 'Pending';
    expect(page.filteredTasks).toHaveLength(0);
  });

  it('opens task details from the View action and closes the dialog', () => {
    const fixture = TestBed.createComponent(TaskPage);
    const page = fixture.componentInstance;
    page.draft = {
      title: 'Prepare report',
      description: 'Monthly summary',
      assigneeId: 'E001',
      dueDate: '2026-12-01',
      priority: 'High',
    };
    page.saveTask();
    fixture.detectChanges();

    const viewButton = fixture.nativeElement.querySelector(
      '.task-view-button',
    ) as HTMLButtonElement;
    viewButton.click();
    fixture.detectChanges();

    expect(page.selectedTask?.title).toBe('Prepare report');
    expect(fixture.nativeElement.textContent).toContain('Monthly summary');
    expect(fixture.nativeElement.textContent).toContain('Alex Morgan');

    page.closeTaskDetails();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('sets today as the earliest selectable due date', () => {
    const fixture = TestBed.createComponent(TaskPage);
    fixture.componentInstance.openCreateForm();
    fixture.detectChanges();

    const dueDateInput = fixture.nativeElement.querySelector(
      'input[name="dueDate"]',
    ) as HTMLInputElement;
    expect(dueDateInput.min).toBe(fixture.componentInstance.minDueDate);
  });

  it('shows each employee department beside their name in the assignee list', () => {
    const fixture = TestBed.createComponent(TaskPage);
    fixture.componentInstance.openCreateForm();
    fixture.detectChanges();

    const assigneeOption = fixture.nativeElement.querySelector(
      'select[name="assigneeId"] option[value="E001"]',
    ) as HTMLOptionElement;
    expect(assigneeOption.textContent?.trim()).toBe('Alex Morgan (Operations)');
  });

  it('emits an edit request instead of opening the form in the task list', () => {
    const fixture = TestBed.createComponent(TaskPage);
    const page = fixture.componentInstance;
    page.draft.title = 'Prepare report';
    page.saveTask();
    fixture.detectChanges();
    const editRequested = vi.fn();
    page.editRequested.subscribe(editRequested);

    (fixture.nativeElement.querySelector('.task-edit-button') as HTMLButtonElement).click();

    expect(editRequested).toHaveBeenCalledWith(page.tasks[0]);
    expect(fixture.nativeElement.querySelector('.task-list-panel')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.task-form-card')).toBeNull();
  });

  it('shows only the edit form and returns after saving changes', () => {
    const fixture = TestBed.createComponent(TaskPage);
    const page = fixture.componentInstance;
    page.draft.title = 'Prepare report';
    page.saveTask();
    fixture.componentRef.setInput('taskToEdit', page.tasks[0]!);
    fixture.detectChanges();
    const editPageClosed = vi.fn();
    page.editPageClosed.subscribe(editPageClosed);

    expect(fixture.nativeElement.querySelector('.task-list-panel')).toBeNull();
    expect(fixture.nativeElement.querySelector('.task-form-card h2')?.textContent).toContain('Edit task');
    page.draft.title = 'Updated report';
    page.saveTask();

    expect(page.tasks[0]?.title).toBe('Updated report');
    expect(editPageClosed).toHaveBeenCalledOnce();
  });

  it('filters to one employee completed tasks and opens a selected task details', () => {
    const fixture = TestBed.createComponent(TaskPage);
    const page = fixture.componentInstance;
    const addTask = (title: string, assigneeId: string, status: TaskStatus): void => {
      page.draft = {
        title,
        description: `${title} details`,
        assigneeId,
        dueDate: '',
        priority: 'Medium',
      };
      page.saveTask();
      const task = page.tasks[page.tasks.length - 1]!;
      if (status !== 'Pending') {
        const select = document.createElement('select');
        select.innerHTML = `<option value="${status}">${status}</option>`;
        select.value = status;
        const event = new Event('change');
        Object.defineProperty(event, 'target', { value: select });
        page.updateStatus(task, event);
      }
    };

    addTask('Alex completed task', 'E001', 'Completed');
    addTask('Jamie completed task', 'E002', 'Completed');
    addTask('Alex pending task', 'E001', 'Pending');
    fixture.detectChanges();

    const alexCompletedCount = fixture.nativeElement.querySelector(
      '[aria-label="View 1 completed tasks for Alex Morgan"]',
    ) as HTMLButtonElement;
    alexCompletedCount.click();
    fixture.detectChanges();

    const visibleTitles = Array.from(
      fixture.nativeElement.querySelectorAll('.task-item-copy h3'),
    ).map((heading: Element) => heading.textContent?.trim());
    expect(visibleTitles).toEqual(['Alex completed task']);

    (fixture.nativeElement.querySelector('.task-title-button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"] h2')?.textContent)
      .toContain('Alex completed task');
  });

  it('disables the Edit action for completed tasks', () => {
    const fixture = TestBed.createComponent(TaskPage);
    const page = fixture.componentInstance;
    page.draft.title = 'Finished report';
    page.saveTask();
    const task = page.tasks[0]!;
    const select = document.createElement('select');
    select.innerHTML = '<option value="Completed">Completed</option>';
    select.value = 'Completed';
    const event = new Event('change');
    Object.defineProperty(event, 'target', { value: select });
    page.updateStatus(task, event);
    fixture.detectChanges();

    const editButton = fixture.nativeElement.querySelector(
      '.task-edit-button',
    ) as HTMLButtonElement;
    expect(editButton.disabled).toBe(true);
    expect(editButton.title).toBe('Completed tasks cannot be edited');
  });

  it('shows ten employees per completed-task page', () => {
    const fixture = TestBed.createComponent(TaskPage);
    const page = fixture.componentInstance;
    for (let id = 3; id <= 11; id += 1) {
      page.employees.push({
        ...employee,
        id: `E${String(id).padStart(3, '0')}`,
        name: `Employee ${id}`,
      });
    }
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.task-completion-row')).toHaveLength(10);
    const nextButton = fixture.nativeElement.querySelector(
      '.task-completion-pagination button:last-child',
    ) as HTMLButtonElement;
    nextButton.click();
    fixture.detectChanges();

    expect(page.employeeCompletionPage).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('.task-completion-row')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.task-completion-pagination')?.textContent)
      .toContain('Page 2 of 2');
  });
});
