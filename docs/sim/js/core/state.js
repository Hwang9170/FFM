// Shared mutable simulator state and late-bound functions.
// app holds every value that more than one module reads or writes.
// api holds functions that modules loaded earlier need to call.
export const app = {};
export const api = {};
