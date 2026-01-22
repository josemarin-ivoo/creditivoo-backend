export type RegisterUserData = {
  email: string;
  phone: string;
  password: string;
};

export type UpdateCustomerData = {
  name?: string;
  lastname?: string;
  document?: string;
  phone?: string;
  secondaryPhone?: string;
  address?: string;
};

export type LoginResponse = {
  user: any;
  token: string;
};

export type AuthTokenResponse = {
  user: any;
  token: string;
};
