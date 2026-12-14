declare module "bun:test" {
  type TestFn = (name: string, fn: () => void | Promise<void>) => void;
  type Matchers<T> = {
    not: Matchers<T>;
    toBe(expected: T): void;
    toEqual(expected: unknown): void;
    toBeGreaterThan(expected: number): void;
    toBeGreaterThanOrEqual(expected: number): void;
    toBeLessThan(expected: number): void;
    toBeLessThanOrEqual(expected: number): void;
    toBeNaN(): void;
    toHaveLength(expected: number): void;
    toContain(expected: unknown): void;
    toBeNull(): void;
    toBeUndefined(): void;
    toThrow(expected?: string): void;
  };

  export const describe: (name: string, fn: () => void) => void;
  export const test: TestFn;
  export const expect: <T>(received: T) => Matchers<T>;
}
