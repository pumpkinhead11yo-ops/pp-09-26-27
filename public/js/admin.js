const adm = {
  section: 'overview',
  services: [],
  categories: []
};

const ADM_TITLES = {
  overview: 'Обзор',
  services: 'Услуги',
  categories: 'Категории',
  bookings: 'Записи',
  reviews: 'Отзывы',
  contacts: 'Сообщения',
  users: 'Пользователи'
};

const ADM_STATUS = {
  new: 'Новая',
  confirmed: 'Подтверждена',
  done: 'Выполнена',
  cancelled: 'Отменена'
};

function admContent() {
  return document.getElementById('adm-content');
}

function admLoading() {
  admContent().innerHTML = '<div class="adm-loading">Загружаем данные…</div>';
}

function setNav(section) {
  document.querySelectorAll('#adm-nav button').forEach(button => {
    button.classList.toggle('is-active', button.dataset.section === section);
  });
  const title = document.getElementById('adm-title');
  if (title) title.textContent = ADM_TITLES[section] || 'Обзор';
  updatePrimary();
}

function updatePrimary() {
  const button = document.getElementById('adm-primary');
  if (!button) return;
  if (adm.section === 'services' || adm.section === 'overview') {
    button.hidden = false;
    button.textContent = 'Добавить услугу';
    button.onclick = () => openServiceForm(null);
  } else if (adm.section === 'categories') {
    button.hidden = false;
    button.textContent = 'Добавить категорию';
    button.onclick = () => openCategoryForm(null);
  } else if (adm.section === 'reviews') {
    button.hidden = false;
    button.textContent = 'Добавить отзыв';
    button.onclick = () => openReviewForm();
  } else {
    button.hidden = true;
    button.onclick = null;
  }
}

async function updateBadges() {
  try {
    const stats = await api('/api/admin/stats');
    const map = {
      'badge-services': stats.services,
      'badge-categories': stats.categories,
      'badge-bookings': stats.new_bookings,
      'badge-reviews': stats.reviews,
      'badge-contacts': stats.new_contacts,
      'badge-users': stats.users
    };
    Object.entries(map).forEach(([id, value]) => {
      const node = document.getElementById(id);
      if (node) node.textContent = String(value ?? 0);
    });
  } catch {}
}

function statCard(value, label, tone = '') {
  return `<div class="adm-stat${tone ? ' ' + tone : ''}"><b>${escapeHtml(String(value))}</b><span>${escapeHtml(label)}</span></div>`;
}

function statusTag(status) {
  return `<span class="status status-${escapeHtml(status)}">${escapeHtml(ADM_STATUS[status] || status)}</span>`;
}

function goButton(section, label) {
  return `<button class="btn btn-ghost" type="button" data-goto="${section}">${escapeHtml(label)}</button>`;
}

async function renderOverview() {
  admLoading();
  const [stats, bookings, contacts] = await Promise.all([
    api('/api/admin/stats'),
    api('/api/admin/bookings'),
    api('/api/admin/contacts')
  ]);
  const freshBookings = bookings.filter(item => item.status === 'new').slice(0, 5);
  const freshContacts = contacts.filter(item => item.status === 'new').slice(0, 5);

  admContent().innerHTML = `
    <div class="adm-stats">
      ${statCard(stats.services, 'услуг в каталоге')}
      ${statCard(stats.categories, 'категорий', 'is-sage')}
      ${statCard(stats.new_bookings, 'новых записей', 'is-terra')}
      ${statCard(stats.users, 'пользователей')}
      ${statCard(stats.reviews, 'отзывов', 'is-sage')}
      ${statCard(stats.new_contacts, 'новых сообщений', 'is-terra')}
      ${statCard(stats.bookings, 'записей всего')}
      ${statCard(stats.categories ? stats.services : 0, 'позиций на сайте')}
    </div>

    <div class="adm-split" style="margin-top:clamp(14px,1.8vw,24px)">
      <section class="adm-card">
        <div class="adm-card-head">
          <h2>Свежие записи</h2>
          ${goButton('bookings', 'Все записи')}
        </div>
        <div class="adm-list">
          ${freshBookings.length ? freshBookings.map(item => `
            <div class="adm-row is-compact">
              <div class="adm-title">
                <b>${escapeHtml(item.user_name)}, ${escapeHtml(item.service_name)}</b>
                <span>${formatDate(item.booking_date)}, ${String(item.booking_time).slice(0, 5)}, ${escapeHtml(item.user_phone)}</span>
              </div>
              ${statusTag(item.status)}
            </div>
          `).join('') : '<div class="adm-empty">Новых записей нет</div>'}
        </div>
      </section>

      <section class="adm-card">
        <div class="adm-card-head">
          <h2>Новые сообщения</h2>
          ${goButton('contacts', 'Все сообщения')}
        </div>
        <div class="adm-list">
          ${freshContacts.length ? freshContacts.map(item => `
            <div class="adm-row is-compact">
              <div class="adm-title">
                <b>${escapeHtml(item.name)}</b>
                <span>${escapeHtml(item.phone)}</span>
              </div>
              <span class="adm-mini is-on">новое</span>
            </div>
          `).join('') : '<div class="adm-empty">Новых сообщений нет</div>'}
        </div>
      </section>
    </div>
  `;
  updateBadges();
}

