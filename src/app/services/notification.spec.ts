import { TestBed } from '@angular/core/testing';

import { NotificationService } from './notification';

describe('NotificationService', () => {
  beforeEach(() => {
    localStorage.removeItem('notifications');
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem('notifications');
  });

  it('persists notifications and tracks read state', () => {
    const service = TestBed.inject(NotificationService);
    service.addNotification('task', 'Task assigned', 'A task was assigned to Alex.');

    expect(service.getUnreadCount()).toBe(1);
    expect(service.getNotifications()[0]?.title).toBe('Task assigned');

    service.markAsRead(service.getNotifications()[0]!.id);

    expect(service.getUnreadCount()).toBe(0);
    expect(JSON.parse(localStorage.getItem('notifications') ?? '[]')[0].read).toBe(true);
  });

  it('marks all unread notifications as read', () => {
    const service = TestBed.inject(NotificationService);
    service.addNotification('employee', 'Employee added', 'Jamie joined the team.');
    service.addNotification('attendance', 'Attendance recorded', 'Alex checked in.');

    service.markAllAsRead();

    expect(service.getUnreadCount()).toBe(0);
    expect(service.getNotifications().every(notification => notification.read)).toBe(true);
  });
});
