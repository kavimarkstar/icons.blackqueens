const fs = require('fs');
const path = require('path');

const srcDir = 'D:/Flutter/bqicons/lib/src';
const outputFile = 'D:/Flutter/icons.blackqueens/icons_data.js';

function parseDartFiles() {
  if (!fs.existsSync(srcDir)) {
    console.error(`Source directory not found: ${srcDir}`);
    process.exit(1);
  }

  const files = fs.readdirSync(srcDir);
  const result = [];

  files.forEach(file => {
    if (path.extname(file) !== '.dart') return;

    // Skip the generic wrapper file if it doesn't contain standard icon classes
    if (file === 'bq_icon.dart') return;

    const filePath = path.join(srcDir, file);
    const content = fs.readFileSync(filePath, 'utf8');

    // Find class name
    const classMatch = content.match(/class\s+(\w+)/);
    if (!classMatch) return;

    const className = classMatch[1];
    
    // Find all constants: static const icon_name = "path/to/icon.svg";
    const constRegex = /static\s+const\s+(\w+)\s*=\s*["']([^"']+)["']\s*;/g;
    const icons = [];
    let match;

    while ((match = constRegex.exec(content)) !== null) {
      const name = match[1];
      const iconPath = match[2];
      icons.push({ name, path: iconPath });
    }

    if (icons.length > 0) {
      result.push({
        category: className,
        fileName: file,
        icons: icons
      });
      console.log(`Parsed ${icons.length} icons from class ${className} (${file})`);
    }
  });

  // Write to javascript file
  const jsContent = `// Auto-generated icons data file. Do not edit manually.
const ICONS_DATA = ${JSON.stringify(result, null, 2)};
`;

  fs.writeFileSync(outputFile, jsContent, 'utf8');
  console.log(`Successfully wrote ${result.reduce((acc, cat) => acc + cat.icons.length, 0)} icons to ${outputFile}`);
}

parseDartFiles();
