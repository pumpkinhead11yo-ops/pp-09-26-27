const loginTabs = document.querySelectorAll('#auth-tabs .auth-tab');
const authForms = document.querySelectorAll('.auth-form');
const authTitle = document.getElementById('auth-title');
const AUTH_TITLES = {
  login: 'С возвращением',
  register: 'Приятно познакомиться'
};

function nextTarget(user) {
  const next = new URLSearchParams(location.search).get('next');
  if (next && next.startsWith('/')) return next;
  return user.role === 'admin' ? '/admin.html' : '/profile.html';
}

function switchAuthTab(name) {
  loginTabs.forEach(tab => tab.classList.toggle('is-active', tab.dataset.tab === name));
  authForms.forEach(form => form.classList.toggle('is-active', form.dataset.panel === name));
  if (authTitle) {
    authTitle.textContent = AUTH_TITLES[name] || AUTH_TITLES.login;
    authTitle.classList.toggle('is-register', name === 'register');
  }
  document.title = name === 'register' ? 'Регистрация – My Body Room' : 'Вход – My Body Room';
}

loginTabs.forEach(tab => {
  tab.addEventListener('click', () => switchAuthTab(tab.dataset.tab));
});

document.querySelectorAll('.auth-alt a').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    switchAuthTab(link.dataset.tab || 'register');
  });
});

function setFieldError(input, message) {
  const field = input?.closest('.field');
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

function clearFieldError(input) {
  const field = input?.closest('.field');
  if (!field) return;
  field.classList.remove('has-error');
  field.querySelector('.field-error')?.remove();
}

function validateRegister(form) {
  const nameInput = form.querySelector('[name="name"]');
  const phoneInput = form.querySelector('[name="phone"]');
  const emailInput = form.querySelector('[name="email"]');
  const passwordInput = form.querySelector('[name="password"]');
  const name = String(nameInput.value || '').trim();
  const phone = normalizePhone(phoneInput.value);
  const email = String(emailInput.value || '').trim();
  const password = String(passwordInput.value || '');
  let firstInvalid = null;

  if (name.length < 2) {
    setFieldError(nameInput, 'Введите имя – минимум 2 буквы');
    firstInvalid ||= nameInput;
  } else if (!/^[А-Яа-яЁёA-Za-z][А-Яа-яЁёA-Za-z\s'-]{1,59}$/.test(name)) {
    setFieldError(nameInput, 'Имя может содержать только буквы, пробел и дефис');
    firstInvalid ||= nameInput;
  }

  if (!phone) {
    setFieldError(phoneInput, 'Введите телефон в формате +7 922 877-29-77');
    firstInvalid ||= phoneInput;
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    setFieldError(emailInput, 'Введите корректный email');
    firstInvalid ||= emailInput;
  }

  if (password.length < 6) {
    setFieldError(passwordInput, 'Пароль должен быть не короче 6 символов');
    firstInvalid ||= passwordInput;
  } else if (password.length > 72) {
    setFieldError(passwordInput, 'Пароль должен быть короче 72 символов');
    firstInvalid ||= passwordInput;
  } else if (!/[A-Za-zА-Яа-яЁё]/.test(password) || !/\d/.test(password)) {
    setFieldError(passwordInput, 'Добавьте в пароль хотя бы одну букву и цифру');
    firstInvalid ||= passwordInput;
  }

  return {
    firstInvalid,
    payload: { name, phone, email, password }
  };
}

function validateLogin(form) {
  const phoneInput = form.querySelector('[name="phone"]');
  const passwordInput = form.querySelector('[name="password"]');
  const phone = normalizePhone(phoneInput.value);
  const password = String(passwordInput.value || '');
  let firstInvalid = null;

  if (!phone) {
    setFieldError(phoneInput, 'Введите телефон в формате +7 922 877-29-77');
    firstInvalid ||= phoneInput;
  }
  if (!password) {
    setFieldError(passwordInput, 'Введите пароль');
    firstInvalid ||= passwordInput;
  }

  return {
    firstInvalid,
    payload: { phone, password }
  };
}

async function submitAuth(event, mode) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const { firstInvalid, payload } = mode === 'register' ? validateRegister(form) : validateLogin(form);

  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  button.disabled = true;
  try {
    const result = await api(`/api/auth/${mode}`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    saveSession(result.token, result.user);
    toast(mode === 'login' ? `С возвращением, ${result.user.name}!` : 'Аккаунт создан. Добро пожаловать!');
    setTimeout(() => {
      location.href = nextTarget(result.user);
    }, 500);
  } catch (error) {
    toast(error.message, true);
    button.disabled = false;
  }
}

document.querySelectorAll('.auth-form').forEach(form => {
  form.noValidate = true;
  form.addEventListener('input', event => {
    if (event.target.matches('input')) clearFieldError(event.target);
  });
});

document.getElementById('login-form')?.addEventListener('submit', event => submitAuth(event, 'login'));
document.getElementById('register-form')?.addEventListener('submit', event => submitAuth(event, 'register'));

const existing = getUser();
if (existing) {
  switchAuthTab('login');
  document.querySelector('#login-phone').value = existing.phone || '';
}

switchAuthTab(new URLSearchParams(location.search).get('tab') === 'register' ? 'register' : 'login');
