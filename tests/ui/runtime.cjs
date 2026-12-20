const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
// Optional browser dependency. Core tests/simulation require only Node itself.
const { chromium } = require(process.env.GIN_PLAYWRIGHT_PATH || 'playwright');
const rootUrl = pathToFileURL(path.resolve(__dirname, '../..') + path.sep).href;
const outputDir = process.env.GIN_UI_OUTPUT || fs.mkdtempSync(path.join(os.tmpdir(), 'gin-rummy-ui-'));
fs.mkdirSync(outputDir, { recursive: true });
console.log(`UI evidence: ${outputDir}`);
module.exports = { chromium, rootUrl, outputDir };
