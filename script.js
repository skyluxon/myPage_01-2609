// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const nav = document.getElementById('nav');

navToggle.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(isOpen));
});

nav.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', () => {
    nav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  });
});

// Scroll-spy active nav link
const sections = ['about', 'courses', 'career', 'education', 'contact']
  .map(id => document.getElementById(id))
  .filter(Boolean);
const navLinks = Array.from(document.querySelectorAll('.nav-link'));

const setActive = (id) => {
  navLinks.forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
  });
};

if ('IntersectionObserver' in window && sections.length) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) setActive(entry.target.id);
    });
  }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });

  sections.forEach(section => observer.observe(section));
}

// Contact form → real email send with no backend.
// Static hosting has no server, so links that just "hand off" to the
// visitor's own mail client (mailto:) or Gmail-in-a-new-tab are unreliable —
// they silently fail if the visitor has no default mail app, or isn't
// logged into Gmail in that browser. The only way to guarantee actual
// delivery regardless of the visitor's setup is a backend email API call.
// This uses Web3Forms (free, keyless signup — just verify an inbox to get
// an access key at https://web3forms.com/) via a plain fetch: the request
// goes straight to Web3Forms' server, which emails CONTACT_EMAIL directly.
//
// Until WEB3FORMS_ACCESS_KEY below is set to a real key, submissions fall
// back to copying the message to the clipboard so nothing is lost.
const CONTACT_EMAIL = 'joonay3@gmail.com';
const WEB3FORMS_ACCESS_KEY = '624110f1-bcb7-4396-962f-dac9aff17777';

const form = document.getElementById('contactForm');
const formNote = document.getElementById('formNote');

// Plain "copy the address" button — works with zero dependencies, in any
// browser, regardless of mail client or Gmail login state.
const copyEmailBtn = document.getElementById('copyEmailBtn');
if (copyEmailBtn) {
  copyEmailBtn.addEventListener('click', async () => {
    const email = copyEmailBtn.dataset.email;
    const original = copyEmailBtn.textContent;
    try {
      await navigator.clipboard.writeText(email);
      copyEmailBtn.textContent = '복사되었습니다 ✓';
    } catch {
      copyEmailBtn.textContent = email;
    }
    setTimeout(() => { copyEmailBtn.textContent = original; }, 2000);
  });
}

function buildMessage(data) {
  const subject = `[포트폴리오 문의] ${data.type || '일반 문의'} - ${data.name}`;
  const body = [
    `이름: ${data.name}`,
    `소속: ${data.org || '-'}`,
    `이메일: ${data.email}`,
    `문의 유형: ${data.type || '-'}`,
    '',
    '메시지:',
    data.message
  ].join('\n');
  return { subject, body };
}

function fallbackToClipboard(subject, body) {
  const plain = `받는 사람: ${CONTACT_EMAIL}\n제목: ${subject}\n\n${body}`;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(plain).catch(() => {});
  }
  formNote.textContent =
    `자동 전송이 아직 연결되지 않아, 문의 내용을 클립보드에 복사해두었습니다. ` +
    `${CONTACT_EMAIL} 으로 직접 붙여넣어 보내주시거나, 아래 "메일 앱으로 열기"를 눌러주세요.`;
  formNote.classList.add('success');
}

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      formNote.textContent = '필수 항목을 확인해주세요.';
      formNote.classList.remove('success');
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    const { subject, body } = buildMessage(data);
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalLabel = submitBtn.textContent;

    if (!WEB3FORMS_ACCESS_KEY) {
      fallbackToClipboard(subject, body);
      form.reset();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '보내는 중…';

    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject,
          name: data.name,
          email: data.email,
          message: body
        })
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message || 'send failed');

      formNote.textContent = `문의가 정상적으로 전송되었습니다. 확인 후 ${CONTACT_EMAIL} 에서 회신드립니다.`;
      formNote.classList.add('success');
      form.reset();
    } catch (err) {
      fallbackToClipboard(subject, body);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}
