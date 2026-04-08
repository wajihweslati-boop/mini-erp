import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  X,
  FileText,
  User,
  Package,
  Loader2,
  SearchX,
  Command,
} from 'lucide-react';
import { searchService } from '../../services/searchService';
import SearchResultItem from '../common/SearchResultItem';
import './SearchModal.css';

const normalizeResult = (item, type) => {
  if (type === 'client') {
    const title = [item.prenom, item.nom].filter(Boolean).join(' ').trim() || item.societe || 'Client';

    return {
      ...item,
      type,
      title,
      subtitle: item.email || item.telephone || item.societe || '',
      badge: item.societe ? 'Entreprise' : 'Client',
      hint: item.telephone || item.reference || '',
      path: '/clients',
      icon: User,
    };
  }

  if (type === 'product') {
    return {
      ...item,
      type,
      title: item.nom || 'Produit',
      subtitle: [item.reference, item.description].filter(Boolean).join(' • ') || 'Référence indisponible',
      badge: 'Produit',
      hint: item.prix ? `${item.prix} €` : item.stock != null ? `${item.stock} en stock` : '',
      path: '/products',
      icon: Package,
    };
  }

  return {
    ...item,
    type,
    title: item.invoice_number || 'Facture',
    subtitle: [item.status, item.amount ? `${item.amount} €` : null].filter(Boolean).join(' • '),
    badge: 'Facture',
    hint: item.client_name || item.client || '',
    path: '/invoices',
    icon: FileText,
  };
};

