// Only an actual promise owns a loading state. A latch also protects the first
// frame, before React has applied the disabled state after an asynchronous tap.
export function createPressTask() {
  let pending = false;
  return {
    run(fn, changed = () => {}) {
      if (pending) return Promise.resolve({ ignored: true });
      pending = true;
      let result;
      try {
        result = fn();
      } catch (error) {
        pending = false;
        return Promise.reject(error);
      }
      if (!result || typeof result.then !== "function") {
        pending = false;
        return Promise.resolve({ ignored: false });
      }
      changed(true);
      return Promise.resolve(result)
        .then((value) => ({ ignored: false, value }))
        .finally(() => {
          pending = false;
          changed(false);
        });
    },
  };
}
