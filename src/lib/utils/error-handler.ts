import { HttpException } from '@nestjs/common';

export function handleException(error: unknown): { status: number; message: string } {
  const status = error instanceof HttpException ? error.getStatus() : 500;
  const message =
    error instanceof HttpException
      ? error.message
      : ((error as Error)?.message ?? 'Something went wrong');

  return { status, message };
}
