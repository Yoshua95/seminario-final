export function createPressTask(): {
  run(
    fn: () => unknown,
    changed?: (pending: boolean) => void,
  ): Promise<{ ignored: boolean; value?: unknown }>;
};
