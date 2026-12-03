# StudHub Six-Day Completion Plan

StudHub is a LEGO marketplace built with Node.js, Express, EJS, PostgreSQL, and a small MVC-style structure. Buyers browse LEGO listings, add items to a session cart, check out, and view their orders. Approved sellers manage their own listings and fulfill their own order items. Administrators manage seller approval and marketplace oversight.

This plan is designed for the remaining six days. The goal is a dependable course-project application with a complete buyer flow, basic role-based access control, seller fulfillment, useful feedback messages, and a verified Render deployment.

## Current project status

### Working or substantially complete

- Express server uses ES modules.
- EJS views are configured under `src/views`.
- Static files are served from `public/`.
- PostgreSQL connection pool exists in `src/models/db.js`.
- `schema.sql` runs during startup through `setupDatabase()`.
- PostgreSQL session storage uses `connect-pg-simple`.
- Session cart functionality exists.
- Available listings are retrieved from PostgreSQL.
- Product listing and product detail pages exist.
- Add-to-cart validates listing availability and quantity.
- Cart details calculate item subtotals, tax, shipping, and total.
- Checkout revalidates inventory before creating an order.
- Checkout creates `orders` and `order_items` in a transaction.
- Inventory decreases after a successful order.
- Sold listings receive a `sold` status when quantity reaches zero.
- Buyer order history is queried from PostgreSQL.
- Orders view displays purchased item information and statuses.
- Shared header, footer, and CSS tokens exist.
- Page-specific CSS is loaded through middleware and route configuration.
- A temporary `/dev/login` route exists for testing as buyer ID 2.

### Existing database tables

- `users`: account identity, password hash, admin flag, seller status, and timestamps.
- `listings`: seller, listing information, price, condition, completion percentage, image URL, quantity, status, and timestamps.
- `orders`: buyer, overall status, subtotal, tax, shipping, total, and timestamps.
- `order_items`: order, listing, seller, quantity, price snapshot, item total, fulfillment status, and timestamps.
- `session`: created and managed by `connect-pg-simple`.

### Important limitations to resolve

- There is no real signup or login flow yet.
- The current user ID is supplied only by the temporary development login route.
- Authentication checks are repeated inside controllers instead of middleware.
- There is no finished buyer/vendor/admin authorization system.
- Sellers cannot yet manage listings or update fulfillment statuses.
- The orders page displays flat order-item rows rather than grouped order cards.
- Flash messaging is not implemented.
- 404 and 500 error pages/handlers are not finished.
- The database has schema and test data, but no repeatable seed process.
- Deployment configuration still needs to be verified on Render.
- Image URLs remain externally supplied; S3 is out of scope for this deadline.

## Role model

Use the current database fields instead of creating unnecessary duplicate role data:

- Buyer: any authenticated user by default.
- Vendor/seller: authenticated user with `seller_status = 'approved'`.
- Admin: authenticated user with `is_admin = TRUE`.

Authorization must be checked on the server for every protected action. Hiding a button in EJS is not sufficient protection.

## Day 1 — Authentication foundation and session identity

### Goal

Replace the temporary test identity with real account creation and login while preserving the existing session cart and order flow.

### Tasks

- Install and configure a password-hashing library such as `bcrypt`.
- Add signup route, controller, model function, and EJS view.
- Validate email format, required fields, and password requirements.
- Hash passwords before inserting users.
- Prevent duplicate email registration.
- Add login route, controller, model function, and EJS view.
- Compare submitted passwords with stored hashes.
- Store the authenticated user ID in `req.session.userId`.
- Add logout that destroys or clears the session identity.
- Add a temporary way to display whether a user is signed in.
- Keep `/dev/login` only until real login has been verified, then remove or disable it.

### Acceptance checks

- A new user can sign up.
- The stored database value is a hash, never the plaintext password.
- A registered user can log in and remain logged in across requests.
- An incorrect password fails without revealing which credential was wrong.
- Logout prevents access to protected pages.

## Day 2 — Authentication middleware and RBAC

### Goal

Centralize authentication and enforce buyer, vendor, and admin permissions.

