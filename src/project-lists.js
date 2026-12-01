// The menu's two project lists. Each opens with the same zoom into the right lens; a project in
// project-data.js names the list it belongs to. Kept apart from the write-ups so headset-view.js can
// know the list ids without loading them.
export const PROJECT_LISTS = {
  'top-projects': { title: 'TOP PROJECTS', label: 'Top Projects' },
  projects: { title: 'PROJECTS', label: 'Projects' },
};

export const isProjectList = id => Object.hasOwn(PROJECT_LISTS, id);
