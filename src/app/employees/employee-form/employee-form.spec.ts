import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmployeeForm } from './employee-form';

describe('EmployeeForm', () => {
  let component: EmployeeForm;
  let fixture: ComponentFixture<EmployeeForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeForm],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should allow only today as the joining date', () => {
    const joiningDate = component.employeeForm.get('joiningDate');

    expect(joiningDate?.value).toBe(component.todayJoiningDate);
    expect(joiningDate?.valid).toBe(true);

    joiningDate?.setValue('01-01-2000');
    expect(joiningDate?.hasError('currentDate')).toBe(true);

    joiningDate?.setValue('01-01-3000');
    expect(joiningDate?.hasError('currentDate')).toBe(true);

    joiningDate?.setValue('31-02-2024');
    expect(joiningDate?.hasError('invalidDate')).toBe(true);
  });

  it('should keep today selected when the form is cleared', () => {
    component.employeeForm.get('name')?.setValue('Test Employee');

    component.clearForm();

    expect(component.employeeForm.get('name')?.value).toBeNull();
    expect(component.employeeForm.get('joiningDate')?.value).toBe(component.todayJoiningDate);
  });

  it('should require and validate the employee number', () => {
    const employeeNumber = component.employeeForm.get('employeeNumber');

    employeeNumber?.setValue('');
    expect(employeeNumber?.hasError('required')).toBe(true);

    employeeNumber?.setValue('EMP-100');
    expect(employeeNumber?.hasError('pattern')).toBe(true);

    employeeNumber?.setValue('1712345678');
    expect(employeeNumber?.valid).toBe(true);
  });
});
