# Tulin Agrovet

Static storefront with a Node.js and MySQL admin dashboard.

## Requirements

- Node.js 20+
- MySQL 8.0+ or MariaDB 10.5+

## Create the database

Import the schema first, then the sample catalog:

```powershell
mysql -u root -p < database/schema.sql
mysql -u root -p tulin_agrovet < database/seed.sql
```

In XAMPP, you can import `database/schema.sql` and `database/seed.sql` separately using phpMyAdmin.

If the database already exists, also run `database/migrations/001_career_applications.sql` to add the careers application table.

## Configure and run

From the project directory:

```powershell
npm install
$env:DB_HOST="127.0.0.1"
$env:DB_PORT="3306"
$env:DB_NAME="tulin_agrovet"
$env:DB_USER="root"
$env:DB_PASSWORD="your-mysql-password"
$env:SESSION_SECRET="replace-with-a-long-random-secret"
npm start
```

Open the one-time setup at `http://localhost:8080/admin/setup`, create the first administrator, then sign in at `http://localhost:8080/admin/login`. Setup automatically disables after an active super administrator exists.

Do not commit real passwords or session secrets. `DB_PASSWORD` may be empty only for a local development MySQL account that has no password.

## Admin dashboard

- Overview: sales today, order count, pending orders, enquiries and stock alerts
- Products: add/edit the catalog, prices, packages, usage, images and stock
- Orders: update fulfilment and payment status
- Customers: order count and lifetime value
- Inventory: current levels and low-stock warnings
- Enquiries: status and follow-up notes
- Career applications: review job, internship, and attachment applications and download CVs securely

The public careers menu links to separate `job-application.html`, `internship-application.html`, and `attachment-application.html` pages. Student placement documents should be combined into one upload.

Career CV uploads are limited to PDF/DOC/DOCX and 5 MB, stored outside the public web paths in `private_uploads/careers`, and excluded from Git. Back up this folder securely and limit access to authorized administrators.

## Database tables

`admin_users`, `categories`, `products`, `inventory_movements`, `customers`, `delivery_options`, `coupons`, `orders`, `order_items`, `payments`, `enquiries`, and `career_applications`.
