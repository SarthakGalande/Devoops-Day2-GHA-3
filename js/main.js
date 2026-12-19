// Mobile menu
const btn = document.querySelector('.menu-btn');
const menu = document.querySelector('nav ul');
if (btn && menu) {
  btn.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });
}
// Footer year
const y = document.getElementById('year');
if (y) y.textContent = new Date().getFullYear();

// Contact form (demo only: opens the visitor's email app)
const form = document.getElementById('contact-form');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const msg = form.message.value.trim();
    const email = 'your.email@example.com'; // <-- change this
    const subject = encodeURIComponent('Message from ' + name);
    const body = encodeURIComponent(msg + '\n\nReply to: ' + form.email.value);
    document.getElementById('form-status').textContent = 'Opening your email app…';
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  });
}
