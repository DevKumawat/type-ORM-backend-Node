import { Expose } from 'class-transformer';

export class UserResponse {
  @Expose()
  id: string;

  @Expose()
  name: string;
}

export class LoginResponse {
  @Expose()
  id: string;

  @Expose()
  token: string;

  @Expose()
  username: string;

  @Expose()
  role: string;

  @Expose()
  email: string;
}

export class ChangePasswordResponse {
  @Expose()
  message: string;
}

export class UpdateDetailsResponse {
  @Expose()
  id: string;

  @Expose()
  username: string;

  @Expose()
  email: string;

  @Expose()
  role: string;

  @Expose()
  phoneNo: string;
}
