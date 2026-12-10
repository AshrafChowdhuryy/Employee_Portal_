import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-profile',
  imports: [FormsModule],
  templateUrl: './admin-profile.html',
  styleUrl: './admin-profile.css',
})
export class AdminProfile implements OnInit {
  isEditing = false;
  saveMessage = '';

  profile = {
    fullName: 'Admin User',
    department: 'Human Resources',
    email: 'admin@employeeportal.com',
    phone: '+880 1700-000000',
    officeLocation: 'Head Office',
  };

  private readonly editableProfile = { ...this.profile };

  ngOnInit(): void {
    if (typeof window === 'undefined') {
      return;
    }

    const savedProfile = window.localStorage.getItem('admin-profile');
    if (savedProfile) {
      try {
        this.profile = { ...this.profile, ...JSON.parse(savedProfile) };
      } catch {
        window.localStorage.removeItem('admin-profile');
      }
    }
  }

  startEditing(): void {
    Object.assign(this.editableProfile, this.profile);
    this.saveMessage = '';
    this.isEditing = true;
  }

  cancelEditing(): void {
    Object.assign(this.editableProfile, this.profile);
    this.saveMessage = '';
    this.isEditing = false;
  }

  saveProfile(): void {
    const fullName = this.editableProfile.fullName.trim();
    const department = this.editableProfile.department.trim();
    const email = this.editableProfile.email.trim();
    const phone = this.editableProfile.phone.trim();
    const officeLocation = this.editableProfile.officeLocation.trim();

    if (!fullName || !department || !email) {
      this.saveMessage = 'Full name, department, and email are required.';
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.saveMessage = 'Enter a valid email address.';
      return;
    }

    this.profile = { fullName, department, email, phone, officeLocation };

    if (typeof window !== 'undefined') {
      window.localStorage.setItem('admin-profile', JSON.stringify(this.profile));
    }

    this.saveMessage = 'Profile information updated successfully.';
    this.isEditing = false;
  }

  get editableFullName(): string {
    return this.editableProfile.fullName;
  }

  set editableFullName(value: string) {
    this.editableProfile.fullName = value;
  }

  get editableDepartment(): string {
    return this.editableProfile.department;
  }

  set editableDepartment(value: string) {
    this.editableProfile.department = value;
  }

  get editableEmail(): string {
    return this.editableProfile.email;
  }

  set editableEmail(value: string) {
    this.editableProfile.email = value;
  }

  get editablePhone(): string {
    return this.editableProfile.phone;
  }

  set editablePhone(value: string) {
    this.editableProfile.phone = value;
  }

  get editableOfficeLocation(): string {
    return this.editableProfile.officeLocation;
  }

  set editableOfficeLocation(value: string) {
    this.editableProfile.officeLocation = value;
  }
}
