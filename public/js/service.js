const serviceSlug = new URLSearchParams(location.search).get('slug');

function localDateISO(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function timeOptions() {
  const slots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];
  return slots.map(time => `<option value="${time}">${time}</option>`).join('');
}

function isPastSlot(date, time) {
  const moment = new Date(`${date}T${time}:00`);
  if (Number.isNaN(moment.getTime())) return true;
  return moment.getTime() <= Date.now();
}

function updateTimeSlots(dateInput, timeSelect) {
  if (!dateInput || !timeSelect) return;
  const today = localDateISO();
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  Array.from(timeSelect.options).forEach(option => {
    const [hours, minutes] = option.value.split(':').map(Number);
    option.disabled = dateInput.value === today && hours * 60 + minutes <= currentMinutes;
  });

  if (timeSelect.selectedOptions[0]?.disabled) {
    const next = Array.from(timeSelect.options).find(option => !option.disabled);
    timeSelect.value = next ? next.value : '';
  }
}

function bookingFieldError(input, message) {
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

function clearBookingError(input) {
  const field = input.closest('.field');
  if (!field) return;
  field.classList.remove('has-error');
  field.querySelector('.field-error')?.remove();
}

function bookingMarkup(service) {
  const user = getUser();
  return `<h1>${escapeHtml(service.name)}</h1>
    <div class="detail-meta">
      <span class="tag">${escapeHtml(service.category_name)}</span>
      <span class="tag">${service.duration_min} мин</span>
      <span class="tag">${starRow(service.rating || 5)} ${Number(service.review_count) ? `${Number(service.review_count)} отзывов` : 'новинка'}</span>
    </div>
    <p class="detail-desc">${escapeHtml(service.description)}</p>
    <div class="detail-price">${formatPrice(service.price)}${service.old_price ? `<del>${formatPrice(service.old_price)}</del>` : ''}</div>
    <div class="booking-card">
      <h3>Записаться</h3>
      <form id="booking-form">
        <div class="form-grid">
          <div class="field">
            <label for="booking-date">Дата</label>
            <input id="booking-date" type="date" name="booking_date" required>
          </div>
          <div class="field">
            <label for="booking-time">Время</label>
            <select id="booking-time" name="booking_time" required>${timeOptions()}</select>
          </div>
          <div class="field is-full">
            <label for="booking-comment">Комментарий</label>
            <textarea id="booking-comment" name="comment" placeholder="Например, удобнее после 18:00"></textarea>
          </div>
        </div>
        <button class="btn btn-terra btn-block" type="submit">Записаться ${icon('arrow')}</button>
        <p class="form-note">${user ? 'Заявка появится в личном кабинете.' : 'Для записи нужно <a href="/login.html?next=' + encodeURIComponent(location.pathname + location.search) + '">войти в аккаунт</a>.'}</p>
      </form>
    </div>`;
}

async function submitBooking(event, service) {
  event.preventDefault();
  if (!getUser()) {
    toast('Войдите, чтобы записаться', true);
    setTimeout(() => {
      location.href = `/login.html?next=${encodeURIComponent(location.pathname + location.search)}`;
    }, 700);
    return;
  }

  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  const dateInput = form.querySelector('[name="booking_date"]');
  const timeSelect = form.querySelector('[name="booking_time"]');
  const date = String(data.booking_date || '');
  const time = String(data.booking_time || '');
  let firstInvalid = null;

  if (!date) {
    bookingFieldError(dateInput, 'Выберите дату');
    firstInvalid ||= dateInput;
  }
  if (!time) {
    bookingFieldError(timeSelect, 'На сегодня свободных слотов уже нет – выберите другую дату');
    firstInvalid ||= timeSelect;
  } else if (date && isPastSlot(date, time)) {
    bookingFieldError(timeSelect, 'Это время уже прошло – выберите слот позже');
    firstInvalid ||= timeSelect;
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({ ...data, service_id: service.id })
    });
    form.reset();
    const today = localDateISO();
    if (dateInput) {
      dateInput.min = today;
      dateInput.value = today;
    }
    updateTimeSlots(dateInput, timeSelect);
    toast('Заявка отправлена. Мы свяжемся с тобой.');
  } catch (error) {
    toast(error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function initServicePage() {
  if (!serviceSlug) {
    location.href = '/services.html';
    return;
  }
  try {
    const service = await api(`/api/services/${encodeURIComponent(serviceSlug)}`);

    document.title = `${service.name} – My Body Room`;
    const media = $('#service-media');
    const info = $('#service-info');
    if (media) media.innerHTML = `<img src="${escapeHtml(service.image_url || '')}" alt="${escapeHtml(service.name)}">`;
    if (info) info.innerHTML = bookingMarkup(service);

    const dateInput = $('#booking-date');
    const timeSelect = $('#booking-time');
    const form = $('#booking-form');

    if (dateInput) {
      const today = localDateISO();
      dateInput.min = today;
      dateInput.value = today;
    }
    updateTimeSlots(dateInput, timeSelect);

    dateInput?.addEventListener('change', () => {
      clearBookingError(dateInput);
      clearBookingError(timeSelect);
      updateTimeSlots(dateInput, timeSelect);
    });
    timeSelect?.addEventListener('change', () => clearBookingError(timeSelect));
    form?.addEventListener('submit', event => submitBooking(event, service));
    initReveal();
  } catch (error) {
    const info = $('#service-info');
    if (info) info.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}. <a href="/services.html">Вернуться к услугам</a></div>`;
  }
}

document.addEventListener('DOMContentLoaded', initServicePage);
