'use strict';

const projects = document.querySelectorAll('[data-topic]');
const filters = document.querySelectorAll('[data-filter]');

for (const button of filters) {
  button.addEventListener('click', () => {
    const topic = button.dataset.filter;
    for (const item of filters) {
      item.setAttribute('aria-pressed', String(item === button));
    }
    for (const project of projects) {
      project.hidden = topic !== 'all' && project.dataset.topic !== topic;
    }
  });
}

document.getElementById('printResumeBtn').addEventListener('click', () => window.print());

const emailText = document.getElementById('emailText').textContent.trim();
const copyButton = document.getElementById('copyEmailBtn');
copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(emailText);
    copyButton.textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(document.getElementById('emailText'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      // Leave the address selected when clipboard access is blocked.
    }
    if (copied) selection.removeAllRanges();
    copyButton.textContent = copied ? 'Copied' : 'Address selected for copying';
  }
  setTimeout(() => { copyButton.textContent = 'Copy address'; }, 2800);
});

const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');

contactForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('senderName').value.trim();
  const email = document.getElementById('senderEmail').value.trim();
  const message = document.getElementById('senderMessage').value.trim();

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!name || !email || !message) {
    formStatus.textContent = 'Please fill in each field.';
    formStatus.className = 'form-status error';
    return;
  }

  if (!emailPattern.test(email)) {
    formStatus.textContent = 'Please enter a valid email address.';
    formStatus.className = 'form-status error';
    return;
  }

  const subject = encodeURIComponent(`Portfolio message from ${name}`);
  const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
  formStatus.textContent = 'Finish sending in your email app.';
  formStatus.className = 'form-status success';

  window.location.href = `mailto:${emailText}?subject=${subject}&body=${body}`;
  // Keep the draft in the form in case no mail client opens.
});

