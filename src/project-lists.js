// The menu's project list. It opens with the zoom into the right lens and pages through the projects six
// cards at a time (card order: PROJECT_ORDER in project-data.js). Kept apart from the write-ups so
// headset-view.js can know the list id without loading them. A second list would only need another
// entry here and a `list` id on its projects.
export const PROJECT_LISTS = {
  projects: { title: 'PROJECTS', label: 'Projects' },
};

export const isProjectList = id => Object.hasOwn(PROJECT_LISTS, id);

// Every menu button that opens with the zoom into the right lens: the project lists, the Experience
// timeline (experience-data.js), the Skills panel (skills-data.js), the Resume page (resume-data.js) and
// Contact (contact-data.js).
// `label` names it on Back pills and in the no-WebGL hint.
export const ZOOM_PANELS = {
  ...PROJECT_LISTS,
  about: { title: 'EXPERIENCE', label: 'Experience' },
  skills: { title: 'SKILLS', label: 'Skills' },
  resume: { title: 'RESUME', label: 'Resume' },
  contact: { title: 'CONTACT', label: 'Contact' },
};

export const isZoomPanel = id => Object.hasOwn(ZOOM_PANELS, id);
