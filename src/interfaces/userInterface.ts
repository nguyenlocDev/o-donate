export interface UserInterface {
  id: number;
  username: string;
  email: string;
  avatarUrl?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  isVerified?: boolean;
  isActive?: boolean;
  role?: string;
  balance?: number;
  createdAt?: Date;
  updatedAt?: Date;
}
