import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  FileText,
  User,
  Package,
  Loader2,
  SearchX,
  SlidersHorizontal,
  ChevronLeft,
} from 'lucide-react';
import { searchService } from '../../services/searchService';
import SearchResultItem from '../../components/common/SearchResultItem';
import './SearchPage.css';
 
const normalizeResult = (item, type) => {
  if (type === 'client') {
    const title = [item.prenom, item.nom].filter(Boolean).join(' ').trim() || item.societe || 'Client';

    return {
      ...item,
      type,
      title,
      subtitle: item.email || item.telephone || item.societe || '',
      badge: item.societe ? 'Entreprise' : 'Client',
      hint: item.telephone || '',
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

const SearchPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState({ clients: [], products: [], invoices: [] });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    if (query.trim()) {
      setSearchParams({ q: query.trim() }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
      setResults({ clients: [], products: [], invoices: [] });
      setLoading(false);
      return;
    }

    if (query.trim().length < 2) {
      setResults({ clients: [], products: [], invoices: [] });
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const timer = setTimeout(async () => {
      const data = await searchService.globalSearch(query.trim(), 12);
      if (!cancelled) {
        setResults(data);
        setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, setSearchParams]);

  useEffect(() => {
    setActiveTab('all');
  }, [query]);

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

  const totalCount = groupedResults.clients.length + groupedResults.products.length + groupedResults.invoices.length;

  const handleResultClick = (result) => {
    navigate(result.path);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchParams(query.trim() ? { q: query.trim() } : {}, { replace: true });
  };

  return (
    <div className="search-page search-page-shell">
      <div className="search-page__hero">
        <button type="button" className="search-page__back" onClick={() => navigate(-1)}>
          <ChevronLeft size={18} />
          {t('back', 'Retour')}
        </button>

        <div>
          <p className="search-page__eyebrow">{t('global_search', 'Recherche globale')}</p>
          <h1 className="search-page__title">{t('search_title', 'Clients, produits et factures')}</h1>
          <p className="search-page__subtitle">
            {t('search_page_copy', 'Recherchez rapidement dans toute votre base de données avec un rendu clair, groupé et compatible avec le mode sombre.')}
          </p>
        </div>
      </div>

      <form className="search-page__form" onSubmit={handleSearchSubmit}>
        <div className="search-page__field">
          <Search className="search-page__field-icon" size={18} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search_placeholder', 'Rechercher clients, produits ou factures')}
            className="search-page__input"
          />
        </div>
      </form>

      <div className="search-page__toolbar">
        <div className="search-page__summary">
          <SlidersHorizontal size={16} />
          <span>
            {query.trim().length >= 2
              ? `${totalCount} ${t('results', 'résultats')}`
              : t('search_min_chars', 'Saisissez au moins 2 caractères')}
          </span>
        </div>

        <div className="search-page__tabs">
          <button type="button" className={`search-page__tab ${activeTab === 'all' ? 'is-active' : ''}`} onClick={() => setActiveTab('all')}>
            {t('all', 'Tous')} ({totalCount})
          </button>
          <button type="button" className={`search-page__tab ${activeTab === 'clients' ? 'is-active' : ''}`} onClick={() => setActiveTab('clients')}>
            {t('clients', 'Clients')} ({groupedResults.clients.length})
          </button>
          <button type="button" className={`search-page__tab ${activeTab === 'products' ? 'is-active' : ''}`} onClick={() => setActiveTab('products')}>
            {t('products', 'Produits')} ({groupedResults.products.length})
          </button>
          <button type="button" className={`search-page__tab ${activeTab === 'invoices' ? 'is-active' : ''}`} onClick={() => setActiveTab('invoices')}>
            {t('invoices', 'Factures')} ({groupedResults.invoices.length})
          </button>
        </div>
      </div>

      <div className="search-page__panel">
        {query.trim().length < 2 ? (
          <div className="search-page__state">
            <Search className="search-page__state-icon" size={46} />
            <h2>{t('search_page_idle_title', 'Préparez votre recherche')}</h2>
            <p>{t('search_page_idle_copy', 'Utilisez la barre de recherche pour trouver rapidement un client, un produit ou une facture.')}</p>
          </div>
        ) : loading ? (
          <div className="search-page__state">
            <Loader2 className="search-page__spinner" size={46} />
            <h2>{t('searching', 'Recherche en cours...')}</h2>
            <p>{t('search_loading_copy', 'Analyse des données en cours.')}</p>
          </div>
        ) : totalCount === 0 ? (
          <div className="search-page__state">
            <SearchX className="search-page__state-icon" size={46} />
            <h2>{t('no_results', 'Aucun résultat trouvé')}</h2>
            <p>{t('try_different', 'Essayez un autre terme ou reformulez la requête.')}</p>
          </div>
        ) : activeTab === 'all' ? (
          <div className="search-page__groups">
            {groupedResults.clients.length > 0 && (
              <section className="search-page__group">
                <div className="search-page__group-header">
                  <h3>{t('clients', 'Clients')}</h3>
                  <span>{groupedResults.clients.length}</span>
                </div>
                <div className="search-page__results">
                  {groupedResults.clients.map((item) => (
                    <SearchResultItem key={`client-${item.id}`} item={item} onClick={() => handleResultClick(item)} />
                  ))}
                </div>
              </section>
            )}

            {groupedResults.products.length > 0 && (
              <section className="search-page__group">
                <div className="search-page__group-header">
                  <h3>{t('products', 'Produits')}</h3>
                  <span>{groupedResults.products.length}</span>
                </div>
                <div className="search-page__results">
                  {groupedResults.products.map((item) => (
                    <SearchResultItem key={`product-${item.id}`} item={item} onClick={() => handleResultClick(item)} />
                  ))}
                </div>
              </section>
            )}

            {groupedResults.invoices.length > 0 && (
              <section className="search-page__group">
                <div className="search-page__group-header">
                  <h3>{t('invoices', 'Factures')}</h3>
                  <span>{groupedResults.invoices.length}</span>
                </div>
                <div className="search-page__results">
                  {groupedResults.invoices.map((item) => (
                    <SearchResultItem key={`invoice-${item.id}`} item={item} onClick={() => handleResultClick(item)} />
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="search-page__results">
            {visibleResults.map((item) => (
              <SearchResultItem key={`${item.type}-${item.id}`} item={item} onClick={() => handleResultClick(item)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
