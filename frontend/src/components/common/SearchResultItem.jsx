import React from 'react';
import { ArrowRight } from 'lucide-react';

const SearchResultItem = ({ item, selected = false, onClick }) => {
  const Icon = item.icon;

  return (
    <button
      type="button"
      className={`global-search-result ${selected ? 'is-selected' : ''}`}
      onClick={onClick}
    >
      <span className={`global-search-result__icon global-search-result__icon--${item.type}`}>
        <Icon size={18} />
      </span>

      <span className="global-search-result__content">
        <span className="global-search-result__title">{item.title}</span>
        <span className="global-search-result__subtitle">{item.subtitle}</span>

        <span className="global-search-result__meta">
          <span className="global-search-result__badge">{item.badge}</span>
          {item.hint && <span className="global-search-result__hint">{item.hint}</span>}
        </span>
      </span>

      <ArrowRight className="global-search-result__arrow" size={16} />
    </button>
  );
};

export default SearchResultItem;
