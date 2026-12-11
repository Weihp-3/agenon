declare module "bun:test" {
  type TestFn = (name: string, fn: () => void | Promise<void>) => void;

  export const describe: (name: string, fn: () => void) => void;
  export const test: TestFn;
  export const expect: <T>(received: T) => {
    toBe(expected: T): void;
    toEqual(expected: unknown): void;
  };
}
