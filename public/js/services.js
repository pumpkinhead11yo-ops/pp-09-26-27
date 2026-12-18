const servicesState = {
  category: new URLSearchParams(location.search).get('category') || '',
  search: '',
  categories: []
};

function discountLabel(service) {
  const price = Number(service.price);
  const oldPrice = Number(service.old_price);
  if (!oldPrice || oldPrice <= price) return '';
  return `−${Math.round((1 - price / oldPrice) * 100)}%`;
}

function serviceCard(service, index) {
  const discount = discountLabel(service);
  return `<article class="service-card reveal${index % 3 === 1 ? ' reveal-delay-1' : index % 3 === 2 ? ' reveal-delay-2' : ''}">
    <a class="service-photo" href="/service.html?slug=${encodeURIComponent(service.slug)}">
      <img src="${escapeHtml(service.image_url || '')}" alt="${escapeHtml(service.name)}" loading="lazy" decoding="async">
      ${discount ? `<span class="tag tag-terra service-tag">${discount}</span>` : ''}
    </a>
    <div class="service-body">
      <h3>${escapeHtml(service.name)}</h3>
      <p>${escapeHtml(service.description)}</p>
      <div class="service-foot">
        <div class="price">${formatPrice(service.price)}</div>
        <a class="btn btn-ghost" href="/service.html?slug=${encodeURIComponent(service.slug)}">Записаться</a>
      </div>
    </div>
  </article>`;
}

async function renderServices() {
  const grid = $('#services-grid');
  if (!grid) return;
  grid.innerHTML = '<div class="empty-state">Загружаем процедуры…</div>';
  try {
    const params = new URLSearchParams();
    if (servicesState.category) params.set('category', servicesState.category);
    if (servicesState.search) params.set('search', servicesState.search);
    const services = await api(`/api/services?${params.toString()}`);
    grid.innerHTML = services.length
      ? services.map(serviceCard).join('')
      : '<div class="empty-state">Пока ничего не нашлось. Попробуй другой запрос.</div>';
    initReveal();
  } catch (error) {
    grid.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
  }
}

function renderChips() {
  const chips = $('#category-chips');
  if (!chips) return;
  chips.innerHTML = [
    `<button class="chip${servicesState.category ? '' : ' is-active'}" type="button" data-category="">Все</button>`,
    ...servicesState.categories.map(category => `<button class="chip${servicesState.category === category.slug ? ' is-active' : ''}" type="button" data-category="${escapeHtml(category.slug)}">${escapeHtml(category.name)}</button>`)
  ].join('');

  $$('.chip', chips).forEach(chip => {
    chip.addEventListener('click', () => {
      servicesState.category = chip.dataset.category;
      const url = new URL(location.href);
      if (servicesState.category) url.searchParams.set('category', servicesState.category);
      else url.searchParams.delete('category');
      history.replaceState(null, '', url);
      renderChips();
      renderServices();
    });
  });
}

async function initServicesPage() {
  try {
    servicesState.categories = await api('/api/categories');
    renderChips();
    renderServices();
  } catch (error) {
    toast(error.message, true);
  }

  const searchForm = $('#service-search');
  const searchInput = searchForm?.querySelector('input[name="search"]');
  let searchTimer = 0;

  const applySearch = () => {
    servicesState.search = String(searchInput?.value || '').trim();
    renderServices();
  };

  searchForm?.addEventListener('submit', event => {
    event.preventDefault();
    clearTimeout(searchTimer);
    applySearch();
  });

  searchInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(applySearch, 220);
  });
}

document.addEventListener('DOMContentLoaded', initServicesPage);
