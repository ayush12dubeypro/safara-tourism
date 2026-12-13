import fs from 'node:fs';
import path from 'node:path';
import {
  ALLOWED_REGIONS,
  isValidSlug,
  generateHash,
  checkWebPSignature,
  checkMP4Signature,
  formatError
} from './destination-media-lib.mjs';

const INBOX_DIR = path.join(process.cwd(), 'media-inbox');

function validate() {
  const errors = [];
  const warnings = [];
  const fileHashes = new Map();
  const slugRegions = new Map();

  let totalDestinations = 0;
  let totalVideos = 0;
  let totalPosters = 0;

  const counts = { north: 0, east: 0, west: 0, south: 0, islands: 0 };

  if (!fs.existsSync(INBOX_DIR)) {
    console.error(formatError(`Inbox directory not found: ${INBOX_DIR}`));
    process.exit(1);
  }

  const regions = fs.readdirSync(INBOX_DIR, { withFileTypes: true });

  for (const dirent of regions) {
    if (!dirent.isDirectory()) continue;
    const regionName = dirent.name;

    if (!ALLOWED_REGIONS.includes(regionName)) {
      errors.push(formatError(`Unrecognized regional folder: ${regionName}`));
      continue;
    }

    const regionDir = path.join(INBOX_DIR, regionName);
    const files = fs.readdirSync(regionDir, { withFileTypes: true });
    
    // Group files by slug
    const groups = new Map();

    for (const file of files) {
      if (file.isDirectory()) {
        errors.push(formatError(`Unexpected subfolder in region: ${file.name}`));
        continue;
      }
      
      const fileName = file.name;
      if (fileName === '.gitkeep') continue;
      const ext = path.extname(fileName);
      const extLower = ext.toLowerCase();
      const slug = path.basename(fileName, ext);
      
      if (ext !== extLower) {
        errors.push(formatError(`Non-lowercase extension: ${fileName}`));
      }

      if (!isValidSlug(slug)) {
        errors.push(formatError(`Invalid filename (must be lowercase-kebab-case): ${fileName}`));
      }

      if (!['.mp4', '.webp'].includes(extLower)) {
        errors.push(formatError(`Unsupported file type: ${fileName}`));
        continue;
      }
      
      if (!groups.has(slug)) groups.set(slug, { video: null, poster: null, files: [] });
      
      const group = groups.get(slug);
      group.files.push(file);

      if (extLower === '.mp4') {
        if (group.video) errors.push(formatError(`Duplicate video for slug ${slug}`, path.join(regionDir, group.video.name), path.join(regionDir, fileName)));
        else group.video = file;
      } else if (extLower === '.webp') {
        if (group.poster) errors.push(formatError(`Duplicate poster for slug ${slug}`, path.join(regionDir, group.poster.name), path.join(regionDir, fileName)));
        else group.poster = file;
      }
    }

    for (const [slug, group] of groups.entries()) {
      if (group.video && !group.poster) {
        errors.push(formatError(`Video without a poster: ${group.video.name}`));
        continue;
      }
      if (!group.video && group.poster) {
        errors.push(formatError(`Poster without a video: ${group.poster.name}`));
        continue;
      }
      if (group.video && group.poster) {
        if (slugRegions.has(slug)) {
           errors.push(formatError(`Same destination slug appearing in multiple regions: ${slug}`));
        } else {
           slugRegions.set(slug, regionName);
           counts[regionName]++;
           totalDestinations++;
        }
        
        // Validate individual files
        for (const f of group.files) {
          const filePath = path.join(regionDir, f.name);
          const stat = fs.statSync(filePath);
          if (stat.size === 0) {
            errors.push(formatError(`Empty file: ${f.name}`));
            continue;
          }
          
          if (f.name.toLowerCase().endsWith('.webp')) {
            totalPosters++;
            if (!checkWebPSignature(filePath)) errors.push(formatError(`Invalid WebP signature: ${f.name}`));
          } else if (f.name.toLowerCase().endsWith('.mp4')) {
            totalVideos++;
            if (!checkMP4Signature(filePath)) errors.push(formatError(`Invalid MP4 signature: ${f.name}`));
          }
          
          const hash = generateHash(filePath);
          if (fileHashes.has(hash)) {
            warnings.push(formatError(`Duplicate content detected`, fileHashes.get(hash), filePath));
          } else {
            fileHashes.set(hash, filePath);
          }
        }
      }
    }
  }

  if (warnings.length > 0) {
    console.warn("--- WARNINGS ---");
    warnings.forEach(w => console.warn(w));
  }

  if (errors.length > 0) {
    console.error("--- VALIDATION ERRORS ---");
    errors.forEach(e => console.error(e));
    process.exit(1);
  }

  console.log("Validation passed successfully.");
  console.log(`Destinations: ${totalDestinations}`);
  console.log(`Videos: ${totalVideos}`);
  console.log(`Posters: ${totalPosters}`);
  console.log(`North: ${counts.north}, East: ${counts.east}, West: ${counts.west}, South: ${counts.south}, Islands: ${counts.islands}`);
}

validate();
