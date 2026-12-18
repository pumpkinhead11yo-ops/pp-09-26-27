async function loadHome() {
  const categoryGrid = $('#category-grid');
  const featuredList = $('#featured-list');
  const reviewsList = $('#reviews-list');

  try {
    const [categories, services, reviews] = await Promise.all([
      api('/api/categories'),
      api('/api/services?featured=true'),
      api('/api/reviews')
    ]);

    if (categoryGrid) {
      categoryGrid.innerHTML = categories.map((category, index) => `
        <a class="cat-card reveal${index % 3 === 1 ? ' reveal-delay-1' : index % 3 === 2 ? ' reveal-delay-2' : ''}"
           href="/services.html?category=${encodeURIComponent(category.slug)}">
          <img src="${escapeHtml(category.image_url || '')}" alt="${escapeHtml(category.name)}" loading="lazy" decoding="async">
          <span class="cat-arrow">${icon('arrow')}</span>
          <h3>${escapeHtml(category.name)}</h3>
          <p>${escapeHtml(category.description || '')}</p>
        </a>
      `).join('');
    }

    if (featuredList) {
      featuredList.innerHTML = services.slice(0, 4).map((service, index) => `
        <article class="feature-card reveal${index % 2 ? ' reveal-delay-1' : ''}">
          <a class="feature-photo" href="/service.html?slug=${encodeURIComponent(service.slug)}">
            <img src="${escapeHtml(service.image_url || '')}" alt="${escapeHtml(service.name)}" loading="lazy" decoding="async">
          </a>
          <div class="feature-body">
            <div class="feature-meta">
              <span class="tag">${escapeHtml(service.category_name)}</span>
              <span class="tag">${service.duration_min} мин</span>
              ${Number(service.review_count) ? `<span class="tag">${starRow(service.rating)} ${Number(service.review_count)}</span>` : ''}
            </div>
            <h3>${escapeHtml(service.name)}</h3>
            <p>${escapeHtml(service.description)}</p>
            <div class="feature-foot">
              <div class="price">${formatPrice(service.price)}${service.old_price ? `<del>${formatPrice(service.old_price)}</del>` : ''}</div>
              <a class="btn btn-ghost" href="/service.html?slug=${encodeURIComponent(service.slug)}">Подробнее ${icon('arrow')}</a>
            </div>
          </div>
        </article>
      `).join('');
    }

    if (reviewsList) {
      reviewsList.insertAdjacentHTML('beforeend', reviews.slice(0, 3).map(review => {
        const sourceUrl = reviewSourceUrl(review);
        return `
        <article class="review-card reveal">
          <div>
            <div class="review-card-top">
              ${starRow(review.rating)}
              <time datetime="${escapeHtml(review.time)}">${escapeHtml(formatReviewDate(review.time))}</time>
            </div>
            <p class="review-text">${escapeHtml(review.text)}</p>
          </div>
          <div class="review-author">
            <span class="avatar">${escapeHtml(String(review.name || 'Я').slice(0, 1).toUpperCase())}</span>
            <span class="review-author-meta">
              <b>${escapeHtml(review.name)}</b>
              <span>${escapeHtml(reviewSourceLabel(review.source))}</span>
            </span>
            ${sourceUrl ? `<a class="review-link" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener" aria-label="Открыть отзыв ${escapeHtml(review.name)}">${icon('arrow')}</a>` : ''}
          </div>
        </article>
      `;
      }).join(''));
    }

    initReveal();
  } catch (error) {
    toast(error.message, true);
  }
}

document.addEventListener('DOMContentLoaded', loadHome);
