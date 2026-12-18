async function renderReviewsPage() {
  const board = $('#reviews-board');
  if (!board) return;

  let reviews = [];
  try {
    reviews = await api('/api/reviews');
  } catch {
    reviews = [];
  }

  if (!Array.isArray(reviews) || !reviews.length) {
    board.innerHTML = '<div class="empty-state">Отзывы временно недоступны. Открой профиль студии на Яндекс Картах.</div>';
    return;
  }

  board.innerHTML = reviews.map((review, index) => {
    const sourceUrl = reviewSourceUrl(review);
    return `
    <article class="review-card reveal${index % 3 === 1 ? ' reveal-delay-1' : index % 3 === 2 ? ' reveal-delay-2' : ''}">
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
  }).join('');

  initReveal();
}

document.addEventListener('DOMContentLoaded', renderReviewsPage);