async function renderServices() {
  admLoading();
  const [services, categories] = await Promise.all([
    api('/api/admin/services'),
    api('/api/admin/categories')
  ]);
  adm.services = services;
  adm.categories = categories;

  admContent().innerHTML = `
    <section class="adm-card" style="margin-top:0">
      <div class="adm-card-head">
        <h2>${services.length} ${plural(services.length, 'услуга', 'услуги', 'услуг')}</h2>
        <button class="btn btn-terra" type="button" data-add-service>Добавить услугу</button>
      </div>
      <div class="adm-list">
        <div class="adm-row is-head">
          <span>Услуга</span><span>Категория</span><span>Цена</span><span>Действия</span>
        </div>
        ${services.length ? services.map(service => `
          <div class="adm-row">
            <div class="adm-media">
              <span class="adm-thumb"><img src="${escapeHtml(service.image_url || '')}" alt="" loading="lazy"></span>
              <span class="adm-title">
                <b>${escapeHtml(service.name)}</b>
                <span>${service.duration_min} мин, ${escapeHtml(service.slug)}</span>
              </span>
            </div>
            <span class="adm-cell">${escapeHtml(service.category_name)}</span>
            <span class="adm-cell is-price">${formatPrice(service.price)}</span>
            <div class="adm-actions">
              <span class="adm-tags">
                <span class="adm-mini ${service.is_active ? 'is-on' : 'is-off'}">${service.is_active ? 'на сайте' : 'скрыта'}</span>
                ${service.is_featured ? '<span class="adm-mini is-feature">хит</span>' : ''}
              </span>
              <a class="adm-icon-btn" href="/service.html?slug=${encodeURIComponent(service.slug)}" target="_blank" rel="noopener" aria-label="Открыть услугу">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg>
              </a>
              <button class="adm-icon-btn" type="button" data-edit-service="${service.id}" aria-label="Редактировать">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l11-11-4-4L4 16v4ZM13 5l4 4"/></svg>
              </button>
              <button class="adm-icon-btn is-danger" type="button" data-del-service="${service.id}" aria-label="Удалить">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/></svg>
              </button>
            </div>
          </div>
        `).join('') : '<div class="adm-empty">Услуг пока нет</div>'}
      </div>
    </section>
  `;
  updateBadges();
}

async function renderCategories() {
  admLoading();
  const categories = await api('/api/admin/categories');
  adm.categories = categories;

  admContent().innerHTML = `
    <section class="adm-card" style="margin-top:0">
      <div class="adm-card-head">
        <h2>${categories.length} ${plural(categories.length, 'категория', 'категории', 'категорий')}</h2>
        <button class="btn btn-terra" type="button" data-add-category>Добавить категорию</button>
      </div>
      <div class="adm-list">
        <div class="adm-row is-head">
          <span>Категория</span><span>Услуг</span><span>Порядок</span><span>Действия</span>
        </div>
        ${categories.length ? categories.map(category => `
          <div class="adm-row">
            <div class="adm-media">
              <span class="adm-thumb"><img src="${escapeHtml(category.image_url || '')}" alt="" loading="lazy"></span>
              <span class="adm-title">
                <b>${escapeHtml(category.name)}</b>
                <span>${escapeHtml(category.slug)}</span>
              </span>
            </div>
            <span class="adm-cell">${category.service_count}</span>
            <span class="adm-cell">${category.sort_order}</span>
            <div class="adm-actions">
              <button class="adm-icon-btn" type="button" data-edit-category="${category.id}" aria-label="Редактировать">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l11-11-4-4L4 16v4ZM13 5l4 4"/></svg>
              </button>
              <button class="adm-icon-btn is-danger" type="button" data-del-category="${category.id}" aria-label="Удалить">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/></svg>
              </button>
            </div>
          </div>
        `).join('') : '<div class="adm-empty">Категорий пока нет</div>'}
      </div>
    </section>
  `;
  updateBadges();
}

