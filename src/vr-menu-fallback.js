import { FEATURED, projectPreview } from './project-data.js';
import { RESUME_SHEET } from './resume-data.js';
import './vr-menu-fallback.css';

// A single accessible menu for touch devices and browsers without a 3D renderer.
// Real links share the project browser, history, media and keyboard navigation.
export function createMenuFallback({ view, exit }) {
  const hub = document.createElement('div');
  hub.className = 'xr-hub';
  hub.hidden = true;
  const previews = Object.keys(FEATURED).map(id => {
    const { image, contain } = projectPreview(id);
    return `<img src="${image}" alt="" class="${contain ? 'contain' : ''}">`;
  });
  hub.innerHTML = `
    <div class="xr-panel">
      <header>
        <div><strong>Jayesh Fatnani</strong><span>Unity &amp; XR Developer</span></div>
        <button type="button" class="exit-vr">Exit VR <span aria-hidden="true">×</span></button>
      </header>
      <nav aria-label="Portfolio menu">
        <a href="#projects" class="xr-projects">
          <div aria-hidden="true">${previews.join('')}</div>
          <strong>Projects</strong>
        </a>
        <a href="#experience">
          <svg viewBox="0 0 100 36" aria-hidden="true">
            <path d="M6 25 H20 C33 25 27 8 44 8 H56 C73 8 67 25 80 25 H94" fill="none" stroke="currentColor" stroke-width="2"/>
            <circle cx="6" cy="25" r="4"/><circle cx="50" cy="8" r="5"/><circle cx="94" cy="25" r="4"/>
          </svg>
          <strong>Experience</strong>
        </a>
        <a href="#skills"><div class="xr-badges" aria-hidden="true"><span>Unity</span><span>C#</span><span>XR</span></div><strong>Skills</strong></a>
        <a href="#contact"><span class="xr-message" aria-hidden="true">•••</span><strong>Contact</strong></a>
        <a href="#resume"><img class="xr-sheet" src="${RESUME_SHEET.image}" alt=""><strong>Resume</strong></a>
      </nav>
    </div>
    <p role="status" hidden>For a 3D controller, try enabling graphics acceleration.</p>`;
  view.append(hub);
  hub.querySelector('button').addEventListener('click', exit);
  const hint = hub.querySelector('p');
  let timer;
  let hinted = false;
  return {
    show(suggestAcceleration) {
      hub.hidden = false;
      hub.scrollTop = 0;
      view.classList.add('direct-view');
      if (suggestAcceleration && !hinted) {
        hinted = true;
        hint.hidden = false;
        timer = setTimeout(() => { hint.hidden = true; }, 5000);
      }
    },
    hide() {
      clearTimeout(timer);
      hint.hidden = true;
      hub.hidden = true;
      view.classList.remove('direct-view');
    },
  };
}
