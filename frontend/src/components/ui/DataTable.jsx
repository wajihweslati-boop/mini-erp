// frontend/src/components/ui/DataTable.jsx
import React, { createContext, useContext, forwardRef } from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown, Inbox } from 'lucide-react';
import './DataTable.css';

/**
 * DataTable Component
 * A styled wrapper for HTML tables with sorting, loading states, and responsive design.
 * 
 * @example
 * <DataTable>
 *   <DataTable.Head>
 *     <DataTable.Row>
 *       <DataTable.HeaderCell sortable sortDirection="asc" onSort={() => {}}>Name</DataTable.HeaderCell>
 *       <DataTable.HeaderCell>Email</DataTable.HeaderCell>
 *     </DataTable.Row>
 *   </DataTable.Head>
 *   <DataTable.Body>
 *     <DataTable.Row>
 *       <DataTable.Cell>John Doe</DataTable.Cell>
 *       <DataTable.Cell>john@example.com</DataTable.Cell>
 *     </DataTable.Row>
 *   </DataTable.Body>
 * </DataTable>
 */

// Context to share table state
const DataTableContext = createContext({
  loading: false,
  striped: true,
  hoverable: true,
  compact: false,
});

// Main DataTable component
const DataTable = forwardRef(({
  children,
  className = '',
  loading = false,
  striped = true,
  hoverable = true,
  compact = false,
  stickyHeader = false,
  ...props
}, ref) => {
  return (
    <DataTableContext.Provider value={{ loading, striped, hoverable, compact }}>
      <div 
        className={`erp-datatable-wrapper ${className}`.trim()} 
        ref={ref}
        {...props}
      >
        <table className={`erp-datatable ${stickyHeader ? 'erp-datatable--sticky-header' : ''}`}>
          {children}
        </table>
      </div>
    </DataTableContext.Provider>
  );
});

DataTable.displayName = 'DataTable';

// Table Head
const Head = forwardRef(({ children, className = '', ...props }, ref) => {
  return (
    <thead className={`erp-datatable__head ${className}`.trim()} ref={ref} {...props}>
      {children}
    </thead>
  );
});

Head.displayName = 'DataTable.Head';

// Table Body
const Body = forwardRef(({ children, className = '', ...props }, ref) => {
  const { striped, hoverable, loading } = useContext(DataTableContext);
  
  const bodyClasses = [
    'erp-datatable__body',
    striped && 'erp-datatable__body--striped',
    hoverable && 'erp-datatable__body--hoverable',
    loading && 'erp-datatable__body--loading',
    className,
  ].filter(Boolean).join(' ');

  return (
    <tbody className={bodyClasses} ref={ref} {...props}>
      {children}
    </tbody>
  );
});

Body.displayName = 'DataTable.Body';

// Table Row
const Row = forwardRef(({ 
  children, 
  className = '', 
  selected = false,
  clickable = false,
  onClick,
  ...props 
}, ref) => {
  const rowClasses = [
    'erp-datatable__row',
    selected && 'erp-datatable__row--selected',
    clickable && 'erp-datatable__row--clickable',
    className,
  ].filter(Boolean).join(' ');

  return (
    <tr 
      className={rowClasses} 
      ref={ref} 
      onClick={clickable ? onClick : undefined}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={clickable ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.(e);
        }
      } : undefined}
      {...props}
    >
      {children}
    </tr>
  );
});

Row.displayName = 'DataTable.Row';