### Tasks

- Create `requireAuth` middleware that checks `req.session.userId`.
- Create role middleware for approved vendors and admins.
- Apply authentication middleware to `/orders`, checkout, and future account routes.
- Apply approved-vendor middleware to vendor listing and fulfillment routes.
- Apply admin middleware to seller approval and administrative routes.
- Decide whether unauthorized users should be redirected to login or receive a 401/403 response.
- Remove duplicated temporary authentication checks once middleware is verified.
- Remove `/dev/login` after real login is working.
- Add a safe way for the current user to log out.

### Acceptance checks

- Anonymous users cannot view protected order data.
- A buyer cannot access vendor or admin actions.
- A pending or rejected seller cannot perform approved-vendor actions.
- An approved seller cannot access admin-only actions.
- Every authorization decision is enforced in middleware or the controller, never only in the view.

## Day 3 — Seller workflows and order fulfillment

### Goal

Complete the seller side without exposing other buyers' private order information.

### Tasks

- Add seller listing management routes and views.
- Allow approved vendors to create a listing assigned to their own user ID.
- Allow vendors to view only their own listings.
- Add edit and deactivate/sold controls as needed for the project scope.
- Add a seller order view that queries `order_items.seller_id = req.session.userId`.
- Display only the order items belonging to that seller.
- Do not expose the buyer's unrelated order items to the seller.
- Add a route to update an individual `order_items.fulfillment_status`.
- Validate allowed status transitions and ownership before updating.
- Decide how the overall `orders.status` is derived or updated when item statuses change.

### Acceptance checks

- A seller sees only their listings.
- A seller sees only their own items inside customer orders.
- A seller cannot update another seller's order item.
- A buyer can see their own order and item statuses.
- Inventory and fulfillment updates do not bypass database ownership checks.

## Day 4 — Flash messaging, validation, and error handling

### Goal

Replace raw response messages with user-friendly feedback and finish common failure paths.

### Tasks

- Add session-based flash messaging middleware.
- Display flash messages in the shared header or another shared partial.
- Add success messages for signup, login, logout, add-to-cart, checkout, and status updates.
- Add error messages for invalid credentials, duplicate email, invalid quantity, unavailable listings, and failed checkout.
- Redirect users back to the relevant page after normal form errors where appropriate.
- Create a friendly 404 view and final not-found middleware.
- Create a friendly 500 view and final error-handling middleware.
- Log useful server-side diagnostics without exposing stack traces in production.
- Validate IDs, quantities, prices, status values, and required form fields at the server boundary.
- Confirm failed checkout transactions leave the cart and inventory consistent.

### Acceptance checks

- Users receive feedback after important actions.
- Database errors do not expose SQL, credentials, or stack traces to visitors.
- Invalid URLs show a styled 404 page.
- Unexpected errors show a styled 500 page.
- Failed checkout does not create a partial order.

## Day 5 — Database seeding, buyer experience, and cleanup

### Goal

Make the project easy to demonstrate from a clean database and polish the main flows.

### Tasks

- Create a repeatable seed script or SQL seed file.
- Seed one admin, one approved vendor, one buyer, and several listings.
- Ensure seed passwords are hashed test passwords.
- Make the seed process safe to run intentionally without duplicating test records.
- Group the buyer's order page by order ID if time allows.
- Display order date, totals, overall status, and purchased items clearly.
- Add buyer-facing empty states for no listings, empty cart, and no orders.
- Remove dead placeholder text and unused development-only code.
- Review all links, form actions, redirects, and page-specific styles.
- Confirm the checkout flow clears the session cart only after successful order creation.

### Acceptance checks

- A clean database can be prepared with documented commands.
- The seeded accounts demonstrate each role.
- The complete buyer flow works: signup/login, browse, cart, checkout, order history.
- The complete vendor flow works: approval, listing access, seller order view, fulfillment update.
- The admin flow can approve a seller or otherwise demonstrate admin access.

## Day 6 — Render deployment and final verification

### Goal

Deploy a working production version and test the application as a grader or visitor would.

### Tasks

