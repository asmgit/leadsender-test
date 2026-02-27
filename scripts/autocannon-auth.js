/* Simple load test for GET /auth/status using autocannon */

const autocannon = require('autocannon');

const url = process.env.AUTH_BENCH_URL || 'http://localhost:3000/auth/status';

const instance = autocannon(
  {
    url,
    title: '/auth/status',
    method: 'GET',
    duration: Number(process.env.AUTH_BENCH_DURATION || 10), // seconds
    connections: Number(process.env.AUTH_BENCH_CONNECTIONS || 10),
  },
  (err, res) => {
    if (err) {
      console.error('autocannon error:', err);
      process.exitCode = 1;
      return;
    }

    console.log('\n=== Raw result object ===');
    console.log(JSON.stringify(res, null, 2));
  },
);

// Show rich, CLI-like output with live progress bar and tables
autocannon.track(instance, { renderProgressBar: true, renderResultsTable: true });