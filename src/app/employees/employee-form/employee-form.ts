
import {
  Component,
  EventEmitter,
  Inject,
  Input,
  OnChanges,
  Output,
  SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators
} from '@angular/forms';

import { Employee } from '../../models/employee.model';
import { EmployeeService } from '../../services/employee';
import { NotificationService } from '../../services/notification';

@Component({
  selector: 'app-employee-form',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './employee-form.html',
  styleUrl: './employee-form.css'
})
export class EmployeeForm implements OnChanges {
  @Output() readonly employeeAdded = new EventEmitter<void>();
  @Output() readonly employeeListRequested = new EventEmitter<void>();
  @Input() employeeToEdit: Employee | null = null;

  readonly todayJoiningDate = this.formatToday();
  employeeForm: FormGroup;
  picturePreview: string | null = null;

  constructor(
    private fb: FormBuilder,
    @Inject(EmployeeService) private employeeService: EmployeeService,
    private readonly notificationService: NotificationService,
  ) {
    this.employeeForm = this.fb.group({
      employeeNumber: ['', [Validators.required, Validators.pattern(/^\d{10,11}$/)]],
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      designation: ['', Validators.required],
      department: ['', Validators.required],
      presentAddress: ['', Validators.required],
      permanentAddress: ['', Validators.required],
      picture: [''],
      joiningDate: [this.todayJoiningDate, [Validators.required, this.joiningDateValidator]]
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['employeeToEdit'] && this.employeeToEdit) {
      this.employeeForm.patchValue({
        ...this.employeeToEdit,
        employeeNumber: this.toLocalEmployeeNumber(this.employeeToEdit.employeeNumber),
        joiningDate: this.toDisplayDate(this.employeeToEdit.joiningDate)
      });
      this.picturePreview = this.employeeToEdit.picture ?? null;
    } else if (changes['employeeToEdit'] && !this.employeeToEdit) {
      this.clearForm();
    }
  }

  onPictureSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.');
      input.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Employee picture must be 2 MB or smaller.');
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const picture = String(reader.result);
      this.picturePreview = picture;
      this.employeeForm.patchValue({ picture });
    };
    reader.readAsDataURL(file);
  }

  removePicture(): void {
    this.picturePreview = null;
    this.employeeForm.patchValue({ picture: '' });
  }

  private readonly joiningDateValidator: ValidatorFn = control => {
    const value = control.value as string;
    if (!value) {
      return null;
    }

    const parts = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
    if (!parts) {
      return { invalidDate: true };
    }

    const [, dayValue, monthValue, yearValue] = parts;
    const year = Number(yearValue);
    const month = Number(monthValue);
    const day = Number(dayValue);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return { invalidDate: true };
    }

    const originalDate = this.employeeToEdit
      ? this.toDisplayDate(this.employeeToEdit.joiningDate)
      : null;
    return value === this.todayJoiningDate || value === originalDate
      ? null
      : { currentDate: true };
  };

  onSubmit(): void {
    if (this.employeeForm.invalid) {
      this.employeeForm.markAllAsTouched();
      return;
    }

    const employee: Employee = {
      id: this.employeeToEdit?.id ?? this.employeeService.generateEmployeeId(),
      ...this.employeeForm.value,
      employeeNumber: `+880${this.employeeForm.value.employeeNumber}`,
      joiningDate: this.toIsoDate(this.employeeForm.value.joiningDate)
    };

    const isEditing = this.employeeToEdit !== null;
    if (isEditing) {
      this.employeeService.updateEmployee(employee);
    } else {
      this.employeeService.addEmployee(employee);
    }
    this.notificationService.addNotification(
      'employee',
      isEditing ? 'Employee updated' : 'Employee added',
      `${employee.name} was ${isEditing ? 'updated' : 'added'} to the employee list.`,
    );

    alert(
      isEditing
        ? 'Employee updated successfully!'
        : 'Employee added successfully!'
    );

    this.clearForm();
    this.employeeAdded.emit();
  }

  clearForm(): void {
    if (this.employeeToEdit) {
      this.employeeForm.reset({
        ...this.employeeToEdit,
        employeeNumber: this.toLocalEmployeeNumber(this.employeeToEdit.employeeNumber),
        joiningDate: this.toDisplayDate(this.employeeToEdit.joiningDate)
      });
      this.picturePreview = this.employeeToEdit.picture ?? null;
      return;
    }

    this.employeeForm.reset({ joiningDate: this.todayJoiningDate });
    this.picturePreview = null;
  }

  private toIsoDate(value: string): string {
    const [day, month, year] = value.split('-');
    return `${year}-${month}-${day}`;
  }

  private toDisplayDate(value: string): string {
    const [year, month, day] = value.split('-');
    return `${day}-${month}-${year}`;
  }

  private toLocalEmployeeNumber(value: string | number | undefined): string {
    if (!value) {
      return '';
    }

    const digits = String(value).replace(/\D/g, '');
    if (digits.startsWith('880') && digits.length > 10) {
      return digits.slice(3);
    }

    return digits;
  }

  private formatToday(): string {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    return `${day}-${month}-${today.getFullYear()}`;
  }
}
