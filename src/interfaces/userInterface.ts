export interface UserInterface {
  id: number;
  username: string;
  email: string;
  socialLinks?: object | null;
  totalDoated?: number;
  totalReceived?: number;
  fullName?: string | null;
  phone?: string | null;
  bio?: string | null;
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

export interface Iprofile extends UserInterface {
  channels: Array<any>;
  paymentServices: Array<Object>;
  bankAccounts: Array<Object>;
  donationProfiles: Array<Object>;
  domainRegisters: Array<Object>;
}