- Confirm `.env` is ignored and secrets are not committed.
- Use Render environment variables for `DATABASE_URL`, `SESSION_SECRET`, and `NODE_ENV=production`.
- Use the Render-provided `PORT`; do not hard-code a production port.
- Use a Render PostgreSQL database or another hosted PostgreSQL provider.
- Use the production start command `node server.js` unless the package script is updated to avoid requiring a local `.env` file.
- Confirm the server binds to the Render port and public interface.
- Configure proxy trust if secure session cookies are used behind Render's proxy.
- Run the schema and seed process against the intended deployment database.
- Verify signup, login, logout, protected routes, cart, checkout, order history, vendor access, and admin access on the deployed URL.
- Test invalid URLs and forced server errors.
- Review Render logs for startup, database, session, and routing errors.
- Make a final commit with a clear message and record the deployed URL.

### Final production checks

- No secrets appear in Git history or rendered pages.
- Anonymous users cannot access private buyer, vendor, or admin data.
- A buyer cannot read another buyer's orders by changing a URL parameter.
- A vendor cannot read another vendor's order items.
- Checkout cannot oversell inventory.
- Sessions persist across normal navigation.
- Static CSS and images load on the deployed site.
- Render can restart the service without losing permanent data.

## Scope cuts if time becomes tight

Keep these features ahead of visual polish:

1. Signup, login, logout, and password hashing.
2. Authentication middleware and server-side RBAC.
3. Buyer checkout and order history.
4. Vendor fulfillment access with ownership checks.
5. Flash messages and 404/500 handling.
6. Seed data and Render verification.

Defer these first if necessary:

- S3 image uploads.
- Payment processing or card data.
- Email notifications.
- Advanced admin dashboards.
- Multiple images per listing.
- Complex order grouping or analytics.
- Search, filtering, and pagination.
- Sophisticated status transition workflows.

## Definition of done

StudHub is ready for submission when a fresh visitor can create an account, log in, browse database-backed LEGO listings, add available items to a session cart, check out once, view their own order history, and receive useful feedback. An approved vendor can manage their own marketplace work, an admin can perform the designated administrative action, unauthorized users are blocked, and the deployed Render application survives a restart without losing database-backed data.

## Requirements added from the final project document

The following requirements were not explicit enough in the original six-day plan and must be accounted for before submission.

### 1. User-generated content and interaction

StudHub needs a user interaction feature beyond browsing and checkout. The simplest fit is listing reviews and ratings.

- Add a `reviews` table related to both `users` and `listings`.
- Allow authenticated buyers to submit a review and rating for a listing they purchased.
- Validate rating range, required review text, and ownership/purchase eligibility.
- Display reviews dynamically on the listing detail page.
- Allow users to edit and delete only their own reviews.
- Allow an admin to remove or flag inappropriate reviews.
- Add appropriate foreign keys and decide whether deleted users/listings should cascade or set related values to NULL.
- Add an empty-review state and friendly validation messages.

If reviews cannot be completed in the available time, a seller-application submission system may satisfy the interaction requirement only if users can submit, view, edit, and delete their own application. Reviews are the clearer demonstration for this marketplace.

### 2. Admin dashboard must be a real management interface

The admin role must have a visible, protected dashboard rather than only a role flag.

- Add an admin dashboard route and view.
- View and manage users and their roles/statuses.
- Approve or reject pending seller applications.
- Add, edit, and delete or deactivate core listing content.
- View relevant operational data such as listings, orders, inventory, and pending actions.
- View and moderate user-generated reviews.
- Provide a clear unauthorized response for buyers and vendors who attempt to access admin routes.
- Ensure admin changes are saved to PostgreSQL and appear immediately in public pages.

### 3. Multi-stage workflow must include visible status history

The current order and fulfillment statuses demonstrate a workflow, but the final project document also expects users to see the current status and its history.

- Keep the order workflow: cart, checkout, order placed, processing, shipped, delivered, or cancelled.
- Keep the seller approval workflow: not applied, pending, approved, or rejected.
- Add an order status history or fulfillment history table if necessary.
- Record who made a status change, the prior status, the new status, and the timestamp.
- Display the current status and a simple timeline/history on the buyer order page.
- Display only the relevant fulfillment history to the appropriate seller.
- Prevent invalid status transitions and unauthorized updates.

