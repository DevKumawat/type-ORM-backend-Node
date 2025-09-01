export class ApiResponse<T> {
  status: number;

  data?: T | null;
  error?: string | null;
  message?: string | null;
  constructor(
    status: number,
    data: T | null = null,
    message: string | null = null,
    error: string | null = null,
  ) {
    this.status = status;
    this.data = data;
    this.message = message;
    this.error = error;
  }
}
