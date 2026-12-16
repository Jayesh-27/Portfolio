import { PROJECT_DETAILS, PROJECT_ORDER, projectPreview } from './project-data.js';
import { EXPERIENCE } from './experience-data.js';
import { PROJECT_KINDS, SKILLS } from './skills-data.js';
import { CONTACT } from './contact-data.js';
import { RESUME_PDF } from './resume-data.js';
import './portfolio.css';

const featured = {
  'project-party-games': 'Two-player games on Quest',
  'project-strangechess': 'Chess engine built in C#',
  'project-fitverse': 'Boxing workouts in VR',
};

// Only static, locally authored portfolio data goes into these templates.
function card(id, description = PROJECT_KINDS[id]) {
  const { card } = PROJECT_DETAILS[id];
  const { image, contain } = projectPreview(id);
  const fit = contain ? ' full-frame' : '';
  return `<a class="work" href="#${id}">
    <div class="thumbnail${fit}" style="--screenshot: url('${image}')"><img src="${image}" alt="" /></div>
    <div><h3>${card.label} <span aria-hidden="true">↗</span></h3><p>${description}</p></div>
  </a>`;
}

function projectLinks(ids = []) {
  return ids.map(id => `<a href="#${id}">${PROJECT_DETAILS[id].card.label}</a>`).join('');
}

function external(url, label) {
  return `<a href="${url}" target="_blank" rel="noopener">${label} ↗</a>`;
}

function bullets(items) {
  if (!items?.length) return '';
  return '<ul>' + items.map(item => `<li>${typeof item === 'string' ? item :
    `<strong>${item.term}</strong> ${item.text}`}</li>`).join('') + '</ul>';
}

function projectPage(page) {
  return `<section class="project-page">
    <div>
      <h3>${page.heading}</h3>
      ${page.lead ? `<p>${page.lead}</p>` : ''}
      ${page.stats?.map(stat => `<strong class="stat">${stat.value} ${stat.label}</strong>`).join('') ?? ''}
      ${bullets(page.bullets)}
      ${page.sections?.map(section => `
        ${section.heading ? `<h4>${section.heading}</h4>` : ''}
        ${section.text ? `<p>${section.text}</p>` : ''}
        ${bullets(section.bullets)}`).join('') ?? ''}
      <div class="actions">${page.links?.map(link => external(link.url, link.label)).join('') ?? ''}</div>
    </div>
    <figure>
      ${page.video && !matchMedia('(prefers-reduced-motion: reduce)').matches
        ? `<video autoplay loop muted playsinline preload="auto" disablepictureinpicture disableremoteplayback
            poster="${page.image}" src="${page.video}" aria-label="${page.caption}"></video>`
        : `<img src="${page.image}" alt="${page.caption}" />`}
      <figcaption>${page.caption}</figcaption>
    </figure>
  </section>`;
}

const sections = {
  projects: {
    title: 'Projects',
    render: () => `<div class="work-grid">${PROJECT_ORDER.map(id => card(id)).join('')}</div>`,
  },
  experience: {
    title: 'Experience',
    render: () => [...EXPERIENCE].reverse().map(({ card }) => `
      <section class="entry">
        <p>${card.kicker}</p>
        <h3>${card.title}</h3>
        <strong>${card.org}</strong>
        ${bullets(card.bullets)}
        <div class="actions">${projectLinks(card.projects)}</div>
      </section>`).join(''),
  },
  skills: {
    title: 'Skills',
    render: () => SKILLS.map(skill => `
      <section class="entry">
        <h3>${skill.name}</h3>
        <p>${skill.line}</p>
        <div class="actions">${projectLinks(skill.projects)}</div>
      </section>`).join(''),
  },
  contact: {
    title: 'Contact',
    render: () => `<div class="contact-links">
      <a href="mailto:${CONTACT.email}">${CONTACT.email} ↗</a>
      ${CONTACT.tiles.filter(tile => tile.url).map(tile => external(tile.url, tile.label)).join('')}
      ${external(RESUME_PDF, 'Resume')}
    </div>`,
  },
};

export function setupPortfolio() {
  document.querySelector('.featured .work-grid').innerHTML =
    Object.entries(featured).map(([id, line]) => card(id, line)).join('');

  const dialog = document.querySelector('.browser');
  const title = dialog.querySelector('h2');
  const body = dialog.querySelector('.panel-body');
  const back = dialog.querySelector('.panel-back');
  const close = dialog.querySelector('.close');

  // Keep real fragment links for sharing. One history entry per view lets Back
  // return to the same card in a long list, even when arriving via Skills.
  function render() {
    const id = location.hash.slice(1);
    const project = Object.hasOwn(PROJECT_DETAILS, id) && PROJECT_DETAILS[id];
    const section = Object.hasOwn(sections, id) && sections[id];
    if (!project && !section) {
      dialog.close();
      body.replaceChildren();
      return;
    }
    const parent = history.state?.parent || 'projects';
    back.hidden = !project;
    back.href = '#' + parent;
    back.textContent = '← ' + sections[parent].title;
    title.textContent = project ? project.card.label : section.title;
    body.innerHTML = project ? project.pages.map(projectPage).join('') : section.render();
    if (!dialog.open) dialog.showModal();
    body.scrollTop = history.state?.scroll || 0;
    const previous = history.state?.focus;
    const focus = previous && body.querySelector(`a[href="#${CSS.escape(previous)}"]`);
    (focus || title).focus({ preventScroll: true });
  }

  function navigate(event) {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link === back && history.state?.parent) {
      history.back();
      return;
    }
    const state = history.state ?? {};
    const next = { depth: (state.depth || 0) + 1 };
    if (dialog.open && link !== back) {
      next.parent = location.hash.slice(1);
      history.replaceState({ ...state, scroll: body.scrollTop, focus: link.hash.slice(1) }, '');
    }
    if (link === back) history.replaceState({ depth: state.depth }, '', link.hash);
    else history.pushState(next, '', link.hash);
    render();
  }
  document.querySelector('.hero').addEventListener('click', navigate);
  dialog.addEventListener('click', navigate);

  function dismiss() {
    if (history.state?.depth) history.go(-history.state.depth);
    else {
      history.replaceState(null, '', location.pathname + location.search);
      render();
    }
  }
  close.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (!back.hidden && history.state?.parent) history.back();
    else dismiss();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dismiss();
  });
  // Give a direct link the same home destination as a link opened from the hero.
  const initial = location.hash.slice(1);
  if (!history.state?.depth && (Object.hasOwn(sections, initial) || Object.hasOwn(PROJECT_DETAILS, initial))) {
    history.replaceState(null, '', location.pathname + location.search);
    history.pushState({ depth: 1 }, '', '#' + initial);
  }
  addEventListener('popstate', render);
  render();
}
