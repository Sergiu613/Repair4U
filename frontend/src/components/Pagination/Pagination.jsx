import { ChevronLeftIcon, ChevronRightIcon } from '../icons.jsx';
import './Pagination.css';

export default function Pagination({ page, perPage, total, onChange, label = 'comenzi' }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  return (
    <div className="pagination">
      <p className="text-secondary">
        Afișate {from}–{to} din {total} {label}
      </p>
      {pages > 1 && (
        <nav className="pagination__pages" aria-label="Paginare">
          <button
            type="button"
            className="pagination__btn"
            onClick={() => onChange(page - 1)}
            disabled={page === 1}
            aria-label="Pagina anterioară"
          >
            <ChevronLeftIcon />
          </button>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              className={`pagination__btn${n === page ? ' pagination__btn--active' : ''}`}
              onClick={() => onChange(n)}
              aria-current={n === page ? 'page' : undefined}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            className="pagination__btn"
            onClick={() => onChange(page + 1)}
            disabled={page === pages}
            aria-label="Pagina următoare"
          >
            <ChevronRightIcon />
          </button>
        </nav>
      )}
    </div>
  );
}
