import { parentPort, workerData } from 'node:worker_threads';
import { policyFromDefinition } from '../agents/policies.mjs';
import { runMatch } from './runner.mjs';
const definitions = workerData.definitions;
const policies = Object.fromEntries(Object.entries(definitions).map(([key, def]) => [key,
  policyFromDefinition(def)]));
for (const job of workerData.jobs) {
  try {
    const result = runMatch({ ...job, ...workerData.options, policies: job.seats.map(id => policies[id]) });
    parentPort.postMessage({ index: job.index, pair: job.pair, result });
  } catch (error) {
    parentPort.postMessage({ index: job.index, failure: error.reproduction ?? { message: error.message, job } });
    break;
  }
}
