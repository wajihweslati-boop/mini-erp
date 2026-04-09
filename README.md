# Mini ERP

Invoicing and inventory management system with multi-tenant support.

## Quick Start

```bash
# Install dependencies
npm run install:all

# Set up database
mysql -u root -p < database.sql

# Configure environment
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Edit both .env files with your credentials

# Run development
npm run dev:backend    # Terminal 1 - API on :5000
npm run dev:frontend   # Terminal 2 - App on :3000
```

## Commands

| Command | Description |
|---------|-------------|
| `npm run install:all` | Install all dependencies |
| `npm run dev:backend` | Start backend (nodemon) |
| `npm run dev:frontend` | Start frontend (Vite) |
| `npm run build` | Build frontend for production |

### Production

```bash
# Backend
cd backend && npm start

# Frontend (serve dist folder)
cd frontend && npm run build
npx serve -s dist -l 3000
```

## Project Structure

```
mini-erp/
├── backend/
│   ├── config/          # Database configuration
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Auth, roles, error handling
│   ├── models/          # Database queries
│   ├── routes/          # API endpoints
│   ├── services/        # Email, SMS, payments
│   └── server.js        # Entry point
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/  # Reusable UI components
│       ├── context/     # Auth, Theme, Language state
│       ├── i18n/        # Translations (FR, EN, AR)
│       ├── pages/       # Route-level components
│       ├── services/    # API client
│       └── styles/      # Design tokens & CSS
│
└── database.sql         # MySQL schema
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, React Router 7, Bootstrap 5 |
| Backend | Express 4, Node.js |
| Database | MySQL |
| Auth | JWT + bcrypt |
| Payments | Stripe |
| Email/SMS | Nodemailer, Twilio |

## Environment Variables

### Backend (.env)
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=mini_erp
JWT_SECRET=your_secret
STRIPE_SECRET_KEY=sk_test_...
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000/api
VITE_STRIPE_PUBLIC_KEY=pk_test_...
```

## User Roles

- **Admin** - Full access
- **Manager** - Create/edit invoices, quotes, products, clients
- **Commercial** - Read-only access
