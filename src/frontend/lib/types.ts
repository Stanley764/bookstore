// Mirrors the backend DTOs (see docs/backend.md).

export type Role = "user" | "admin";
export type CopyStatus = "available" | "borrowed" | "reserved" | "unavailable";
export type LoanStatus = "active" | "returned" | "overdue";
export type ReservationStatus =
  | "pending"
  | "ready"
  | "fulfilled"
  | "cancelled"
  | "expired";

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string | null;
  publisher: string | null;
  publicationYear: number | null;
  category: string | null;
  description: string | null;
  totalCopies: number;
  availableCopies: number;
}

export interface Copy {
  id: number;
  bookId: number;
  inventoryNumber: string;
  status: CopyStatus;
  condition: string | null;
}

export interface BookDetail extends Book {
  copies: Copy[];
}

export interface Loan {
  id: number;
  copyId: number;
  userId: number;
  bookId: number;
  bookTitle: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt: string | null;
  status: LoanStatus;
}

export interface Reservation {
  id: number;
  bookId: number;
  userId: number;
  copyId: number | null;
  reservedAt: string;
  expiresAt: string | null;
  status: ReservationStatus;
}
