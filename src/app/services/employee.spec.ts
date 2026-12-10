import { TestBed } from '@angular/core/testing';
import { EmployeeService } from './employee';

describe('EmployeeService', () => {
  let service: EmployeeService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(EmployeeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should generate short, unique employee IDs and keep the sequence after deletion', () => {
    const firstId = service.generateEmployeeId();
    service.addEmployee({
      id: firstId,
      name: 'Test Employee',
      email: 'test@example.com',
      designation: 'Engineer',
      department: 'IT',
      joiningDate: '2026-11-08'
    });

    expect(firstId).toBe('E001');
    expect(service.generateEmployeeId()).toBe('E002');

    service.deleteEmployee(firstId);
    expect(service.generateEmployeeId()).toBe('E003');
  });

  it('should continue after the highest existing short employee ID', () => {
    service.addEmployee({
      id: 'E009',
      name: 'Existing Employee',
      email: 'existing@example.com',
      designation: 'Engineer',
      department: 'IT',
      joiningDate: '2026-11-08'
    });

    expect(service.generateEmployeeId()).toBe('E010');
  });

  it('should migrate existing timestamp IDs to short employee IDs', () => {
    localStorage.setItem('employees', JSON.stringify([
      {
        id: 'EMP-1734567890123',
        name: 'Existing Employee',
        email: 'existing@example.com',
        designation: 'Engineer',
        department: 'IT',
        joiningDate: '2026-11-08'
      }
    ]));
    localStorage.setItem('employeeIdCounter', '1734567890123');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    service = TestBed.inject(EmployeeService);

    expect(service.getEmployees()[0].id).toBe('E001');
    expect(service.generateEmployeeId()).toBe('E002');
  });
});
