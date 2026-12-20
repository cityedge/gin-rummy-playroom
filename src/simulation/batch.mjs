import { Worker } from 'node:worker_threads';
// Worker completion order never determines seeds, seat assignments, or output order.
export async function runBatch({ jobs, definitions, parallel = 1, options = {}, onProgress }) {
  if (!Number.isSafeInteger(parallel) || parallel < 1 || parallel > 64) throw new Error('Parallel must be 1..64');
  const count = Math.min(parallel, jobs.length), results = new Array(jobs.length), workers = [];
  let completed = 0;
  try {
    await Promise.all(Array.from({ length: count }, (_, slot) => new Promise((resolve, reject) => {
      const worker = new Worker(new URL('./worker.mjs', import.meta.url), {
        workerData: { jobs: jobs.filter((_, i) => i % count === slot), definitions, options } });
      workers.push(worker);
      worker.on('message', message => {
        if (message.failure) { const error = new Error(message.failure.message); error.reproduction = message.failure; reject(error); }
        else { results[message.index] = message; completed++; onProgress?.(completed); }
      });
      worker.on('error', reject);
      worker.on('exit', code => code === 0 ? resolve() : reject(new Error(`Worker exit ${code}`)));
    })));
    if (results.some(r => !r) || completed !== jobs.length) throw new Error('Incomplete batch');
    return results;
  } finally { await Promise.all(workers.map(w => w.terminate())); }
}
