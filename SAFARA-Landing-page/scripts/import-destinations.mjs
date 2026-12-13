import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { ALLOWED_REGIONS, generateHash, formatError } from './destination-media-lib.mjs';

const INBOX_DIR = path.join(process.cwd(), 'media-inbox');
const PUBLIC_MEDIA_DIR = path.join(process.cwd(), 'public', 'media', 'destinations');

function runImport() {
  console.log("Validating inbox...");
  try {
    execSync('node scripts/validate-destinations.mjs', { stdio: 'inherit' });
  } catch (error) {
    console.error("Import stopped due to validation errors.");
    process.exit(1);
  }

  let imported = 0;
  let unchanged = 0;
  let refused = 0;

  const regions = fs.readdirSync(INBOX_DIR, { withFileTypes: true });

  for (const dirent of regions) {
    if (!dirent.isDirectory()) continue;
    const regionName = dirent.name;
    if (!ALLOWED_REGIONS.includes(regionName)) continue;

    const regionDir = path.join(INBOX_DIR, regionName);
    const files = fs.readdirSync(regionDir, { withFileTypes: true });

    // Group files to copy pair at a time, or file at a time
    for (const file of files) {
      if (file.isDirectory()) continue;

      const fileName = file.name;
      const ext = path.extname(fileName).toLowerCase();
      if (fileName === '.gitkeep' || !['.mp4', '.webp'].includes(ext)) continue;
      const slug = path.basename(fileName, ext);
      
      const targetFileName = ext === '.webp' ? 'poster.webp' : 'video.mp4';
      const targetDir = path.join(PUBLIC_MEDIA_DIR, regionName, slug);
      const targetPath = path.join(targetDir, targetFileName);
      const sourcePath = path.join(regionDir, fileName);

      fs.mkdirSync(targetDir, { recursive: true });

      if (fs.existsSync(targetPath)) {
        const sourceHash = generateHash(sourcePath);
        const targetHash = generateHash(targetPath);
        if (sourceHash === targetHash) {
          unchanged++;
          continue;
        } else {
          console.warn(formatError(`Refusing to overwrite file with different content`, sourcePath, targetPath));
          refused++;
          continue;
        }
      }

      const tempPath = targetPath + '.tmp';
      fs.copyFileSync(sourcePath, tempPath);
      
      // Verify hash
      const sourceHash = generateHash(sourcePath);
      const tempHash = generateHash(tempPath);
      
      if (sourceHash !== tempHash) {
         console.error(formatError(`SHA-256 verification failed during copy`, sourcePath, targetPath));
         fs.rmSync(tempPath);
         process.exit(1);
      }
      
      fs.renameSync(tempPath, targetPath);
      imported++;
    }
  }

  console.log(`\nImport summary:\n  Files imported: ${imported}\n  Files unchanged: ${unchanged}\n  Files refused: ${refused}`);

  console.log("Generating manifest...");
  execSync('node scripts/generate-destination-manifest.mjs', { stdio: 'inherit' });
}

runImport();
