# Copilot Instructions for Mini ERP

## Build and Run Commands

### Backend (Express/Node.js)
```bash
cd backend
npm install
npm run dev      # Development with nodemon (port 5000)
npm start        # Production
```

### Frontend (React)
```bash
cd frontend
npm install
npm start        # Development (port 3000)
npm run build    # Production build
npm test         # Run tests
npm test -- --testPathPattern="filename"  # Single test file
```

### Database Setup
```bash
# Run database.sql to initialize MySQL schema
mysql -u root -p < database.sql
```

## Architecture

### Backend Structure (MVC Pattern)
- **Routes** (`routes/`) → Define API endpoints, apply middleware
- **Controllers** (`controllers/`) → Handle request/response, business logic orchestration
- **Models** (`models/`) → Direct database queries using mysql2 connection pool
- **Services** (`services/`) → External integrations (email, SMS, Stripe payments)
- **Middleware** → `authMiddleware.js` (JWT auth), `roleMiddleware.js` (RBAC)

### Frontend Structure
- **Pages** (`src/pages/`) → Route-level components organized by feature
- **Services** (`src/services/`) → API calls via axios instance with auth interceptor
- **Context** → `AuthContext` (user/role state), `ThemeContext`, `LanguageContext`
- **i18n** → Translations in `src/i18n/locales/` (fr, en, ar)

### Data Flow
1. Frontend services call `/api/*` endpoints via axios (`services/api.js`)
2. Backend routes apply `protect` middleware for JWT verification
3. Role middleware (`isAdmin`, `isAdminOrManager`) controls access
4. Controllers use Models to query MySQL, scoped by `companyId`

## Key Conventions

### Multi-tenancy
All data is scoped by `companyId`. Models always include `companyId` in WHERE clauses:
```javascript
const invoice = await Invoice.getById(req.params.id, req.user.companyId);
```

### Role-Based Access Control
Three roles with hierarchical permissions:
- `admin` → Full access (CRUD all entities, user management)
- `manager` → Create/edit (invoices, quotes, products, clients)
- `commercial` → Read-only access

### API Response Format
```javascript
// Success
{ success: true, data: {...}, message: "optional" }

// Error
{ success: false, message: "Error description" }
```

### Invoice/Quote Numbering
Auto-generated format: `FACT-YYYY-NNNN` or `DEV-YYYY-NNNN`
```javascript
const invoiceNumber = await generateInvoiceNumber(companyId);
```

### Authentication
- JWT tokens stored in localStorage (`token`, `user`)
- Frontend axios interceptor adds `Authorization: Bearer <token>` header
- Backend `protect` middleware validates token and attaches `req.user`

### Stock Management
Products track `stock` quantity. Invoice creation auto-decrements stock:
```javascript
await Product.updateStock(product_id, quantity, companyId);
```

## External Services Configuration

### Required Environment Variables (backend/.env)
```
DB_HOST, DB_USER, DB_PASSWORD, DB_NAME
JWT_SECRET
STRIPE_SECRET_KEY          # Payment processing
SMTP_HOST, SMTP_USER, SMTP_PASS  # Email (nodemailer)
TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN  # SMS OTP
```

### Frontend Environment (frontend/.env)
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_STRIPE_PUBLIC_KEY
```