const SearchModal = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ clients: [], products: [], invoices: [] });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef(null);
  const modalRef = useRef(null);
  const searchRequestRef = useRef(0);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 75);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.addEventListener('mousedown', handleClickOutside);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (query.length < 2) {
      setResults({ clients: [], products: [], invoices: [] });
      setLoading(false);
      setSelectedIndex(-1);
      return undefined;
    }

    const requestId = searchRequestRef.current + 1;
    searchRequestRef.current = requestId;
    setLoading(true);

    const delayDebounce = setTimeout(async () => {
      const searchResults = await searchService.globalSearch(query);
      if (searchRequestRef.current === requestId) {
        setResults(searchResults);
        setLoading(false);
        setSelectedIndex(-1);
      }
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [query]);

  useEffect(() => {
    setSelectedIndex(-1);
  }, [activeTab]);

  const groupedResults = useMemo(() => ({
    clients: results.clients.map((item) => normalizeResult(item, 'client')),
    products: results.products.map((item) => normalizeResult(item, 'product')),
    invoices: results.invoices.map((item) => normalizeResult(item, 'invoice')),
  }), [results]);

  const visibleResults = useMemo(() => {
    if (activeTab === 'clients') return groupedResults.clients;
    if (activeTab === 'products') return groupedResults.products;
    if (activeTab === 'invoices') return groupedResults.invoices;
    return [...groupedResults.clients, ...groupedResults.products, ...groupedResults.invoices];
  }, [activeTab, groupedResults]);

  const getTotalCount = () =>
    groupedResults.clients.length + groupedResults.products.length + groupedResults.invoices.length;

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, visibleResults.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter' && selectedIndex >= 0 && visibleResults[selectedIndex]) {
      e.preventDefault();
      handleResultClick(visibleResults[selectedIndex]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  const handleResultClick = (result) => {
    onClose();
    navigate(result.path);
  };

  const renderResults = (items, offset = 0) => (
    <div className="global-search-modal__results">
      {items.map((result, index) => (
        <SearchResultItem
          key={`${result.type}-${result.id}`}
          item={result}
          selected={selectedIndex === offset + index}
          onClick={() => handleResultClick(result)}
        />
      ))}
    </div>
  );

  if (!isOpen) return null;

  return (
    <div className="global-search-modal__overlay">
      <div className="global-search-modal" ref={modalRef}>
        <div className="global-search-modal__header">
          <div className="global-search-modal__searchbar">
            <Search className="global-search-modal__search-icon" size={18} />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('search_placeholder', 'Rechercher clients, produits ou factures')}
              className="global-search-modal__input"
            />
            <button
              type="button"
              className="global-search-modal__close"
              onClick={onClose}
              aria-label="Close search"
            >
              <X size={18} />
            </button>
          </div>

          <div className="global-search-modal__meta">
            <span className="global-search-modal__hint">
              <Command size={14} />
              {t('search_hint', 'Entrée pour ouvrir, Échap pour fermer')}
            </span>
            {query.length >= 2 && (
              <span className="global-search-modal__count">
                {getTotalCount()} {t('results', 'résultats')}
              </span>
            )}
          </div>
        </div>

        {query.length > 0 && (
          <div className="global-search-modal__body">
            {query.length < 2 ? (
              <div className="global-search-modal__state">
                <Search className="global-search-modal__state-icon" size={42} />
                <h3>{t('search_start', 'Commencez à saisir votre recherche')}</h3>
                <p>{t('search_min_chars', 'Au moins 2 caractères pour lancer la recherche globale.')}</p>
              </div>
            ) : loading ? (
              <div className="global-search-modal__state">
                <Loader2 className="global-search-modal__spinner" size={42} />
                <h3>{t('searching', 'Recherche en cours...')}</h3>
                <p>{t('search_loading_copy', 'Nous analysons les clients, produits et factures correspondants.')}</p>
              </div>
            ) : getTotalCount() === 0 ? (
              <div className="global-search-modal__state">
                <SearchX className="global-search-modal__state-icon" size={42} />
                <h3>{t('no_results', 'Aucun résultat trouvé')}</h3>
                <p>{t('try_different', 'Essayez un autre terme ou vérifiez l’orthographe.')}</p>
              </div>
            ) : (
              <>
                <div className="global-search-modal__tabs">
                  <button
                    type="button"
                    className={`global-search-modal__tab ${activeTab === 'all' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('all')}
                  >
                    <Search size={14} />
                    {t('all', 'Tous')} ({getTotalCount()})
                  </button>
                  <button
                    type="button"
                    className={`global-search-modal__tab ${activeTab === 'clients' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('clients')}
                  >
                    <User size={14} />
                    {t('clients', 'Clients')} ({groupedResults.clients.length})
                  </button>
                  <button
                    type="button"
                    className={`global-search-modal__tab ${activeTab === 'products' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('products')}
                  >
                    <Package size={14} />
                    {t('products', 'Produits')} ({groupedResults.products.length})
                  </button>
                  <button
                    type="button"
                    className={`global-search-modal__tab ${activeTab === 'invoices' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('invoices')}
                  >
                    <FileText size={14} />
                    {t('invoices', 'Factures')} ({groupedResults.invoices.length})
                  </button>
                </div>

                <div className="global-search-modal__content">
                  {activeTab === 'all' ? (
                    <>
                      {groupedResults.clients.length > 0 && (
                        <section className="global-search-modal__group">
                          <div className="global-search-modal__group-header">
                            <div>
                              <h4>{t('clients', 'Clients')}</h4>
                              <p>{groupedResults.clients.length} {t('results', 'résultats')}</p>
                            </div>
                          </div>
                          {renderResults(groupedResults.clients, 0)}
                        </section>
                      )}

                      {groupedResults.products.length > 0 && (
                        <section className="global-search-modal__group">
                          <div className="global-search-modal__group-header">
                            <div>
                              <h4>{t('products', 'Produits')}</h4>
                              <p>{groupedResults.products.length} {t('results', 'résultats')}</p>
                            </div>
                          </div>
                          {renderResults(groupedResults.products, groupedResults.clients.length)}
                        </section>
                      )}

                      {groupedResults.invoices.length > 0 && (
                        <section className="global-search-modal__group">
                          <div className="global-search-modal__group-header">
                            <div>
                              <h4>{t('invoices', 'Factures')}</h4>
                              <p>{groupedResults.invoices.length} {t('results', 'résultats')}</p>
                            </div>
                          </div>
                          {renderResults(groupedResults.invoices, groupedResults.clients.length + groupedResults.products.length)}
                        </section>
                      )}
                    </>
                  ) : (
                    renderResults(visibleResults)
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchModal;