async function renderBookings() {
  admLoading();
  const bookings = await api('/api/admin/bookings');

  admContent().innerHTML = `
    <section class="adm-card" style="margin-top:0">
      <div class="adm-card-head">
        <h2>${bookings.length} ${plural(bookings.length, 'запись', 'записи', 'записей')}</h2>
        <span class="tag">${bookings.filter(item => item.status === 'new').length} новых</span>
      </div>
      <div class="adm-list">
        <div class="adm-row is-head">
          <span>Клиент и услуга</span><span>Дата</span><span>Статус</span><span>Действия</span>
        </div>
        ${bookings.length ? bookings.map(item => `
          <div class="adm-row">
            <div class="adm-title">
              <b>${escapeHtml(item.user_name)}, ${escapeHtml(item.service_name)}</b>
              <span>${escapeHtml(item.user_phone)}${item.comment ? ', ' + escapeHtml(item.comment) : ''}</span>
            </div>
            <span class="adm-cell">${formatDate(item.booking_date)}, ${String(item.booking_time).slice(0, 5)}</span>
            <span class="adm-cell">${statusTag(item.status)}</span>
            <div class="adm-actions">
              <select class="adm-select" data-booking-status="${item.id}" aria-label="Статус записи">
                ${Object.entries(ADM_STATUS).map(([value, label]) => `<option value="${value}"${item.status === value ? ' selected' : ''}>${label}</option>`).join('')}
              </select>
              <button class="adm-icon-btn is-danger" type="button" data-del-booking="${item.id}" aria-label="Удалить">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/></svg>
              </button>
            </div>
          </div>
        `).join('') : '<div class="adm-empty">Записей пока нет</div>'}
      </div>
    </section>
  `;
  updateBadges();
}

async function renderReviews() {
  admLoading();
  const reviews = await api('/api/admin/reviews');

  admContent().innerHTML = `
    <section class="adm-card" style="margin-top:0">
      <div class="adm-card-head">
        <h2>${reviews.length} ${plural(reviews.length, 'отзыв', 'отзыва', 'отзывов')}</h2>
        <span class="tag">${reviews.filter(item => !item.is_visible).length} скрыто</span>
      </div>
      <div class="adm-list">
        ${reviews.length ? reviews.map(item => `
          <div class="adm-row is-review">
            <div class="adm-media">
              <span class="profile-avatar" style="width:44px;height:44px;font-size:16px">${escapeHtml(String(item.author_name || 'Я').slice(0, 1).toUpperCase())}</span>
              <span class="adm-title">
                <b>${escapeHtml(item.author_name || 'Гость Яндекс Карт')}</b>
                <span>${item.review_url
                  ? `<a href="${escapeHtml(item.review_url)}" target="_blank" rel="noopener">${item.source === 'yandex' ? 'Яндекс Карты' : 'Сайт студии'}</a>`
                  : (item.source === 'yandex' ? 'Яндекс Карты' : 'Сайт студии')}</span>
              </span>
            </div>
            <div class="adm-cell">
              ${starRow(item.rating)}
              <p class="adm-rev-text" style="margin-top:4px">${escapeHtml(item.text)}</p>
            </div>
            <div class="adm-actions">
              <span class="adm-mini ${item.is_visible ? 'is-on' : 'is-off'}">${item.is_visible ? 'виден' : 'скрыт'}</span>
              <button class="adm-icon-btn" type="button" data-toggle-review="${item.id}" data-visible="${item.is_visible}" aria-label="Показать или скрыть">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button class="adm-icon-btn is-danger" type="button" data-del-review="${item.id}" aria-label="Удалить">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/></svg>
              </button>
            </div>
          </div>
        `).join('') : '<div class="adm-empty">Отзывов пока нет</div>'}
      </div>
    </section>
  `;
  updateBadges();
}

