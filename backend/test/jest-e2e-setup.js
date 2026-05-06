// Polyfill performance global for mongodb driver compatibility in jest environment
if (typeof performance === 'undefined') {
  const { performance: perf } = require('perf_hooks');
  global.performance = perf;
}
