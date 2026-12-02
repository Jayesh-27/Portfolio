// The Contact panel (the owner's pick, 2026-12-02: the card from design/contact-concepts.html concept A).
// Top: a message box that starts "Hi Jayesh, I saw your portfolio and " plus a reply-to field and Send
// (src/contact-send.js sends it to Telegram and email). Left: a business card that tilts toward the
// controller and flips to a QR code. Right: LinkedIn, GitHub, Email (copies the address) and Resume
// (opens the Resume panel; its Back returns here).
// Every value here is on the owner's resume.
export const CONTACT = {
  name: 'JAYESH FATNANI',
  role: 'XR Developer  ·  Unity  ·  Mixed reality',
  place: 'Mumbai, India',
  email: 'jayeshgfatnani27@gmail.com',
  // The message box starts with this; the visitor carries on typing.
  opener: 'Hi Jayesh, I saw your portfolio and ',
  // The reply-to field: any way the owner can answer.
  replyLabel: 'HOW DO I REACH YOU?',
  replyHint: 'Email, LinkedIn or phone number',
  // The card's back: a QR code (made with OpenCV's encoder and checked with its decoder) for LinkedIn.
  qr: { image: '/img/contact/qr-linkedin.png', label: 'Scan for my LinkedIn', text: 'linkedin.com/in/jayesh27' },
  face: '/img/contact/face.webp', // on the card's front (the owner chose the photo, 2026-12-03)
  // The 2 x 2 buttons, in reading order. `copy` copies the email address instead of opening anything;
  // `panel` opens that panel of the menu (its Back pill returns to Contact).
  tiles: [
    { label: 'LinkedIn', text: 'linkedin.com/in/jayesh27', url: 'https://www.linkedin.com/in/jayesh27', badge: 'in' },
    { label: 'GitHub', text: 'github.com/jayesh-27', url: 'https://github.com/jayesh-27', badge: 'github' }, // drawn as the GitHub mark
    { label: 'Email', text: 'Copy my address', copy: true, badge: '@' },
    { label: 'Resume', text: 'Read my resume', panel: 'resume', badge: 'CV' },
  ],
};
