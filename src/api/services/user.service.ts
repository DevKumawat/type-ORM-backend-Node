import {
  ConflictException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { plainToInstance } from 'class-transformer';
import * as jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import * as nodemailer from 'nodemailer';
import { Service } from 'typedi';
import { Logger, LoggerInterface } from '../../decorators/Logger';
import { env } from '../../env';
import {
  ChangePasswordRequest,
  CreateUserRequest,
  ForgotPasswordRequest,
  LoginUserRequest,
  ResetPasswordRequest,
  UpdateDetailsRequest,
} from '../controllers/request/user.request';
import {
  ChangePasswordResponse,
  LoginResponse,
  UpdateDetailsResponse,
  UserResponse,
} from '../controllers/responses/user.response';
import { userRepository } from '../repositories/user.repository';
import { walletRepository } from '../repositories/wallet.repository';

const rateLimitMap = new Map();
const transporter = nodemailer.createTransport({
  host: env.emailHost,
  port: env.emailPort,
  secure: false,
  auth: {
    user: env.emailUsername,
    pass: env.emailPassword,
  },
});
const invalidatedTokens = new Map<string, boolean>();

@Service()
export class UserService {
  constructor(@Logger(__filename) private readonly log: LoggerInterface) {}

  public async createUser(body: CreateUserRequest): Promise<UserResponse> {
    const existingUser = await userRepository.findOne({ where: { username: body.username } });
    if (existingUser) {
      throw new ConflictException('User already exists');
    }
    try {
      // Create wallet first
      const wallet = walletRepository.create({
        balance: 0,
        transactions: [],
        createdAt: new Date(),
        userId: null, // will set after user is created
      });
      await walletRepository.save(wallet);

      // Create user with walletId
      const userToInsert = userRepository.create({
        ...body,
        walletId: wallet._id,
      });
      const user = await userRepository.save(userToInsert);

      // Update wallet with userId
      wallet.userId = user._id;
      await walletRepository.save(wallet);

      const transformed = plainToInstance(UserResponse, user, {
        excludeExtraneousValues: true,
      });
      return transformed;
    } catch (error) {
      this.log.error(`Error creating user: ${error}`);
      throw new InternalServerErrorException('Failed to create user');
    }
  }

  public async loginUser(body: LoginUserRequest): Promise<LoginResponse> {
    const user = await userRepository.findOne({ where: { username: body.username } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const isPasswordValid = await bcrypt.compare(body.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid password');
    }
    const token = jwt.sign(
      { id: user._id.toString(), username: user.username, role: user.role },
      env.jwtSecret,
      { expiresIn: '3h' },
    );
    const transformed = plainToInstance(
      LoginResponse,
      { user, token },
      {
        excludeExtraneousValues: true,
      },
    );

    return transformed;
  }

  public async changePassword(body: ChangePasswordRequest): Promise<ChangePasswordResponse> {
    const user = await userRepository.findOne({ where: { username: body.username } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const isPasswordValid = await bcrypt.compare(body.currentPassword, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('current password is incorrect');
    }
    if (body.newPassword !== body.confirmPassword) {
      throw new ConflictException('New password and confirm password do not match');
    }
    const hashedPassword = await bcrypt.hash(body.newPassword, 10);
    await userRepository.update(user._id, { password: hashedPassword });
    return plainToInstance(
      ChangePasswordResponse,
      { message: 'Password change successfully' },
      {
        excludeExtraneousValues: true,
      },
    );
  }
  public async updateDetails(body: UpdateDetailsRequest): Promise<UpdateDetailsResponse> {
    const user = await userRepository.findOne({ where: { username: body.username } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (body.email && body.email !== user.email) {
      const existingEmailUser = await userRepository.findOne({ where: { email: body.email } });
      if (existingEmailUser) {
        throw new ConflictException('Email already in use');
      }
    }
    await userRepository.update(user._id, body);
    return plainToInstance(UpdateDetailsResponse, user, {
      excludeExtraneousValues: true,
    });
  }

  public async forgotPassword(body: ForgotPasswordRequest): Promise<ChangePasswordResponse> {
    const now = Date.now();
    const lastRequestTime = rateLimitMap.get(body.email);

    if (lastRequestTime && now - lastRequestTime < 2 * 60 * 1000) {
      throw new HttpException(
        'Too many requests, please wait 2 minutes before trying again.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const user = await userRepository.findOneBy({ email: body.email, username: body.username });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    rateLimitMap.set(body.email, now);
    const token = jwt.sign(
      { userId: user._id.toString(), email: user.email },
      env.jwtSecret || 'your_jwt_secret',
      { expiresIn: '1h' },
    );

    const resetLink = `${env.resetpasswordLink}?token=${token}`;
    await transporter.sendMail({
      from: `BSC Support Team <${env.emailFrom}>`,
      to: body.email,
      subject: 'Password Reset Reaquest',
      html: `
        <p>Hi ${user.username},</p>
    <p>We received a request to reset your Market Place password.</p>
    <p>Click the button below to set a new password:</p>
    <a href="${resetLink}" style="background-color: #4CAF50; border: none; border-radius: 5px; color: white; padding: 10px 20px; text-align: center; text-decoration: none; font-size: 16px; display: inline-block;">👉 Reset My Password</a>
    <p>This link will expire in 30 minutes. If you didn’t request a password reset, please ignore this email.</p>
    <p>Thanks<br/>Team Market Place</p>
      `,
    });
    return plainToInstance(
      ChangePasswordResponse,
      { user, token },
      {
        excludeExtraneousValues: true,
      },
    );
  }
  public async resetPassword(body: ResetPasswordRequest): Promise<ChangePasswordResponse> {
    const { token, newPassword, confirmPassword } = body;
    const decodedToken = jwt.verify(token, env.jwtSecret) as {
      userId: string;
      email: string;
    };
    if (invalidatedTokens.get(token)) {
      throw new ConflictException('This reset link has already been used.');
    }
    if (newPassword !== confirmPassword) {
      throw new ConflictException('New password and confirm password do not match');
    }

    const user = await userRepository.findOneBy(new ObjectId(decodedToken.userId));
    if (!user) {
      throw new ConflictException('Invalid token');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await userRepository.update(user._id, { password: hashedPassword });
    return plainToInstance(
      ChangePasswordResponse,
      {},
      {
        excludeExtraneousValues: true,
      },
    );
  }
}
