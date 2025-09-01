import { Request, Response } from 'express';
import { HttpError } from 'routing-controllers';
import { LoggerInterface } from '../../decorators/Logger';
import { ErrorHandlerMiddleware } from './errorHandler.middleware';

describe('ErrorHandlerMiddleware', () => {
  let middleware: ErrorHandlerMiddleware;
  let mockLogger: LoggerInterface;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;

  beforeEach(() => {
    mockLogger = {
      error: jest.fn(),
      warn: jest.fn(),
      info: jest.fn(),
      debug: jest.fn(),
    };

    mockReq = {};
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    middleware = new ErrorHandlerMiddleware(mockLogger);
  });

  it('should return a 500 status code if no httpCode is provided', () => {
    const error = new HttpError(500, 'Internal Server Error');

    middleware.error(error, mockReq as Request, mockRes as Response);

    expect(mockRes.status).toHaveBeenCalledWith(500);
    expect(mockRes.json).toHaveBeenCalledWith({
      name: error.name,
      message: error.message,
      errors: [],
    });
  });

  it('should return the correct httpCode from the error', () => {
    const error = new HttpError(400, 'Bad Request');

    middleware.error(error, mockReq as Request, mockRes as Response);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith({
      name: error.name,
      message: error.message,
      errors: [],
    });
  });

  //   it("should log error message in production without stack trace", () => {
  //     env.isProduction = true;
  //     const error = new HttpError(500, "Internal Server Error");

  //     middleware.error(error, mockReq as Request, mockRes as Response, mockNext);

  //     expect(mockLogger.error).toHaveBeenCalledWith(error.name, error.message);
  //   });

  //   it("should log error stack trace in development", () => {
  //     env.isProduction = false;
  //     const error = new HttpError(500, "Internal Server Error");
  //     error.stack = "Error stack trace";

  //     middleware.error(error, mockReq as Request, mockRes as Response, mockNext);

  //     expect(mockLogger.error).toHaveBeenCalledWith(error.name, error.stack);
  //   });
});
