# Protekt

Protekt is a full-stack e-commerce demo for sexual wellness products, built as a portfolio project. It currently sells condoms in multiple pack sizes; lubricants and other products are planned. Payments run through Razorpay in test mode, and all product images are AI-generated mockups.

## Features

- **18+ Age Gate and Verification:** Visitors must confirm they are 18 or older before browsing, and account registration requires a date of birth showing the user is at least 18.
- **Product Catalog:** Browse active products, search by name or description, and filter by material (latex or non-latex) and category.
- **Pack Variants and Stock:** Each product supports multiple pack sizes (1, 3, 6, 12, or 24 pieces) with per-variant pricing, SKU, stock count, and expiry date checks. Expired or out-of-stock variants cannot be added to the cart or checked out.
- **JWT Authentication:** User registration, login, and automatic access-token refresh using JWT.
- **Shopping Cart:** Add items, update quantities, and remove items with server-side stock and availability validation.
- **Checkout and Stock Reservation:** Collects shipping details with a discreet-packaging option, reserves variant stock for a limited window (`ORDER_RESERVATION_MINUTES`, 15 minutes by default), and automatically restores stock if a pending order expires or is cancelled.
- **Razorpay Test-Mode Payments:** Creates Razorpay orders, verifies payment signatures on the backend, and handles `order.paid`, `payment.captured`, and `payment.failed` webhooks.
- **Verified-Buyer Reviews:** Users with a paid, shipped, or delivered order for a product can submit one rating and comment per product. Reviewer identities are hidden and shown as "Verified buyer".

## Tech Stack

**Backend**
- Python 3.12, Django 6.1.1, Django REST Framework 3.18.1
- `djangorestframework_simplejwt` 5.5.1 (JWT authentication)
- `django-filter` 26.1, `django-cors-headers` 4.9.0
- `razorpay` 2.0.1, `pillow` 12.3.0, `python-dotenv` 1.2.4
- SQLite (`db.sqlite3`)

**Frontend**
- React 19.2.8, React Router 7.18.4, Axios 1.20.0
- Tailwind CSS 4.3.3 (`@tailwindcss/vite`), Vite 8.3.0
- ESLint 10.10.0

## Screenshots

*Product images in the app are AI-generated mockups.*

![Product Catalog](docs/screenshots/catalog.png)
![Product Detail and Reviews](docs/screenshots/product-detail.png)
![Cart and Checkout](docs/screenshots/cart-checkout.png)
![Orders and Payment](docs/screenshots/orders.png)

## Run Locally

### 1. Backend (Django)

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

- **Windows (PowerShell):** `.\venv\Scripts\Activate.ps1`
- **macOS / Linux:** `source venv/bin/activate`

Install dependencies and configure environment variables:

```bash
pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` and set your local values:

```env
SECRET_KEY=your-django-secret-key
RAZORPAY_KEY_ID=your-razorpay-test-key-id
RAZORPAY_KEY_SECRET=your-razorpay-test-key-secret
RAZORPAY_WEBHOOK_SECRET=your-razorpay-webhook-secret
DEBUG=True
```

Optional environment variables supported in `backend/config/settings.py`: `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` (defaults to `http://localhost:3000,http://localhost:5173,http://127.0.0.1:5173`), and `ORDER_RESERVATION_MINUTES` (defaults to `15`).

Run migrations and start the server:

```bash
python manage.py migrate
python manage.py runserver
```

The API runs at `http://127.0.0.1:8000/api/`. To run the backend tests:

```bash
python manage.py test
```

### 2. Frontend (React + Vite)

In a separate terminal:

```bash
cd frontend
npm install
cp .env.example .env
```

`frontend/.env` uses:

```env
VITE_API_URL=http://127.0.0.1:8000/api
```

Start the development server:

```bash
npm run dev
```

The app runs at `http://localhost:5173`.

## Planned

- Lubricants and additional sexual wellness product categories beyond condoms.
