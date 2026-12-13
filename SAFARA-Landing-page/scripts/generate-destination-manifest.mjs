import fs from 'node:fs';
import path from 'node:path';
import { ALLOWED_REGIONS, generateDisplayName, deterministicSort, formatError } from './destination-media-lib.mjs';

const PUBLIC_MEDIA_DIR = path.join(process.cwd(), 'public', 'media', 'destinations');
const DATA_DIR = path.join(process.cwd(), 'src', 'data');
const OVERRIDES_FILE = path.join(DATA_DIR, 'destination-overrides.json');
const MANIFEST_FILE = path.join(DATA_DIR, 'destinations.generated.json');

function generateManifest() {
  if (!fs.existsSync(PUBLIC_MEDIA_DIR)) {
    console.error("Public media directory does not exist. Please run import first.");
    process.exit(1);
  }

  let overrides = {};
  if (fs.existsSync(OVERRIDES_FILE)) {
    try {
      overrides = JSON.parse(fs.readFileSync(OVERRIDES_FILE, 'utf8'));
    } catch (e) {
      console.error(formatError("Failed to parse destination-overrides.json", OVERRIDES_FILE));
      process.exit(1);
    }
  }

  const manifest = {
    north: [],
    east: [],
    west: [],
    south: [],
    islands: []
  };

  const regions = fs.readdirSync(PUBLIC_MEDIA_DIR, { withFileTypes: true });
  for (const dirent of regions) {
    if (!dirent.isDirectory()) continue;
    const regionName = dirent.name;
    
    if (!ALLOWED_REGIONS.includes(regionName)) {
       console.warn(`Ignoring unknown region folder in public media: ${regionName}`);
       continue;
    }

    const regionDir = path.join(PUBLIC_MEDIA_DIR, regionName);
    const destinationFolders = fs.readdirSync(regionDir, { withFileTypes: true });

    for (const destDir of destinationFolders) {
      if (!destDir.isDirectory()) continue;
      const slug = destDir.name;
      
      const posterPath = path.join(regionDir, slug, 'poster.webp');
      const videoPath = path.join(regionDir, slug, 'video.mp4');

      if (!fs.existsSync(posterPath) || !fs.existsSync(videoPath)) {
        console.error(formatError(`Incomplete pair in final output for slug: ${slug}`, posterPath, videoPath));
        process.exit(1);
      }

      const override = overrides[slug] || {};
      const name = override.name || generateDisplayName(slug);
      
      const entry = {
        id: slug,
        slug: slug,
        name: name,
        subtitle: override.subtitle !== undefined ? override.subtitle : "",
        alt: override.alt || `Travel destination view of ${name}`,
        region: regionName,
        poster: `/media/destinations/${regionName}/${slug}/poster.webp`,
        video: `/media/destinations/${regionName}/${slug}/video.mp4`,
        order: override.order,
        enabled: override.enabled !== undefined ? override.enabled : true
      };

      manifest[regionName].push(entry);
    }
  }

  // Sort each region deterministically
  for (const region of ALLOWED_REGIONS) {
    manifest[region].sort(deterministicSort);
    // clean up undefined order to avoid cluttering JSON
    manifest[region].forEach(entry => {
      if (entry.order === undefined) {
         delete entry.order;
      }
    });
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  
  const tempManifestPath = MANIFEST_FILE + '.tmp';
  fs.writeFileSync(tempManifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  fs.renameSync(tempManifestPath, MANIFEST_FILE);
  
  console.log(`Manifest generated successfully at src/data/destinations.generated.json`);
}

generateManifest();
