// The Resume button: the same zoom as Projects opens a page of its own: the resume as a large sheet
// that scrolls (drag it, mouse wheel, Up / Down keys), with two buttons beside it (under it on a phone): one
// opens the PDF in a new tab, one downloads it. Without the 3D menu, the button opens the PDF directly.
//
// The PDF is the owner's latest resume ("Jayesh Resume.pdf", October 2026) copied to public/resume/.
// The sheet is its page rendered with MiKTeX's pdftoppm at 170 dpi: when the PDF changes, replace both.

export const RESUME_PDF = '/resume/Jayesh_Fatnani_Resume.pdf';
export const RESUME_FILE = 'Jayesh_Fatnani_Resume.pdf';

export const RESUME_SHEET = {
  image: '/img/resume/page-1.webp',
  heading: 'My resume',
  lead: 'Drag or scroll to read it, or open the PDF.',
  links: [
    { label: 'Read it', text: 'Open the PDF', url: RESUME_PDF },
    { label: 'Download', text: 'Save the PDF', url: RESUME_PDF, download: RESUME_FILE },
  ],
};
