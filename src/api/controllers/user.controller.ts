import { Body, JsonController, Post } from 'routing-controllers';
import { Service } from 'typedi';
import { handleException } from '../../lib/utils/error-handler';
import { UserService } from '../services/user.service';
import {
  ChangePasswordRequest,
  CreateUserRequest,
  ForgotPasswordRequest,
  LoginUserRequest,
  ResetPasswordRequest,
  UpdateDetailsRequest,
} from './request/user.request';
import { ApiResponse } from './responses/api.response';
import {
  ChangePasswordResponse,
  LoginResponse,
  UpdateDetailsResponse,
  UserResponse,
} from './responses/user.response';

@Service()
@JsonController('/user')
export class UsersController {
  constructor(private readonly userService: UserService) {}

  @Post('/create')
  async createUser(@Body() body: CreateUserRequest): Promise<ApiResponse<UserResponse>> {
    try {
      const user = await this.userService.createUser(body);
      return new ApiResponse(200, user, 'User created successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Post('/login')
  async loginUser(@Body() body: LoginUserRequest): Promise<ApiResponse<LoginResponse>> {
    try {
      const user = await this.userService.loginUser(body);
      return new ApiResponse(200, user, 'Users Login successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }
  @Post('/change-password')
  async changePassword(
    @Body() body: ChangePasswordRequest,
  ): Promise<ApiResponse<ChangePasswordResponse>> {
    try {
      await this.userService.changePassword(body);
      return new ApiResponse(200, null, 'Password changed successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }
  @Post('/update-details')
  async updateDetails(
    @Body() body: UpdateDetailsRequest,
  ): Promise<ApiResponse<UpdateDetailsResponse>> {
    try {
      await this.userService.updateDetails(body);
      return new ApiResponse(200, null, 'User details updated successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Post('/forgot-password')
  async forgotPassword(
    @Body() body: ForgotPasswordRequest,
  ): Promise<ApiResponse<ChangePasswordResponse>> {
    try {
      const user = await this.userService.forgotPassword(body);
      return new ApiResponse(200, user, 'Password reset link sent on your email');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Post('/reset-password')
  async resetPassword(
    @Body() body: ResetPasswordRequest,
  ): Promise<ApiResponse<ChangePasswordResponse>> {
    try {
      const user = await this.userService.resetPassword(body);
      return new ApiResponse(200, user, 'Password reset successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }
}
