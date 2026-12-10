import { Injectable } from '@angular/core';

import { Task } from '../models/task.model';

@Injectable({
  providedIn: 'root',
})
export class TaskService {
  private readonly storageKey = 'tasks';
  private tasks: Task[] = [];
  private nextId = 1;

  constructor() {
    this.loadTasks();
  }

  getTasks(): Task[] {
    return this.tasks.map(task => ({ ...task }));
  }

  addTask(task: Omit<Task, 'id'>): Task {
    const savedTask: Task = {
      ...task,
      id: this.createId(),
    };
    this.tasks = [...this.tasks, savedTask];
    this.saveTasks();
    return { ...savedTask };
  }

  updateTask(updatedTask: Task): void {
    if (!this.tasks.some(task => task.id === updatedTask.id)) {
      throw new Error(`Cannot update missing task "${updatedTask.id}".`);
    }

    this.tasks = this.tasks.map(task =>
      task.id === updatedTask.id ? { ...updatedTask } : task,
    );
    this.saveTasks();
  }

  deleteTask(id: string): void {
    if (!this.tasks.some(task => task.id === id)) {
      throw new Error(`Cannot delete missing task "${id}".`);
    }

    this.tasks = this.tasks.filter(task => task.id !== id);
    this.saveTasks();
  }

  private loadTasks(): void {
    const savedData = localStorage.getItem(this.storageKey);
    if (!savedData) {
      return;
    }

    const parsed: unknown = JSON.parse(savedData);
    if (!Array.isArray(parsed)) {
      throw new Error('Saved tasks data must be an array.');
    }

    this.tasks = parsed as Task[];
  }

  private saveTasks(): void {
    localStorage.setItem(this.storageKey, JSON.stringify(this.tasks));
  }

  private createId(): string {
    let id = `${Date.now()}-${this.nextId++}`;
    while (this.tasks.some(task => task.id === id)) {
      id = `${Date.now()}-${this.nextId++}`;
    }
    return id;
  }
}
