import { Injectable } from '@angular/core';

export type NotificationType = 'task' | 'attendance' | 'employee';

export interface PortalNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

function isPortalNotification(value: unknown): value is PortalNotification {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const notification = value as Record<string, unknown>;
  return typeof notification['id'] === 'string' &&
    (notification['type'] === 'task' ||
      notification['type'] === 'attendance' ||
      notification['type'] === 'employee') &&
    typeof notification['title'] === 'string' &&
    typeof notification['message'] === 'string' &&
    typeof notification['createdAt'] === 'string' &&
    typeof notification['read'] === 'boolean';
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly storageKey = 'notifications';
  private notifications: PortalNotification[] = [];
  private nextId = 1;

  constructor() {
    this.loadNotifications();
  }

  getNotifications(): PortalNotification[] {
    return this.notifications.map(notification => ({ ...notification }));
  }

  getUnreadCount(): number {
    return this.notifications.filter(notification => !notification.read).length;
  }

  addNotification(type: NotificationType, title: string, message: string): void {
    const notification: PortalNotification = {
      id: this.createId(),
      type,
      title,
      message,
      createdAt: new Date().toISOString(),
      read: false,
    };
    this.notifications = [notification, ...this.notifications];
    this.saveNotifications();
  }

  markAsRead(id: string): void {
    const notification = this.notifications.find(item => item.id === id);
    if (!notification || notification.read) {
      return;
    }

    this.notifications = this.notifications.map(item =>
      item.id === id ? { ...item, read: true } : item,
    );
    this.saveNotifications();
  }

  markAllAsRead(): void {
    if (this.getUnreadCount() === 0) {
      return;
    }

    this.notifications = this.notifications.map(notification => ({
      ...notification,
      read: true,
    }));
    this.saveNotifications();
  }

  private loadNotifications(): void {
    const savedData = localStorage.getItem(this.storageKey);
    if (!savedData) {
      return;
    }

    const parsed: unknown = JSON.parse(savedData);
    if (!Array.isArray(parsed) || !parsed.every(isPortalNotification)) {
      throw new Error('Saved notifications data is invalid.');
    }

    this.notifications = parsed;
  }

  private saveNotifications(): void {
    localStorage.setItem(this.storageKey, JSON.stringify(this.notifications));
  }

  private createId(): string {
    let id = `notification-${Date.now()}-${this.nextId++}`;
    while (this.notifications.some(notification => notification.id === id)) {
      id = `notification-${Date.now()}-${this.nextId++}`;
    }
    return id;
  }
}
