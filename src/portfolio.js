import { FEATURED, PROJECT_DETAILS, PROJECT_GROUPS, projectPreview } from './project-data.js';
import { EXPERIENCE } from './experience-data.js';
import { PROJECT_KINDS, SKILLS } from './skills-data.js';
import { CONTACT } from './contact-data.js';
import { sendContact } from './contact-send.js';
import { RESUME_FILE, RESUME_PDF, RESUME_SHEET } from './resume-data.js';
import { clipURL, preloadPortfolio } from './project-media.js';
import './portfolio.css';

// Use the same optical centre for arrows at different font sizes and weights.
function arrow(direction) {
  return `<svg class="action-arrow ${direction}" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 12h18m-7-7 7 7-7 7" />
  </svg>`;
}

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
  return `<a href="${url}" target="_blank" rel="noopener">${label} ${arrow('external')}</a>`;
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
            poster="${page.image}" src="${clipURL(page.video)}" aria-label="${page.caption}"></video>`
        : `<img src="${page.image}" alt="${page.caption}" />`}
      <figcaption>${page.caption}</figcaption>
    </figure>
  </section>`;
}

const copyEmail = '<button type="button" data-copy-email aria-live="polite">Copy email</button>';

const sections = {
  projects: {
    title: 'Projects',
    render: () => PROJECT_GROUPS.map(group => `
      <section class="entry collection">
        <h3>${group.title}</h3>
        <div class="work-grid">${group.ids.map(id => card(id)).join('')}</div>
      </section>`).join(''),
  },
  experience: {
    title: 'Experience',
    render: () => [...EXPERIENCE].reverse().map(({ card }) => `
      <section class="entry milestone">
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
      <details class="skill-row" data-skill="${skill.id}">
        <summary><strong>${skill.name}</strong>
          <span>${skill.projects.length} ${skill.projects.length === 1 ? 'project' : 'projects'}</span>
        </summary>
        <p>${skill.line}</p>
        <div class="actions">${projectLinks(skill.projects)}</div>
      </details>`).join(''),
  },
  resume: {
    title: 'Resume',
    render: () => `<div class="actions">
      ${external(RESUME_PDF, 'Open PDF')}
      <a href="${RESUME_PDF}" download="${RESUME_FILE}">Download PDF ${arrow('down')}</a>
    </div>
    <div class="resume-view">
      <button type="button" aria-label="Zoom resume" aria-pressed="false">
        <img class="resume-page" src="${RESUME_SHEET.image}" alt="Jayesh Fatnani’s one-page resume. Open the PDF for accessible text.">
      </button>
    </div>`,
  },
  contact: {
    title: 'Contact',
    render: direct => `<div class="contact-links">
      ${direct ? `<div class="xr-profile">
        <img src="${CONTACT.face}" alt=""><div><strong>${CONTACT.name}</strong><p>${CONTACT.role}</p></div>
      </div>` : ''}
      <div class="email-actions">
        <a href="mailto:${CONTACT.email}"><span>${CONTACT.email}</span> ${arrow('external')}</a>
        ${direct ? '' : copyEmail}
      </div>
      <div class="contact-actions">
        ${CONTACT.tiles.filter(tile => tile.url).map(tile => external(tile.url, tile.label)).join('')}
        ${direct ? copyEmail : ''}
        ${external(RESUME_PDF, 'Resume')}
      </div>
    </div>${direct ? `
    <form class="xr-form">
      <label>Message<textarea name="message" required minlength="8" maxlength="1000" rows="4">${CONTACT.opener}</textarea></label>
      <label>${CONTACT.replyLabel}<input name="reply" required minlength="3" maxlength="200" placeholder="${CONTACT.replyHint}"></label>
      <button type="submit">Send ${arrow('forward')}</button><output role="status"></output>
    </form>` : ''}`,
  },
};

export function setupPortfolio() {
  window.addEventListener('load', preloadPortfolio, { once: true });
  document.querySelector('.featured .work-grid').innerHTML =
    Object.entries(FEATURED).map(([id, line]) => card(id, line)).join('');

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
    back.innerHTML = arrow('backward') + sections[parent].title;
    title.textContent = project ? project.card.label : section.title;
    body.innerHTML = project ? project.pages.map(projectPage).join('') : section.render(Boolean(document.querySelector('.direct-view')));
    // Let the first tap continue the greeting. A second tap can edit anywhere.
    const message = body.querySelector('textarea[name="message"]');
    if (message) {
      const append = () => {
        if (message.value === CONTACT.opener) message.setSelectionRange(message.value.length, message.value.length);
      };
      message.addEventListener('focus', append, { once: true });
      message.addEventListener('click', append, { once: true });
    }
    if (!dialog.open) dialog.showModal();
    for (const row of body.querySelectorAll('.skill-row')) {
      row.open = history.state?.expanded?.includes(row.dataset.skill) ?? false;
    }
    body.scrollTop = history.state?.scroll || 0;
    const previous = history.state?.focus;
    const scope = history.state?.skill ? body.querySelector(`[data-skill="${CSS.escape(history.state.skill)}"]`) : body;
    const focus = previous && scope?.querySelector(`a[href="#${CSS.escape(previous)}"]`);
    (focus || title).focus({ preventScroll: true });
  }

  body.addEventListener('click', async event => {
    const zoom = event.target.closest('.resume-view button');
    if (zoom) {
      zoom.setAttribute('aria-pressed', String(zoom.getAttribute('aria-pressed') !== 'true'));
      return;
    }
    const button = event.target.closest('[data-copy-email]');
    if (!button) return;
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      button.textContent = 'Copied';
    } catch {
      if (!button.isConnected) return;
      window.getSelection().selectAllChildren(body.querySelector('.email-actions span'));
      button.textContent = 'Email selected';
    }
    setTimeout(() => { button.textContent = 'Copy email'; }, 2500);
  });

  body.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.target;
    const output = form.querySelector('output');
    const button = form.querySelector('button');
    if (button.disabled) return;
    const { message, reply } = Object.fromEntries(new FormData(form));
    const greeting = CONTACT.opener.trim();
    const text = message.trim();
    if (text.startsWith(greeting) && text.slice(greeting.length).trim().length < 4) {
      output.textContent = 'Please add a few words after the greeting.';
      form.elements.message.focus();
      return;
    }
    if (text.length < 8 || reply.trim().length < 3) {
      output.textContent = 'Please add a message and a way to reach you.';
      return;
    }
    button.disabled = true;
    output.textContent = 'Sending…';
    const result = await sendContact({ message, reply }).catch(() => ({ ok: false }));
    if (result.ok) form.reset();
    output.textContent = result.ok ? 'Sent. Thanks, I’ll get back to you soon.'
      : `Couldn’t send the message. Please email me at ${CONTACT.email}.`;
    button.disabled = false;
  });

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
      const expanded = [...body.querySelectorAll('.skill-row[open]')].map(row => row.dataset.skill);
      const skill = link.closest('.skill-row')?.dataset.skill;
      history.replaceState({ ...state, scroll: body.scrollTop, focus: link.hash.slice(1), skill, expanded }, '');
    }
    if (link === back) history.replaceState({ depth: state.depth }, '', link.hash);
    else history.pushState(next, '', link.hash);
    render();
  }
  document.querySelector('.hero').addEventListener('click', navigate);
  document.querySelector('.headset-view').addEventListener('click', navigate);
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
