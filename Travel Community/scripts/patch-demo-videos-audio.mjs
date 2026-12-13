import fs from 'fs';
import path from 'path';

const demoPath = path.resolve('./src/features/shorts/data/travel-demo-videos.json');
const data = JSON.parse(fs.readFileSync(demoPath, 'utf8'));

// We have 17 reliable royalty-free test tracks
const numTracks = 17;
const tracks = Array.from({ length: numTracks }).map((_, i) => ({
  audioMode: "soundtrack",
  audioUrl: `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${i + 1}.mp3`,
  audio: {
    title: `Ambient Journey ${i + 1}`,
    artist: "SoundHelix",
    provider: "SoundHelix Open API",
  }
}));

const updatedData = data.map((short, index) => {
  // Use index to deterministically assign a track, avoiding consecutive dupes
  const track = tracks[index % numTracks];
  return {
    ...short,
    audioMode: track.audioMode,
    audioUrl: track.audioUrl,
    audio: track.audio
  };
});

fs.writeFileSync(demoPath, JSON.stringify(updatedData, null, 2), 'utf8');
console.log('Successfully patched audio fields to', updatedData.length, 'videos');
