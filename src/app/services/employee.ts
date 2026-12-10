
import { Injectable } from '@angular/core';
import { Employee } from '../models/employee.model';

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {

  private readonly storageKey = 'employees';
  private readonly employeeIdCounterKey = 'employeeIdCounter';

  private employees: Employee[] = [];

  constructor() {
    this.loadEmployees();
  }

  // Read employee data from localStorage
  private loadEmployees(): void {
    const savedData = localStorage.getItem(this.storageKey);

    if (savedData) {
      try {
        this.employees = JSON.parse(savedData) as Employee[];
      } catch {
        this.employees = [];
      }
    }

    this.migrateLegacyEmployeeIds();
  }

  // Save employee data to localStorage
  private saveEmployees(): void {
    localStorage.setItem(
      this.storageKey,
      JSON.stringify(this.employees)
    );
  }

  // Get all employees
  getEmployees(): Employee[] {
    return [...this.employees];
  }

  generateEmployeeId(): string {
    const savedCounter = Number.parseInt(
      localStorage.getItem(this.employeeIdCounterKey) ?? '0',
      10
    );
    const counter = Number.isSafeInteger(savedCounter) && savedCounter > 0
      && savedCounter <= 999999
      ? savedCounter
      : 0;
    const highestExistingId = this.employees.reduce((highest, employee) => {
      const match = /^E(\d+)$/i.exec(String(employee.id));
      const value = match ? Number(match[1]) : 0;
      return Number.isSafeInteger(value) && value <= 999999
        ? Math.max(highest, value)
        : highest;
    }, 0);

    let nextId = Math.max(counter, highestExistingId) + 1;
    let employeeId = this.formatEmployeeId(nextId);
    while (this.employees.some(employee => String(employee.id).toUpperCase() === employeeId)) {
      nextId += 1;
      employeeId = this.formatEmployeeId(nextId);
    }

    localStorage.setItem(this.employeeIdCounterKey, String(nextId));
    return employeeId;
  }

  // Add a new employee
  addEmployee(employee: Employee): void {
    this.employees.push(employee);
    this.saveEmployees();
  }

  // Update an existing employee
  updateEmployee(updatedEmployee: Employee): void {
    this.employees = this.employees.map(employee =>
      employee.id === updatedEmployee.id
        ? updatedEmployee
        : employee
    );

    this.saveEmployees();
  }

  // Delete an employee
  deleteEmployee(id: string): void {
    this.employees = this.employees.filter(
      employee => employee.id !== id
    );

    this.saveEmployees();
  }

  private formatEmployeeId(value: number): string {
    return `E${String(value).padStart(3, '0')}`;
  }

  private migrateLegacyEmployeeIds(): void {
    const employeesToMigrate = this.employees.filter(employee =>
      /^EMP-\d+$/i.test(String(employee.id)) ||
      /^E\d{7,}$/i.test(String(employee.id))
    );
    if (employeesToMigrate.length === 0) {
      return;
    }

    const savedCounter = Number.parseInt(
      localStorage.getItem(this.employeeIdCounterKey) ?? '0',
      10
    );
    const counter = Number.isSafeInteger(savedCounter) && savedCounter > 0 && savedCounter <= 999999
      ? savedCounter
      : 0;
    const usedIds = new Set(
      this.employees
        .filter(employee => !employeesToMigrate.includes(employee))
        .map(employee => String(employee.id).toUpperCase())
    );
    let highestId = this.employees.reduce((highest, employee) => {
      const match = /^E(\d{1,6})$/i.exec(String(employee.id));
      const value = match ? Number(match[1]) : 0;
      return Number.isSafeInteger(value) ? Math.max(highest, value) : highest;
    }, counter);
    let nextId = highestId + 1;

    for (const employee of employeesToMigrate) {
      const match = /^(?:EMP-|E)(\d+)$/i.exec(String(employee.id));
      const legacyValue = match ? Number(match[1]) : 0;
      let value = Number.isSafeInteger(legacyValue) && legacyValue > 0 && legacyValue <= 999999
        ? legacyValue
        : nextId;
      let employeeId = this.formatEmployeeId(value);

      while (usedIds.has(employeeId)) {
        value = nextId;
        employeeId = this.formatEmployeeId(value);
        nextId += 1;
      }

      employee.id = employeeId;
      usedIds.add(employeeId);
      highestId = Math.max(highestId, value);
      nextId = Math.max(nextId, highestId + 1);
    }

    localStorage.setItem(this.employeeIdCounterKey, String(highestId));
    this.saveEmployees();
  }
}
