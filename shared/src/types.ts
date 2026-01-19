export interface User {
  id: number;
  email: string;
  name: string;
  created_at: Date;
}

export interface Expense {
  id: number;
  user_id: number;
  amount: number;
  description: string;
  category: string;
  date: Date;
  created_at: Date;
}

export interface Category {
  id: number;
  name: string;
  color: string;
  icon: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest extends LoginRequest {
  name: string;
}

export interface AuthResponse {
  token: string;
  user: Omit<User, 'password'>;
}