async function renderContacts() {
  admLoading();
  const contacts = await api('/api/admin/contacts');

  admContent().innerHTML = `
    <section class="adm-card" style="margin-top:0">
      <div class="adm-card-head">
        <h2>${contacts.length} ${plural(contacts.length, 'сообщение', 'сообщения', 'сообщений')}</h2>
        <span class="tag">${contacts.filter(item => item.status === 'new').length} новых</span>
      </div>
      <div class="adm-list">
        ${contacts.length ? contacts.map(item => `
          <div class="adm-row is-contact">
            <div class="adm-title">
              <b>${escapeHtml(item.name)}</b>
              <span>${escapeHtml(item.phone)}, ${formatDateTime(item.created_at)}</span>
            </div>
            <p class="adm-cell adm-rev-text">${escapeHtml(item.message)}</p>
            <div class="adm-actions">
              <span class="adm-mini ${item.status === 'new' ? 'is-on' : ''}">${item.status === 'new' ? 'новое' : 'прочитано'}</span>
              <button class="adm-icon-btn" type="button" data-contact-status="${item.id}" data-status="${item.status === 'new' ? 'read' : 'new'}" aria-label="Изменить статус">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m4 12.5 5 5L20 6.5"/></svg>
              </button>
              <button class="adm-icon-btn is-danger" type="button" data-del-contact="${item.id}" aria-label="Удалить">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/></svg>
              </button>
            </div>
          </div>
        `).join('') : '<div class="adm-empty">Сообщений пока нет</div>'}
      </div>
    </section>
  `;
  updateBadges();
}

