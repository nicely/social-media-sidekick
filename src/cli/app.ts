import { createAppRuntime, type AppRuntime } from '../app/runtime';

export type CliApp = AppRuntime;

export function createCliApp(): CliApp {
  return createAppRuntime();
}
