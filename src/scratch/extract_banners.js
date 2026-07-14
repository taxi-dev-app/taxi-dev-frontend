const fs = require('fs');
const path = require('path');

const logPath = 'C:\\Users\\RUNNIE\\.gemini\\antigravity-ide\\brain\\5a57533f-5430-4bf6-b5d3-8dbcb693e483\\.system_generated\\logs\\transcript.jsonl';
const lines = fs.readFileSync(logPath, 'utf8').split('\n');

const extracted = {};

for (const line of lines) {
  if (!line.trim()) continue;
  try {
    const json = JSON.parse(line);
    if (json.tool_calls) {
      for (const tc of json.tool_calls) {
        if (tc.name === 'replace_file_content' && tc.args.Description && tc.args.Description.includes('Remove Ecosystem Alignment Info banner')) {
          const file = tc.args.TargetFile;
          const content = tc.args.TargetContent;
          extracted[file] = content;
        }
      }
    }
  } catch (e) {
    // skip malformed lines
  }
}

fs.writeFileSync('d:\\RTN-Taxi-App\\frontend\\scratch\\extracted_banners.json', JSON.stringify(extracted, null, 2));
console.log('Extracted ' + Object.keys(extracted).length + ' banners.');
