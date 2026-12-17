import { PROJECT_DETAILS, PROJECT_ORDER } from './project-data.js';
import { RESUME_PDF } from './resume-data.js';

// One copy per clip for both views, without keeping a decoder open for every project.
// Object URLs live only as long as this document. Until ready the original URL works.
const clips = new Map();
export const clipURL = src => clips.get(src) ?? src;

export function preloadPortfolio() {
  if (navigator.connection?.saveData) return;
  const pages = PROJECT_ORDER.flatMap(id => PROJECT_DETAILS[id].pages);
  const videos = new Set(pages.map(page => page.video).filter(Boolean));
  const queue = [...new Set(pages.map(page => page.image).filter(Boolean)), RESUME_PDF];
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) queue.push(...videos);

  // Keep portrait and navigation requests ahead of speculative media.
  async function worker() {
    while (queue.length) {
      const src = queue.shift();
      try {
        const response = await fetch(src, { priority: 'low', cache: 'force-cache' });
        if (!response.ok) continue;
        const blob = await response.blob();
        if (videos.has(src) && blob.type.startsWith('video/')) {
          clips.set(src, URL.createObjectURL(blob));
        }
      } catch {
        // A page can still request its own media normally after a connection drop.
      }
    }
  }
  worker();
  worker();
}
