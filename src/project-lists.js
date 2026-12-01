// The menu's project list. It opens with the zoom into the right lens and pages through the projects six
// cards at a time (card order: PROJECT_ORDER in project-data.js). Kept apart from the write-ups so
// headset-view.js can know the list id without loading them. A second list would only need another
// entry here and a `list` id on its projects.
export const PROJECT_LISTS = {
  projects: { title: 'PROJECTS', label: 'Projects' },
};

export const isProjectList = id => Object.hasOwn(PROJECT_LISTS, id);