// Header Cell
const HeaderCell = forwardRef(({
  children,
  className = '',
  sortable = false,
  sortDirection = null, // 'asc' | 'desc' | null
  onSort,
  align = 'left',
  width,
  ...props
}, ref) => {
  const { compact } = useContext(DataTableContext);
  
  const cellClasses = [
    'erp-datatable__header-cell',
    sortable && 'erp-datatable__header-cell--sortable',
    sortDirection && `erp-datatable__header-cell--sorted-${sortDirection}`,
    compact && 'erp-datatable__header-cell--compact',
    `erp-datatable__header-cell--align-${align}`,
    className,
  ].filter(Boolean).join(' ');

  const handleClick = () => {
    if (sortable && onSort) {
      onSort();
    }
  };

  const handleKeyDown = (e) => {
    if (sortable && onSort && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onSort();
    }
  };

  const getSortIcon = () => {
    if (!sortable) return null;
    
    if (sortDirection === 'asc') {
      return <ChevronUp className="erp-datatable__sort-icon erp-datatable__sort-icon--active" size={16} />;
    }
    if (sortDirection === 'desc') {
      return <ChevronDown className="erp-datatable__sort-icon erp-datatable__sort-icon--active" size={16} />;
    }
    return <ChevronsUpDown className="erp-datatable__sort-icon" size={16} />;
  };

  return (
    <th
      className={cellClasses}
      ref={ref}
      onClick={sortable ? handleClick : undefined}
      onKeyDown={sortable ? handleKeyDown : undefined}
      tabIndex={sortable ? 0 : undefined}
      role={sortable ? 'button' : undefined}
      aria-sort={sortDirection === 'asc' ? 'ascending' : sortDirection === 'desc' ? 'descending' : undefined}
      style={{ width }}
      {...props}
    >
      <div className="erp-datatable__header-content">
        <span className="erp-datatable__header-text">{children}</span>
        {getSortIcon()}
      </div>
    </th>
  );
});

HeaderCell.displayName = 'DataTable.HeaderCell';

// Data Cell
const Cell = forwardRef(({
  children,
  className = '',
  align = 'left',
  truncate = false,
  ...props
}, ref) => {
  const { compact } = useContext(DataTableContext);
  
  const cellClasses = [
    'erp-datatable__cell',
    compact && 'erp-datatable__cell--compact',
    truncate && 'erp-datatable__cell--truncate',
    `erp-datatable__cell--align-${align}`,
    className,
  ].filter(Boolean).join(' ');

  return (
    <td className={cellClasses} ref={ref} {...props}>
      {children}
    </td>
  );
});

Cell.displayName = 'DataTable.Cell';

// Empty State
const Empty = forwardRef(({
  children,
  className = '',
  icon: Icon = Inbox,
  title = 'No data available',
  description = '',
  colSpan = 1,
  ...props
}, ref) => {
  return (
    <tr className={`erp-datatable__empty-row ${className}`.trim()} ref={ref} {...props}>
      <td colSpan={colSpan} className="erp-datatable__empty-cell">
        <div className="erp-datatable__empty-content">
          <Icon className="erp-datatable__empty-icon" size={48} strokeWidth={1.5} />
          <h3 className="erp-datatable__empty-title">{title}</h3>
          {description && (
            <p className="erp-datatable__empty-description">{description}</p>
          )}
          {children && (
            <div className="erp-datatable__empty-actions">{children}</div>
          )}
        </div>
      </td>
    </tr>
  );
});

Empty.displayName = 'DataTable.Empty';

// Loading Skeleton Row
const LoadingRow = forwardRef(({ 
  columns = 5, 
  className = '',
  ...props 
}, ref) => {
  return (
    <tr className={`erp-datatable__loading-row ${className}`.trim()} ref={ref} {...props}>
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="erp-datatable__cell">
          <div className="erp-datatable__skeleton" />
        </td>
      ))}
    </tr>
  );
});

LoadingRow.displayName = 'DataTable.LoadingRow';

// Loading State Component
const Loading = forwardRef(({
  columns = 5,
  rows = 5,
  className = '',
  ...props
}, ref) => {
  return (
    <tbody className={`erp-datatable__body ${className}`.trim()} ref={ref} {...props}>
      {Array.from({ length: rows }).map((_, i) => (
        <LoadingRow key={i} columns={columns} />
      ))}
    </tbody>
  );
});

Loading.displayName = 'DataTable.Loading';

// Attach sub-components
DataTable.Head = Head;
DataTable.Body = Body;
DataTable.Row = Row;
DataTable.HeaderCell = HeaderCell;
DataTable.Cell = Cell;
DataTable.Empty = Empty;
DataTable.Loading = Loading;
DataTable.LoadingRow = LoadingRow;

export default DataTable;
