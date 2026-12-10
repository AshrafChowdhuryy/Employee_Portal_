import { Component, ElementRef, EventEmitter, HostListener, Input, OnInit, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Employee } from '../../models/employee.model';
import { EmployeeService } from '../../services/employee';

@Component({
  selector: 'app-employee-list',
  imports: [CommonModule],
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.css',
})
export class EmployeeList implements OnInit {
  @Output() readonly addEmployee = new EventEmitter<void>();
  @Output() readonly searchTextChange = new EventEmitter<string>();
  @Input() searchText = '';

  @ViewChild('employeeSearch') private employeeSearch?: ElementRef<HTMLInputElement>;

  readonly pageSize = 10;
  employees: Employee[] = [];
  currentPage = 1;
  selectedDesignation: string | null = null;
  selectedEmployee: Employee | null = null;
  enlargedPicture: string | null = null;
  selectedDepartment = '';

  @Output() editEmployee = new EventEmitter<Employee>();

  // Send selected employee to parent component
  onEdit(employee: Employee): void {
    this.editEmployee.emit(employee);
  }

  viewEmployee(employee: Employee): void {
    this.selectedEmployee = employee;
  }

  closeEmployeeDetails(): void {
    this.selectedEmployee = null;
    this.enlargedPicture = null;
  }

  showFullPicture(picture: string): void {
    this.enlargedPicture = picture;
  }

  closeFullPicture(): void {
    this.enlargedPicture = null;
  }

  constructor(private employeeService: EmployeeService) {}

  ngOnInit(): void {
    this.loadEmployees();
  }

  onSearch(event: Event): void {
    this.currentPage = 1;
    this.searchTextChange.emit((event.target as HTMLInputElement).value);
  }

  focusSearch(): void {
    this.employeeSearch?.nativeElement.focus();
  }

  get departments(): string[] {
    const departments = new Map<string, string>();
    for (const employee of this.employees) {
      const department = String(employee.department ?? '').trim();
      const normalizedDepartment = this.normalizeDepartment(department);
      if (department && !departments.has(normalizedDepartment)) {
        departments.set(normalizedDepartment, department);
      }
    }

    return [...departments.values()].sort((first, second) =>
      first.localeCompare(second, undefined, { sensitivity: 'base' })
    );
  }

  onDepartmentChange(event: Event): void {
    this.selectedDepartment = (event.target as HTMLSelectElement).value;
    this.currentPage = 1;
  }

  get filteredEmployees(): Employee[] {
    const departmentFilteredEmployees = this.selectedDepartment
      ? this.employees.filter(
          employee =>
            this.normalizeDepartment(employee.department) ===
            this.normalizeDepartment(this.selectedDepartment)
        )
      : this.employees;
    const search = this.searchText.trim().toLowerCase();
    if (!search) {
      return departmentFilteredEmployees;
    }
    const departmentSearch = this.normalizeDepartment(search);

    const exactDepartmentMatches = departmentFilteredEmployees.filter(
      employee => this.normalizeDepartment(employee.department) === departmentSearch
    );
    if (exactDepartmentMatches.length > 0) {
      return exactDepartmentMatches;
    }

    return departmentFilteredEmployees.filter(employee =>
      String(employee.name ?? '').toLowerCase().includes(search) ||
      String(employee.id ?? '').toLowerCase().includes(search) ||
      this.normalizeDepartment(employee.department).includes(departmentSearch)
    );
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredEmployees.length / this.pageSize));
  }

  get paginatedEmployees(): Employee[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredEmployees.slice(start, start + this.pageSize);
  }

  get firstVisibleEmployee(): number {
    return this.filteredEmployees.length === 0
      ? 0
      : (this.currentPage - 1) * this.pageSize + 1;
  }

  get lastVisibleEmployee(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredEmployees.length);
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  get searchedDepartment(): string | null {
    if (this.selectedDepartment) {
      return this.selectedDepartment;
    }

    const search = this.searchText.trim().toLowerCase();
    if (!search) {
      return null;
    }
    const departmentSearch = this.normalizeDepartment(search);

    const matchingDepartment = this.employees.find(
      employee => this.normalizeDepartment(employee.department) === departmentSearch
    ) ?? this.employees.find(
      employee => this.normalizeDepartment(employee.department).includes(departmentSearch)
    );

    return matchingDepartment?.department ?? null;
  }

  get searchedDepartmentEmployeeCount(): number {
    const department = this.searchedDepartment;
    if (department === null) {
      return 0;
    }

    return this.employees.filter(
      employee => this.normalizeDepartment(employee.department) === this.normalizeDepartment(department)
    ).length;
  }

  private normalizeDepartment(value: string | number | null | undefined): string {
    const department = String(value ?? '').trim().toLowerCase();
    return department === 'farmecy' || department === 'fermachy'
      ? 'pharmacy'
      : department;
  }

  // Load employees from EmployeeService
  loadEmployees(): void {
    this.employees = this.employeeService.getEmployees();
    this.currentPage = 1;
  }

  showDesignation(designation: string): void {
    this.selectedDesignation = designation;
  }

  closeDesignation(): void {
    this.selectedDesignation = null;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.enlargedPicture !== null) {
      this.closeFullPicture();
      return;
    }

    this.closeDesignation();
    this.closeEmployeeDetails();
  }
}
