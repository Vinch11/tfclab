import {defineConfig} from 'vitest/config';
import {fileURLToPath} from 'node:url';
export default defineConfig({
 resolve:{alias:{'@':fileURLToPath(new URL('../../src',import.meta.url))}},
 test:{environment:'node',include:['research/historical-physiology/brief_real_contract.test.ts'],maxWorkers:1}
});
