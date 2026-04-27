export class CliError extends Error {
  constructor(message: string, public readonly exitCode = 1) {
    super(message);
    this.name = 'CliError';
  }
}

export class NotFoundError extends CliError {
  constructor(resource: string) {
    super(`${resource} was not found.`);
    this.name = 'NotFoundError';
  }
}

export class ValidationError extends CliError {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class ApiError extends CliError {
  constructor(message: string) {
    super(message);
    this.name = 'ApiError';
  }
}
