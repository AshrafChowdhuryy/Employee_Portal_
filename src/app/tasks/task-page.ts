import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Employee } from '../models/employee.model';
import { Task, TaskPriority, TaskStatus } from '../models/task.model';
import { EmployeeService } from '../services/employee';
import { NotificationService } from '../services/notification';
import { TaskService } from '../services/task';

interface TaskDraft {
  title: string;
  description: string;
  assigneeId: string;
  dueDate: string;
  priority: TaskPriority;
}

interface EmployeeCompletionSummary {
  employee: Employee;
  completedCount: number;
}

@Component({
  selector: 'app-task-page',
  imports: [CommonModule, FormsModule],
  templateUrl: './task-page.html',
  styleUrl: './task-page.css',
})
export class TaskPage implements OnChanges {
  @Input() assignmentOnly = false;
  @Input() taskToEdit: Task | null = null;
  @Output() readonly editRequested = new EventEmitter<Task>();
  @Output() readonly editPageClosed = new EventEmitter<void>();

  readonly statuses: TaskStatus[] = ['Pending', 'In Progress', 'Completed'];
  readonly priorities: TaskPriority[] = ['Low', 'Medium', 'High'];
  readonly employeeCompletionPageSize = 10;
  readonly employees: Employee[];
  tasks: Task[];
  employeeCompletionPage = 1;
  statusFilter: TaskStatus | 'All' = 'All';
  searchText = '';
  selectedTask: Task | null = null;
  selectedCompletedEmployeeId: string | null = null;
  isFormOpen = false;
  editingTaskId: string | null = null;
  editError: string | null = null;
  draft: TaskDraft = this.emptyDraft();

