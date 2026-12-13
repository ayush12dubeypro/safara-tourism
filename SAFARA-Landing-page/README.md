# SAFARA Landing Standalone

This is a completely independent, standalone React application representing the SAFARA Landing Page. 
It contains no dependencies on the parent SAFARA project, no React Router (it is a single-page app at `/`), and has its own completely isolated `package.json`, assets, and configuration.

## Setup & Running

```bash
# Install dependencies (only required ones)
npm install

# Run the development server
npm run dev

# Build for production
npm run build

# Preview the production build
npm run preview
```

## Adding a destination

1. Select the correct region (north, east, west, south, islands).
2. Add matching .mp4 and .webp files to media-inbox/<region>/.
3. Use identical lowercase kebab-case basenames (e.g., spiti-valley.mp4 and spiti-valley.webp).
4. Run validation: 
   ```bash
   npm run media:validate
   ```
5. Run import: 
   ```bash
   npm run media:import
   ```
6. Confirm the generated manifest at src/data/destinations.generated.json.

Commands:

```bash
npm run media:validate
npm run media:import
npm run media:sync
npm run build
```

* media-inbox is the staging input where you drop new raw files.
* public/media/destinations is the final browser runtime output directory.
* destinations.generated.json is automatically generated and should not be manually edited.
* destination-overrides.json is optional human-editable metadata (for custom names or subtitles).
* Inbox files are safely preserved by the importer (files are copied, not moved).
* Phase 2 will consume the generated manifest to populate UI components.
