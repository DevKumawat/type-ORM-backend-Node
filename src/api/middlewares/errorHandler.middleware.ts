import { ValidationError } from 'class-validator';
import * as express from 'express';
import { ExpressErrorMiddlewareInterface, HttpError, Middleware } from 'routing-controllers';
import { Service } from 'typedi';
import { Logger, LoggerInterface } from '../../decorators/Logger';
import { env } from '../../env';

@Service()
@Middleware({ type: 'after' })
export class ErrorHandlerMiddleware implements ExpressErrorMiddlewareInterface {
  public isProduction = env.isProduction;

  constructor(@Logger(__filename) private log: LoggerInterface) {}

  public error(error: HttpError, req: express.Request, res: express.Response): void {
    const statusCode = error.httpCode || 500;

    const isValidationError = (
      err: unknown,
    ): err is HttpError & { name: string; errors: ValidationError[] } =>
      typeof err === 'object' &&
      err !== null &&
      'name' in err &&
      (err as { name?: string }).name === 'BadRequestError' &&
      Array.isArray((err as { errors?: ValidationError[] }).errors);

    if (isValidationError(error)) {
      let firstConstraintMessage = 'Validation failed';

      for (const err of error.errors) {
        if (err.constraints) {
          const messages = Object.values(err.constraints);
          if (messages.length > 0) {
            firstConstraintMessage = messages[0];
            break;
          }
        }
      }

      res.status(400).json({
        status: 400,
        data: null,
        message: 'Validation failed',
        error: firstConstraintMessage,
      });

      const logMessage = this.isProduction ? firstConstraintMessage : error.errors;
      this.log.error('ValidationError', JSON.stringify(logMessage));
      return;
    }

    res.status(statusCode).json({
      status: statusCode,
      data: null,
      message: error.message || 'Something went wrong',
      error: null,
    });

    const logMessage = this.isProduction ? error.message : error.stack;
    this.log.error(error.name || 'Error', logMessage);
  }
}
