function bookingDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function bookingTime(value) {
  return String(value || '').slice(0, 5);
}

function bookingCard(booking) {
  return `<div class="booking-item">
    <div>
      <h3>${escapeHtml(booking.service_name)}</h3>
      <p>${bookingDate(booking.booking_date)}, ${bookingTime(booking.booking_time)}, ${formatPrice(booking.price)}</p>
    </div>
    <span class="status status-${escapeHtml(booking.status)}">${escapeHtml(statusLabel(booking.status))}</span>
  </div>`;
}

async function initProfile() {
  if (!getUser()) {
    location.href = '/login.html?next=%2Fprofile.html';
    return;
  }

  const nameEl = document.getElementById('profile-name');
  const phoneEl = document.getElementById('profile-phone');
  const avatarEl = document.getElementById('profile-avatar');
  const actions = document.getElementById('profile-actions');

  try {
    const user = await api('/api/auth/me');
    saveSession(getToken(), user);
    if (nameEl) nameEl.textContent = user.name;
    if (phoneEl) phoneEl.textContent = `${user.phone}${user.email ? ', ' + user.email : ''}`;
    if (avatarEl) avatarEl.textContent = String(user.name || 'M').slice(0, 1).toUpperCase();
    if (actions && user.role === 'admin' && !document.getElementById('admin-link')) {
      const link = document.createElement('a');
      link.id = 'admin-link';
      link.className = 'btn btn-ghost';
      link.href = '/admin.html';
      link.textContent = 'Админ-панель';
      actions.prepend(link);
    }
  } catch (error) {
    toast(error.message, true);
    location.href = '/login.html?next=%2Fprofile.html';
    return;
  }

  const list = document.getElementById('bookings-list');
  const counter = document.getElementById('bookings-count');
  try {
    const bookings = await api('/api/bookings/my');
    if (counter) counter.textContent = String(bookings.length);
    if (list) {
      list.innerHTML = bookings.length
        ? bookings.map(bookingCard).join('')
        : `<div class="empty-state">Записей пока нет. <a class="link-arrow" href="/services.html">Выбрать процедуру</a></div>`;
    }
  } catch (error) {
    if (list) list.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
  }
}

document.addEventListener('DOMContentLoaded', initProfile);
