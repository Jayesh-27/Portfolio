// The interactive contact card sits beside the message composer, or above it on a phone.
// Every value here is on the owner's resume.
export const CONTACT = {
  name: 'Jayesh Fatnani',
  role: 'Unity & XR Developer',
  email: 'jayeshgfatnani27@gmail.com',
  // The message box starts with this; the visitor carries on typing.
  opener: 'Hi Jayesh, I saw your portfolio and ',
  // The reply-to field: any way the owner can answer.
  replyLabel: 'Reply to',
  replyHint: 'Email, LinkedIn or phone',
  // The card's back: a QR code (made with OpenCV's encoder and checked with its decoder) for LinkedIn.
  qr: { image: '/img/contact/qr-linkedin.png', label: 'Scan for my LinkedIn', text: 'linkedin.com/in/jayesh27' },
  face: '/img/contact/face.webp', // on the card's front (the owner chose the photo, 2026-12-03)
  // The buttons on the card. `copy` copies the email address instead of opening anything;
  // `panel` opens that panel of the menu (its Back pill returns to Contact).
  tiles: [
    { label: 'LinkedIn', text: 'linkedin.com/in/jayesh27', url: 'https://www.linkedin.com/in/jayesh27', badge: 'in' },
    { label: 'GitHub', text: 'github.com/jayesh-27', url: 'https://github.com/jayesh-27', badge: 'github' }, // drawn as the GitHub mark
    { label: 'Copy email', copy: true },
    { label: 'Resume', text: 'Read my resume', panel: 'resume', badge: 'CV' },
  ],
};