async function renderUsers() {
  admLoading();
  const users = await api('/api/admin/users');

  admContent().innerHTML = `
    <section class="adm-card" style="margin-top:0">
      <div class="adm-card-head">
        <h2>${users.length} ${plural(users.length, 'пользователь', 'пользователя', 'пользователей')}</h2>
      </div>
      <div class="adm-list">
        <div class="adm-row is-head">
          <span>Пользователь</span><span>Телефон</span><span>Записи</span><span>Действия</span>
        </div>
        ${users.map(item => `
          <div class="adm-row adm-user-row">
            <div class="adm-media">
              <span class="profile-avatar">${escapeHtml(String(item.name).slice(0, 1).toUpperCase())}</span>
              <span class="adm-title">
                <b>${escapeHtml(item.name)}</b>
                <span>${item.role === 'admin' ? 'Администратор' : 'Клиент'}</span>
              </span>
            </div>
            <span class="adm-cell">${escapeHtml(item.phone)}</span>
            <span class="adm-cell">${item.booking_count}</span>
            <div class="adm-actions">
              <select class="adm-select" data-user-role="${item.id}" aria-label="Роль пользователя">
                <option value="user"${item.role === 'user' ? ' selected' : ''}>Клиент</option>
                <option value="admin"${item.role === 'admin' ? ' selected' : ''}>Админ</option>
              </select>
              <button class="adm-icon-btn is-danger" type="button" data-del-user="${item.id}" aria-label="Удалить">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/></svg>
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </section>
  `;
  updateBadges();
}

function openModal(title, body, onSubmit) {
  const modal = document.getElementById('adm-modal');
  if (!modal) return;
  modal.innerHTML = `<div class="adm-modal-card">
    <div class="adm-modal-head">
      <h2>${escapeHtml(title)}</h2>
      <button class="adm-icon-btn" type="button" data-close aria-label="Закрыть">×</button>
    </div>
    <form id="adm-modal-form">
      <div class="form-grid">${body}</div>
      <div class="adm-modal-foot">
        <button class="btn btn-ghost" type="button" data-close>Отмена</button>
        <button class="btn btn-terra" type="submit">Сохранить</button>
      </div>
    </form>
  </div>`;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('is-locked');

  modal.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', closeModal));

  const form = document.getElementById('adm-modal-form');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      await onSubmit(new FormData(form));
      closeModal();
    } catch (error) {
      toast(error.message, true);
      submit.disabled = false;
    }
  });
}

function closeModal() {
  const modal = document.getElementById('adm-modal');
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('is-locked');
  modal.innerHTML = '';
}

function openServiceForm(service) {
  const categoryOptions = adm.categories.map(category =>
    `<option value="${category.id}"${service && Number(service.category_id) === Number(category.id) ? ' selected' : ''}>${escapeHtml(category.name)}</option>`
  ).join('');

  const body = `
    <div class="field is-full">
      <label>Категория</label>
      <select name="category_id" required>${categoryOptions}</select>
    </div>
    <div class="field is-full">
      <label>Название</label>
      <input name="name" required value="${escapeHtml(service?.name || '')}" placeholder="Название процедуры">
    </div>
    <div class="field is-full">
      <label>Описание</label>
      <textarea name="description" required placeholder="Что даёт процедура">${escapeHtml(service?.description || '')}</textarea>
    </div>
    <div class="field">
      <label>Длительность, мин</label>
      <input name="duration_min" type="number" min="15" step="5" value="${Number(service?.duration_min || 60)}">
    </div>
    <div class="field">
      <label>Цена, ₽</label>
      <input name="price" type="number" min="0" step="1" required value="${Number(service?.price || 0)}">
    </div>
    <div class="field">
      <label>Старая цена, ₽</label>
      <input name="old_price" type="number" min="0" step="1" value="${service?.old_price ? Number(service.old_price) : ''}">
    </div>
    <div class="field">
      <label>Ссылка на фото</label>
      <input name="image_url" value="${escapeHtml(service?.image_url || '')}" placeholder="https://…">
    </div>
    <div class="field is-full">
      <label class="adm-check"><input type="checkbox" name="is_active"${!service || service.is_active ? ' checked' : ''}>Показывать на сайте</label>
      <label class="adm-check"><input type="checkbox" name="is_featured"${service?.is_featured ? ' checked' : ''}>Отметить как хит</label>
    </div>
  `;

  openModal(service ? 'Редактировать услугу' : 'Новая услуга', body, async data => {
    const payload = {
      category_id: Number(data.get('category_id')),
      name: String(data.get('name') || '').trim(),
      description: String(data.get('description') || '').trim(),
      duration_min: Number(data.get('duration_min') || 60),
      price: Number(data.get('price') || 0),
      old_price: data.get('old_price') ? Number(data.get('old_price')) : null,
      image_url: String(data.get('image_url') || '').trim() || null,
      is_active: data.has('is_active'),
      is_featured: data.has('is_featured')
    };
    if (service) {
      await api(`/api/admin/services/${service.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      toast('Услуга обновлена');
    } else {
      await api('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) });
      toast('Услуга добавлена');
    }
    await renderServices();
  });
}

