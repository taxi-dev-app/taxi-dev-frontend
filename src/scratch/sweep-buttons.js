const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

const targetClasses = 'inline-flex items-center justify-center bg-gradient-to-r from-[#a6ff66] to-[#10b981] hover:from-[#8bf233] hover:to-[#059669] text-slate-900 font-bold shadow-[0_4px_14px_rgba(118,224,38,0.3)] hover:shadow-[0_6px_20px_rgba(118,224,38,0.4)] border-0 rounded-lg px-4 gap-1.5 text-xs transition-all h-9';

// We want to replace standard action buttons (e.g., bg-emerald-500 text-white)
// We will look for <button ... className="...bg-emerald-500 text-white..."
// and replace the entire className string.

const regexes = [
  /className="[^"]*bg-emerald-500 text-white[^"]*"/g,
  /className="[^"]*bg-brand-500 text-white[^"]*"/g,
  /className="[^"]*bg-sky-500 text-white[^"]*"/g,
];

['d:/RTN-Taxi-App/frontend/app/admin', 'd:/RTN-Taxi-App/frontend/components'].forEach(dir => {
  walkDir(dir, (filePath) => {
    if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
      let content = fs.readFileSync(filePath, 'utf8');
      let original = content;
      
      regexes.forEach(regex => {
        // We need to be careful not to replace tiny icon buttons (w-8 h-8).
        // Let's manually filter those out in a replacer function.
        content = content.replace(regex, (match) => {
          if (match.includes('w-8') && match.includes('h-8') && !match.includes('px-')) {
            // Probably a tiny icon button, leave it alone
            return match;
          }
          if (match.includes('rounded-full') && match.includes('w-10')) {
             return match;
          }
          return `className="${targetClasses}"`;
        });
      });
      
      if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('Updated:', filePath);
      }
    }
  });
});