### 4. Database design evidence

The database must demonstrate deliberate relational design, not only working queries.

- Keep multiple normalized tables with foreign keys.
- Use appropriate numeric, text, boolean, timestamp, and status data types.
- Document why users, listings, orders, order items, sessions, reviews, and history are separate tables.
- Document the use of `ON DELETE CASCADE` and `ON DELETE SET NULL` where appropriate.
- Generate an ERD from pgAdmin showing all final tables and relationships.
- Update `schema.sql` so the final schema can be recreated from a clean database.
- Make sure any schema changes made manually in pgAdmin are also represented in the project files.

### 5. Server-side rendering and code requirements

- All user-facing pages must be server-rendered with EJS.
- Keep ESM import/export syntax throughout the project; do not use CommonJS `require`.
- Use dynamic routes for resources such as `/products/:listingId`, reviews, seller actions, and admin actions.
- Keep clean, meaningful URL structures.
- Continue using partials for repeated header, footer, and shared message markup.
- Keep models, controllers, views, routes, and middleware separated by responsibility.
- Use middleware for authentication, authorization, validation, and error handling.
- Keep a centralized global error handler.
- Use `try/catch` where errors should be translated or passed to the global handler; do not silently hide database failures.

### 6. Security and validation requirements

- Use parameterized SQL for every database query.
- Validate all form inputs on the server, including signup, login, listings, reviews, quantities, and status updates.
- Sanitize user-generated text before displaying or storing it as appropriate for the chosen approach.
- Hash passwords with bcrypt or a comparable library.
- Use secure session settings, an appropriate production cookie configuration, and the PostgreSQL session store.
- Do not leak SQL messages, stack traces, credentials, or other system details to visitors.
- Remove `/dev/login` and any other development-only bypass before production deployment.
- Confirm ownership checks for buyer orders, seller listings, seller fulfillment records, and user reviews.

### 7. README and submission documentation

Create a root-level `README.md` containing:

- Project description: what StudHub does and who it serves.
- Setup and startup instructions.
- Database setup and seed instructions.
- A project schema section with the exported pgAdmin ERD image.
- User roles and the permissions of buyers, vendors, and admins.
- One test email/username for each role, without listing passwords.
- The required shared test password should be used for those accounts: `P@$$w0rd!`.
- Live Render deployment URL.
- Known limitations and incomplete features.
- A short explanation of the main workflow and important security decisions.

Do not put test passwords, session secrets, database URLs, or other secrets in the README.

### 8. Git history and repository quality

- Reach at least 15 substantial commits before submission.
- Make commits represent meaningful milestones, such as authentication, middleware, RBAC, seller workflow, reviews, admin dashboard, error handling, seeding, and deployment.
- Avoid manufacturing one-line commits merely to reach the count.
- Keep the repository organized and consistently formatted.
- Remove unused files, temporary debugging code, and dead routes.
- Confirm the final repository contains the schema, seed process, README, ERD image, and all required source files.

## Final requirements gap review

Before submission, verify that the application demonstrates all of these concepts:

- Related normalized PostgreSQL tables with intentional foreign-key behavior.
- Session-based authentication with hashed passwords.
- Three genuinely different permission levels: buyer, approved vendor, and admin.
- Protected routes and server-side authorization.
- Server-rendered EJS pages, dynamic resource routes, and reusable partials.
- MVC organization, middleware, centralized errors, and appropriate `try/catch` use.
- Admin-managed dynamic listing content.
- User-generated reviews or an equivalent account-owned submission with edit/delete.
- A multi-stage workflow with current status and visible history.
- Admin dashboard with user, content, moderation, and operational controls.
- Parameterized queries, validation, sanitization, secure sessions, and safe error messages.
- Stable Render deployment with production environment variables and PostgreSQL.
- Root README, ERD image, role documentation, test accounts, known limitations, and at least 15 substantial commits.
