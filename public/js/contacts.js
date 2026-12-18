const contactForm = document.getElementById('contact-form');

function contactFieldError(input, message) {
  const field = input.closest('.field');
  if (!field) return;
  field.classList.add('has-error');
  let hint = field.querySelector('.field-error');
  if (!hint) {
    hint = document.createElement('span');
    hint.className = 'field-error';
    field.append(hint);
  }
  hint.textContent = message;
}

function clearContactError(input) {
  const field = input.closest('.field');
  if (!field) return;
  field.classList.remove('has-error');
  field.querySelector('.field-error')?.remove();
}

if (contactForm) {
  contactForm.noValidate = true;
  contactForm.addEventListener('input', event => {
    if (event.target.matches('input, textarea')) clearContactError(event.target);
  });
}

contactForm?.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const nameInput = form.querySelector('[name="name"]');
  const phoneInput = form.querySelector('[name="phone"]');
  const messageInput = form.querySelector('[name="message"]');
  const name = String(nameInput.value || '').trim();
  const phone = normalizePhone(phoneInput.value);
  const message = String(messageInput.value || '').trim();
  let firstInvalid = null;

  if (name.length < 2) {
    contactFieldError(nameInput, 'Введите имя – минимум 2 буквы');
    firstInvalid ||= nameInput;
  }
  if (!phone) {
    contactFieldError(phoneInput, 'Введите телефон в формате +7 922 877-29-77');
    firstInvalid ||= phoneInput;
  }
  if (message.length < 5) {
    contactFieldError(messageInput, 'Напиши сообщение – минимум 5 символов');
    firstInvalid ||= messageInput;
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await api('/api/contacts', {
      method: 'POST',
      body: JSON.stringify({ name, phone, message })
    });
    form.reset();
    toast('Сообщение отправлено. Скоро свяжемся с тобой.');
  } catch (error) {
    toast(error.message, true);
  } finally {
    button.disabled = false;
  }
});
