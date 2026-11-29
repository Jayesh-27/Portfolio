export async function playPortraitIntro(video) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.hidden = true;
    return;
  }

  const finished = new Promise(resolve => {
    video.addEventListener('ended', resolve, { once: true });
    video.addEventListener('error', resolve, { once: true });
  });
  video.src = '/media/portrait-a609d390.mp4';
  try {
    await video.play();
    await finished;
  } catch {
    // Autoplay can be disabled by the browser.
  } finally {
    video.hidden = true;
  }
}
