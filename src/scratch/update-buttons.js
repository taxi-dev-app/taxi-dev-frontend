const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

const targetClasses = 'inline-flex items-center justify-center bg-gradient-to-r from-[#a6ff66] to-[#10b981] hover:from-[#8bf233] hover:to-[#059669] text-slate-900 font-bold shadow-[0_4px_14px_rgba(118,224,38,0.3)] hover:shadow-[0_6px_20px_rgba(118,224,38,0.4)] border-0 rounded-lg px-4 gap-1.5 text-xs transition-all h-9';

walkDir('d:/RTN-Taxi-App/frontend/app/admin', (filePath) => {
  if (filePath.endsWith('.tsx')) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;
    
    // Replace all instances of `<button className="...">` that start with specific patterns
    const regex = /<button className=\"inline-flex items-center gap-1\.5 [^\"]+\"/g;
    
    content = content.replace(regex, `<button className="${targetClasses}"`);
    
    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Updated:', filePath);
    }
  }
});
