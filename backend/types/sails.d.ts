/* Minimal ambient types for Sails.js (no maintained types exist). */

declare namespace Sails {
  type Callback = (err?: Error | null) => void;

  interface Log {
    error(...args: unknown[]): void;
    warn(...args: unknown[]): void;
    info(...args: unknown[]): void;
    debug(...args: unknown[]): void;
    verbose(...args: unknown[]): void;
    silly(...args: unknown[]): void;
  }

  interface CustomConfig {
    port: number;
    databaseUrl: string;
  }

  interface Config {
    custom: CustomConfig;
    port: number;
    [key: string]: unknown;
  }

  interface App {
    config: Config;
    log: Log;
    lift(config: Record<string, unknown>, cb?: Callback): void;
    lower(cb?: Callback): void;
  }

  interface Input {
    type?: 'string' | 'number' | 'boolean' | 'json' | 'ref';
    description?: string;
    required?: boolean;
    allowNull?: boolean;
    isIn?: readonly string[];
    isURL?: boolean;
    maxLength?: number;
  }

  interface Exit {
    description?: string;
    responseType?: string;
    statusCode?: number;
    outputType?: string;
  }

  type ExitFn = (output?: unknown) => unknown;

  interface ActionDefinition<
    I extends Record<string, unknown> = Record<string, never>,
    E extends string = 'success',
  > {
    friendlyName: string;
    description?: string;
    inputs: { [K in keyof I]: Input };
    exits: Record<E, Exit>;
    fn(inputs: I, exits: Record<E | 'error', ExitFn>): unknown;
  }
}

declare const sails: Sails.App;

declare module 'sails' {
  const app: Sails.App;
  export = app;
}

declare module 'sails/accessible/rc' {
  function rc(name: string): Record<string, unknown>;
  export = rc;
}
