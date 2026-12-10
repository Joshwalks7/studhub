-- StudHub database schema
--
-- connect-pg-simple creates and manages the session table separately.
-- This schema covers permanent marketplace data.

CREATE TABLE IF NOT EXISTS roles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    role_description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT,
    role_id BIGINT REFERENCES roles(id),
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    admin_message TEXT,
    seller_status VARCHAR(20) NOT NULL DEFAULT 'not_applied'
        CHECK (seller_status IN ('not_applied', 'pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS admin_message TEXT;

CREATE TABLE IF NOT EXISTS seller_applications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS one_pending_seller_application_per_user
    ON seller_applications (user_id)
    WHERE status = 'pending';

-- Add the registration name to an existing users table.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'users'
            AND column_name = 'name'
    ) THEN
        ALTER TABLE users
        ADD COLUMN name VARCHAR(100);
    END IF;
END $$;

-- Give existing users a temporary name derived from their email before
-- enforcing the required field for all future users.
UPDATE users
SET name = COALESCE(NULLIF(split_part(email, '@', 1), ''), 'User ' || id::TEXT)
WHERE name IS NULL;

ALTER TABLE users
ALTER COLUMN name SET NOT NULL;

-- Add role_id to an existing users table created before RBAC was introduced.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'users'
            AND column_name = 'role_id'
    ) THEN
        ALTER TABLE users
        ADD COLUMN role_id BIGINT REFERENCES roles(id);
    END IF;
END $$;

INSERT INTO roles (role_name, role_description)
VALUES
    ('standard', 'Standard buyer with access to marketplace purchasing'),
    ('vendor', 'Approved seller who can manage listings and fulfill orders'),
    ('admin', 'Administrator who can manage users, content, and marketplace operations')
ON CONFLICT (role_name) DO NOTHING;

-- Migrate existing users to the normalized role system.
-- Admin takes precedence if an account happens to satisfy more than one condition.
UPDATE users
SET role_id = (
    SELECT id
    FROM roles
    WHERE role_name = CASE
        WHEN users.is_admin = TRUE THEN 'admin'
        WHEN users.seller_status = 'approved' THEN 'vendor'
        ELSE 'standard'
    END
)
WHERE role_id IS NULL;

-- Make standard the default role for future registrations.
DO $$
DECLARE
    standard_role_id BIGINT;
BEGIN
    SELECT id
    INTO standard_role_id
    FROM roles
    WHERE role_name = 'standard';

    IF standard_role_id IS NOT NULL THEN
        EXECUTE format(
            'ALTER TABLE users ALTER COLUMN role_id SET DEFAULT %s',
            standard_role_id
        );
    END IF;
END $$;

ALTER TABLE users
ALTER COLUMN role_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS users_role_id_idx
    ON users (role_id);

CREATE TABLE IF NOT EXISTS listings (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    seller_id BIGINT NOT NULL REFERENCES users(id),
    listing_name VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    condition VARCHAR(30) NOT NULL,
    completion_percent NUMERIC(5, 2) NOT NULL
        CHECK (completion_percent >= 0 AND completion_percent <= 100),
    quantity_available INTEGER NOT NULL DEFAULT 1
        CHECK (quantity_available >= 0),
    image_url TEXT NOT NULL,
    image_attribution TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'available'
        CHECK (status IN ('available', 'reserved', 'sold')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE listings
ADD COLUMN IF NOT EXISTS image_attribution TEXT;

CREATE TABLE IF NOT EXISTS orders (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    buyer_id BIGINT NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
    sales_tax NUMERIC(10, 2) NOT NULL CHECK (sales_tax >= 0),
    shipping NUMERIC(10, 2) NOT NULL CHECK (shipping >= 0),
    total NUMERIC(10, 2) NOT NULL CHECK (total >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    listing_id BIGINT NOT NULL REFERENCES listings(id),
    seller_id BIGINT NOT NULL REFERENCES users(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    item_total NUMERIC(10, 2) NOT NULL CHECK (item_total >= 0),
    fulfillment_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (fulfillment_status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_status_history (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    order_item_id BIGINT NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
    changed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    previous_status VARCHAR(20)
        CHECK (previous_status IS NULL OR previous_status IN (
            'pending', 'processing', 'shipped', 'delivered', 'cancelled'
        )),
    new_status VARCHAR(20) NOT NULL
        CHECK (new_status IN (
            'pending', 'processing', 'shipped', 'delivered', 'cancelled'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS order_status_history_order_item_idx
    ON order_status_history (order_item_id, created_at);

CREATE TABLE IF NOT EXISTS seller_reviews (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reviewer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vendor_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'visible', 'hidden')),
    reviewed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT one_review_per_reviewer_vendor
        UNIQUE (reviewer_id, vendor_id)
);

ALTER TABLE seller_reviews
DROP CONSTRAINT IF EXISTS one_review_per_reviewer_vendor_order;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'one_review_per_reviewer_vendor'
    ) THEN
        ALTER TABLE seller_reviews
        ADD CONSTRAINT one_review_per_reviewer_vendor
            UNIQUE (reviewer_id, vendor_id);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS listings_seller_id_idx
    ON listings (seller_id);

CREATE INDEX IF NOT EXISTS listings_status_idx
    ON listings (status);

CREATE INDEX IF NOT EXISTS orders_buyer_id_idx
    ON orders (buyer_id);

CREATE INDEX IF NOT EXISTS order_items_order_id_idx
    ON order_items (order_id);

CREATE INDEX IF NOT EXISTS order_items_seller_id_idx
    ON order_items (seller_id);

CREATE INDEX IF NOT EXISTS seller_reviews_vendor_id_idx
    ON seller_reviews (vendor_id);

CREATE INDEX IF NOT EXISTS seller_reviews_status_idx
    ON seller_reviews (status);