function openCategoryForm(category) {
  const body = `
    <div class="field is-full">
      <label>Название</label>
      <input name="name" required value="${escapeHtml(category?.name || '')}" placeholder="Например, Массаж">
    </div>
    <div class="field is-full">
      <label>Описание</label>
      <textarea name="description" placeholder="Коротко о направлении">${escapeHtml(category?.description || '')}</textarea>
    </div>
    <div class="field is-full">
      <label>Ссылка на фото</label>
      <input name="image_url" value="${escapeHtml(category?.image_url || '')}" placeholder="https://…">
    </div>
    <div class="field">
      <label>Порядок</label>
      <input name="sort_order" type="number" min="0" step="1" value="${Number(category?.sort_order || 0)}">
    </div>
  `;

  openModal(category ? 'Редактировать категорию' : 'Новая категория', body, async data => {
    const payload = {
      name: String(data.get('name') || '').trim(),
      description: String(data.get('description') || '').trim(),
      image_url: String(data.get('image_url') || '').trim(),
      sort_order: Number(data.get('sort_order') || 0)
    };
    if (category) {
      await api(`/api/admin/categories/${category.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      toast('Категория обновлена');
    } else {
      await api('/api/admin/categories', { method: 'POST', body: JSON.stringify(payload) });
      toast('Категория добавлена');
    }
    await renderCategories();
  });
}

function openReviewForm() {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const body = `
    <div class="field is-full">
      <label>Имя автора</label>
      <input name="author_name" required minlength="2" maxlength="120" placeholder="Например, Анна К.">
    </div>
    <div class="field">
      <label>Оценка</label>
      <select name="rating" required>
        ${[5, 4, 3, 2, 1].map(value => `<option value="${value}"${value === 5 ? ' selected' : ''}>${value} ★</option>`).join('')}
      </select>
    </div>
    <div class="field">
      <label>Дата отзыва</label>
      <input name="review_date" type="date" value="${today}" required>
    </div>
    <div class="field is-full">
      <label>Текст отзыва</label>
      <textarea name="text" required minlength="10" maxlength="4000" rows="6" placeholder="Что понравилось клиентке"></textarea>
    </div>
    <div class="field">
      <label>Источник</label>
      <select name="source">
        <option value="site">Сайт студии</option>
        <option value="yandex">Яндекс Карты</option>
      </select>
    </div>
    <div class="field">
      <label>Ссылка на источник</label>
      <input name="review_url" type="url" placeholder="https://…">
    </div>
    <div class="field is-full">
      <label class="adm-check"><input type="checkbox" name="is_visible" checked>Показывать на сайте</label>
    </div>
  `;

  openModal('Новый отзыв', body, async data => {
    const payload = {
      author_name: String(data.get('author_name') || '').trim(),
      rating: Number(data.get('rating') || 5),
      review_date: String(data.get('review_date') || ''),
      text: String(data.get('text') || '').trim(),
      source: data.get('source') === 'yandex' ? 'yandex' : 'site',
      review_url: String(data.get('review_url') || '').trim() || null,
      is_visible: data.has('is_visible')
    };
    await api('/api/admin/reviews', { method: 'POST', body: JSON.stringify(payload) });
    toast('Отзыв добавлен');
    await renderReviews();
  });
}

async function loadSection(section) {
  adm.section = section;
  setNav(section);
  try {
    if (section === 'overview') await renderOverview();
    else if (section === 'services') await renderServices();
    else if (section === 'categories') await renderCategories();
    else if (section === 'bookings') await renderBookings();
    else if (section === 'reviews') await renderReviews();
    else if (section === 'contacts') await renderContacts();
    else if (section === 'users') await renderUsers();
  } catch (error) {
    admContent().innerHTML = `<div class="adm-empty">${escapeHtml(error.message)}</div>`;
  }
}

async function handleAction(target) {
  const goto = target.closest('[data-goto]');
  if (goto) return loadSection(goto.dataset.goto);

  if (target.closest('[data-add-service]')) return openServiceForm(null);
  if (target.closest('[data-add-category]')) return openCategoryForm(null);

  const editService = target.closest('[data-edit-service]');
  if (editService) {
    const service = adm.services.find(item => item.id === Number(editService.dataset.editService));
    if (service) openServiceForm(service);
    return;
  }

  const delService = target.closest('[data-del-service]');
  if (delService) {
    if (!confirm('Удалить услугу?')) return;
    try {
      await api(`/api/admin/services/${delService.dataset.delService}`, { method: 'DELETE' });
      toast('Услуга удалена');
      await renderServices();
    } catch (error) {
      toast(error.message, true);
    }
    return;
  }

  const editCategory = target.closest('[data-edit-category]');
  if (editCategory) {
    const category = adm.categories.find(item => item.id === Number(editCategory.dataset.editCategory));
    if (category) openCategoryForm(category);
    return;
  }

  const delCategory = target.closest('[data-del-category]');
  if (delCategory) {
    if (!confirm('Удалить категорию и все её услуги?')) return;
    try {
      await api(`/api/admin/categories/${delCategory.dataset.delCategory}`, { method: 'DELETE' });
      toast('Категория удалена');
      await renderCategories();
    } catch (error) {
      toast(error.message, true);
    }
    return;
  }

  const delBooking = target.closest('[data-del-booking]');
  if (delBooking) {
    if (!confirm('Удалить запись?')) return;
    try {
      await api(`/api/admin/bookings/${delBooking.dataset.delBooking}`, { method: 'DELETE' });
      toast('Запись удалена');
      await renderBookings();
    } catch (error) {
      toast(error.message, true);
    }
    return;
  }

  const toggleReview = target.closest('[data-toggle-review]');
  if (toggleReview) {
    try {
      await api(`/api/admin/reviews/${toggleReview.dataset.toggleReview}`, {
        method: 'PUT',
        body: JSON.stringify({ is_visible: toggleReview.dataset.visible !== 'true' })
      });
      await renderReviews();
    } catch (error) {
      toast(error.message, true);
    }
    return;
  }

  const delReview = target.closest('[data-del-review]');
  if (delReview) {
    if (!confirm('Удалить отзыв?')) return;
    try {
      await api(`/api/admin/reviews/${delReview.dataset.delReview}`, { method: 'DELETE' });
      toast('Отзыв удалён');
      await renderReviews();
    } catch (error) {
      toast(error.message, true);
    }
    return;
  }

  const contactStatus = target.closest('[data-contact-status]');
  if (contactStatus) {
    try {
      await api(`/api/admin/contacts/${contactStatus.dataset.contactStatus}`, {
        method: 'PUT',
        body: JSON.stringify({ status: contactStatus.dataset.status })
      });
      await renderContacts();
    } catch (error) {
      toast(error.message, true);
    }
    return;
  }

  const delContact = target.closest('[data-del-contact]');
  if (delContact) {
    if (!confirm('Удалить сообщение?')) return;
    try {
      await api(`/api/admin/contacts/${delContact.dataset.delContact}`, { method: 'DELETE' });
      toast('Сообщение удалено');
      await renderContacts();
    } catch (error) {
      toast(error.message, true);
    }
    return;
  }

  const delUser = target.closest('[data-del-user]');
  if (delUser) {
    if (!confirm('Удалить пользователя и его записи?')) return;
    try {
      await api(`/api/admin/users/${delUser.dataset.delUser}`, { method: 'DELETE' });
      toast('Пользователь удалён');
      await renderUsers();
    } catch (error) {
      toast(error.message, true);
    }
  }
}

async function handleChange(target) {
  const bookingStatus = target.closest('[data-booking-status]');
  if (bookingStatus) {
    try {
      await api(`/api/admin/bookings/${bookingStatus.dataset.bookingStatus}`, {
        method: 'PUT',
        body: JSON.stringify({ status: bookingStatus.value })
      });
      toast('Статус записи обновлён');
      await renderBookings();
    } catch (error) {
      toast(error.message, true);
    }
    return;
  }

  const userRole = target.closest('[data-user-role]');
  if (userRole) {
    try {
      await api(`/api/admin/users/${userRole.dataset.userRole}`, {
        method: 'PUT',
        body: JSON.stringify({ role: userRole.value })
      });
      toast('Роль обновлена');
      await renderUsers();
    } catch (error) {
      toast(error.message, true);
    }
  }
}

async function initAdmin() {
  const user = getUser();
  if (!user || user.role !== 'admin') {
    location.href = '/login.html?next=%2Fadmin.html';
    return;
  }

  const nameNode = document.getElementById('adm-user-name');
  const avatarNode = document.getElementById('adm-avatar');
  if (nameNode) nameNode.textContent = user.name;
  if (avatarNode) avatarNode.textContent = String(user.name || 'A').slice(0, 1).toUpperCase();

  try {
    const me = await api('/api/auth/me');
    if (me.role !== 'admin') {
      location.href = '/profile.html';
      return;
    }
    saveSession(getToken(), me);
    if (nameNode) nameNode.textContent = me.name;
  } catch {
    location.href = '/login.html?next=%2Fadmin.html';
    return;
  }

  try {
    adm.categories = await api('/api/admin/categories');
  } catch {}

  document.getElementById('adm-nav')?.addEventListener('click', event => {
    const button = event.target.closest('button[data-section]');
    if (button) loadSection(button.dataset.section);
  });

  admContent().addEventListener('click', event => handleAction(event.target));
  admContent().addEventListener('change', event => handleChange(event.target));

  const modal = document.getElementById('adm-modal');
  modal?.addEventListener('click', event => {
    if (event.target === modal) closeModal();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeModal();
  });

  await loadSection('overview');
}

document.addEventListener('DOMContentLoaded', initAdmin);