  constructor(
    private readonly taskService: TaskService,
    employeeService: EmployeeService,
    private readonly notificationService: NotificationService,
  ) {
    this.tasks = taskService.getTasks();
    this.employees = employeeService.getEmployees();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['taskToEdit'] && this.taskToEdit) {
      this.initializeTaskEdit(this.taskToEdit);
    }
  }

  get filteredTasks(): Task[] {
    const search = this.searchText.trim().toLowerCase();
    return this.tasks.filter(task => {
      const matchesStatus = this.statusFilter === 'All' || task.status === this.statusFilter;
      const assignee = this.getAssigneeName(task.assigneeId).toLowerCase();
      const matchesSearch = !search ||
        task.title.toLowerCase().includes(search) ||
        task.description.toLowerCase().includes(search) ||
        assignee.includes(search);
      const matchesEmployee = this.selectedCompletedEmployeeId === null ||
        (task.status === 'Completed' && String(task.assigneeId) === this.selectedCompletedEmployeeId);
      return matchesStatus && matchesSearch && matchesEmployee;
    });
  }

  showCompletedTasks(employee: Employee): void {
    this.selectedCompletedEmployeeId = String(employee.id);
    this.statusFilter = 'Completed';
    this.searchText = '';
  }

  clearCompletedEmployeeFilter(): void {
    this.selectedCompletedEmployeeId = null;
    this.statusFilter = 'All';
  }

  filterTasksByStatus(status: TaskStatus | 'All'): void {
    this.selectedCompletedEmployeeId = null;
    this.statusFilter = status;
  }

  get pendingCount(): number {
    return this.tasks.filter(task => task.status === 'Pending').length;
  }

  get inProgressCount(): number {
    return this.tasks.filter(task => task.status === 'In Progress').length;
  }

  get completedCount(): number {
    return this.tasks.filter(task => task.status === 'Completed').length;
  }

  get employeeCompletionSummaries(): EmployeeCompletionSummary[] {
    return this.employees.map(employee => ({
      employee,
      completedCount: this.tasks.filter(
        task => task.status === 'Completed' && String(task.assigneeId) === String(employee.id),
      ).length,
    }));
  }

  get employeeCompletionPageCount(): number {
    return Math.max(
      1,
      Math.ceil(this.employeeCompletionSummaries.length / this.employeeCompletionPageSize),
    );
  }

  get paginatedEmployeeCompletionSummaries(): EmployeeCompletionSummary[] {
    const start = (this.employeeCompletionPage - 1) * this.employeeCompletionPageSize;
    return this.employeeCompletionSummaries.slice(
      start,
      start + this.employeeCompletionPageSize,
    );
  }

  changeEmployeeCompletionPage(page: number): void {
    if (page >= 1 && page <= this.employeeCompletionPageCount) {
      this.employeeCompletionPage = page;
    }
  }

  get selectedCompletedEmployee(): Employee | null {
    return this.employees.find(
      employee => String(employee.id) === this.selectedCompletedEmployeeId,
    ) ?? null;
  }

  isSelectedCompletedEmployee(employee: Employee): boolean {
    return this.selectedCompletedEmployeeId === String(employee.id);
  }

  get minDueDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  openCreateForm(): void {
    this.editingTaskId = null;
    this.draft = this.emptyDraft();
    this.isFormOpen = true;
  }

  requestTaskEdit(task: Task): void {
    if (task.status === 'Completed') {
      return;
    }

    this.editRequested.emit(task);
  }

  closeTaskForm(): void {
    if (this.taskToEdit) {
      this.editPageClosed.emit();
      return;
    }

    this.closeForm();
  }

  private initializeTaskEdit(task: Task): void {
    this.editError = null;
    this.editingTaskId = task.id;
    this.draft = {
      title: task.title,
      description: task.description,
      assigneeId: task.assigneeId,
      dueDate: task.dueDate,
      priority: task.priority,
    };
    this.isFormOpen = true;
  }

  closeForm(): void {
    this.isFormOpen = false;
    this.editingTaskId = null;
    this.editError = null;
    this.draft = this.emptyDraft();
  }

  saveTask(): void {
    const title = this.draft.title.trim();
    if (!title) {
      return;
    }

    const values = {
      ...this.draft,
      title,
      description: this.draft.description.trim(),
    };

    const isEditPage = this.taskToEdit !== null;
    if (this.editingTaskId) {
      const existing = this.tasks.find(task => task.id === this.editingTaskId);
      if (!existing) {
        throw new Error(`Task "${this.editingTaskId}" is no longer available.`);
      }
      if (existing.status === 'Completed') {
        this.editError = 'Completed tasks cannot be edited.';
        return;
      }

      this.taskService.updateTask({ ...existing, ...values });
      this.notificationService.addNotification(
        'task',
        'Task updated',
        `"${title}" was updated.`,
      );
    } else {
      this.taskService.addTask({ ...values, status: 'Pending' });
      this.notificationService.addNotification(
        'task',
        'Task assigned',
        `"${title}" was assigned to ${this.getAssigneeName(values.assigneeId)}.`,
      );
    }

    this.refreshTasks();
    this.closeForm();
    if (isEditPage) {
      this.editPageClosed.emit();
    }
  }

  updateStatus(task: Task, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) {
      return;
    }

    const status = target.value as TaskStatus;
    if (!this.statuses.includes(status)) {
      return;
    }

    this.taskService.updateTask({ ...task, status });
    this.notificationService.addNotification(
      'task',
      status === 'Completed' ? 'Task completed' : 'Task status updated',
      `"${task.title}" is now ${status}.`,
    );
    this.refreshTasks();
  }

  viewTask(task: Task): void {
    this.selectedTask = task;
  }

  closeTaskDetails(): void {
    this.selectedTask = null;
  }

  getAssigneeName(assigneeId: string): string {
    return this.employees.find(employee => String(employee.id) === assigneeId)?.name
      ?? 'Unassigned';
  }

  private refreshTasks(): void {
    this.tasks = this.taskService.getTasks();
  }

  private emptyDraft(): TaskDraft {
    return {
      title: '',
      description: '',
      assigneeId: '',
      dueDate: '',
      priority: 'Medium',
    };
  }
}
