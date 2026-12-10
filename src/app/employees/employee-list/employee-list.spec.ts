import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmployeeList } from './employee-list';

describe('EmployeeList', () => {
  let component: EmployeeList;
  let fixture: ComponentFixture<EmployeeList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeList],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows ten employees per page and navigates to the next page', () => {
    component.employees = Array.from({ length: 11 }, (_, index) => ({
      id: `E${String(index + 1).padStart(3, '0')}`,
      name: `Employee ${index + 1}`,
      email: `employee${index + 1}@example.com`,
      designation: 'Coordinator',
      department: 'Operations',
      joiningDate: '2025-01-15',
    }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(10);
    expect(fixture.nativeElement.querySelector('.employee-pagination')?.textContent)
      .toContain('Showing 1-10 of 11 employees');

    (fixture.nativeElement.querySelector(
      '.employee-pagination-controls button:last-child',
    ) as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(component.currentPage).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.employee-pagination')?.textContent)
      .toContain('Page 2 of 2');
  });
});
