-- StudHub demo seed data
-- Password for every seeded account: P@$$w0rd!
-- Listing images are original local demo assets stored in public/images/seed.

BEGIN;

INSERT INTO roles (role_name, role_description)
VALUES
    ('standard', 'Standard buyer account'),
    ('vendor', 'Approved seller account'),
    ('admin', 'Administrator account')
ON CONFLICT (role_name) DO NOTHING;

INSERT INTO users (
    name,
    email,
    password_hash,
    role_id,
    is_admin,
    is_active,
    seller_status
)
VALUES
    (
        'Seed Buyer',
        'seed.buyer@studhub.test',
        '$2b$10$77eLkelFwvup1BVPdVHsEeBi8alTdm9hTu3WrD1QFX7TjsK8Zgtt.',
        (SELECT id FROM roles WHERE role_name = 'standard'),
        FALSE,
        TRUE,
        'not_applied'
    ),
    (
        'Seed Collector',
        'seed.collector@studhub.test',
        '$2b$10$77eLkelFwvup1BVPdVHsEeBi8alTdm9hTu3WrD1QFX7TjsK8Zgtt.',
        (SELECT id FROM roles WHERE role_name = 'standard'),
        FALSE,
        TRUE,
        'not_applied'
    ),
    (
        'Seed Vendor',
        'seed.vendor@studhub.test',
        '$2b$10$77eLkelFwvup1BVPdVHsEeBi8alTdm9hTu3WrD1QFX7TjsK8Zgtt.',
        (SELECT id FROM roles WHERE role_name = 'vendor'),
        FALSE,
        TRUE,
        'approved'
    ),
    (
        'Seed Brick Merchant',
        'seed.brickmerchant@studhub.test',
        '$2b$10$77eLkelFwvup1BVPdVHsEeBi8alTdm9hTu3WrD1QFX7TjsK8Zgtt.',
        (SELECT id FROM roles WHERE role_name = 'vendor'),
        FALSE,
        TRUE,
        'approved'
    ),
    (
        'Seed Administrator',
        'seed.admin@studhub.test',
        '$2b$10$77eLkelFwvup1BVPdVHsEeBi8alTdm9hTu3WrD1QFX7TjsK8Zgtt.',
        (SELECT id FROM roles WHERE role_name = 'admin'),
        TRUE,
        TRUE,
        'not_applied'
    )
ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    role_id = EXCLUDED.role_id,
    is_admin = EXCLUDED.is_admin,
    is_active = EXCLUDED.is_active,
    seller_status = EXCLUDED.seller_status,
    updated_at = NOW();

INSERT INTO listings (
    seller_id,
    listing_name,
    description,
    price,
    condition,
    completion_percent,
    quantity_available,
    image_url,
    image_attribution
)
SELECT
    u.id,
    listing_name,
    description,
    price,
    condition,
    completion_percent,
    quantity_available,
    image_url,
    image_attribution
FROM users AS u
CROSS JOIN (
    VALUES
        (
            'Seed Vendor',
            'Ewok Village Display',
            'A large forest-themed display set with the main structures included.',
            89.99,
            'Good',
            95.00,
            2,
            '/images/seed/forest-village.png',
            'Original StudHub demo image generated for this project.'
        ),
        (
            'Seed Vendor',
            'Classic Space Cruiser',
            'A vintage-inspired space cruiser with a few replacement parts.',
            54.99,
            'Fair',
            82.00,
            1,
            '/images/seed/space-cruiser.png',
            'Original StudHub demo image generated for this project.'
        ),
        (
            'Seed Vendor',
            'Medieval Blacksmith Shop',
            'A detailed medieval building with workshop accessories.',
            74.50,
            'Like new',
            100.00,
            1,
            '/images/seed/blacksmith-shop.png',
            'Original StudHub demo image generated for this project.'
        ),
        (
            'Seed Vendor',
            'Forest Hideout',
            'A compact woodland hideout with minifigure accessories.',
            29.95,
            'Good',
            90.00,
            3,
            '/images/seed/forest-hideout.png',
            'Original StudHub demo image generated for this project.'
        ),
        (
            'Seed Vendor',
            'Dragon Castle Gate',
            'A partially completed castle gate ready for a custom build.',
            45.00,
            'Good',
            68.00,
            2,
            '/images/seed/dragon-castle.png',
            'Original StudHub demo image generated for this project.'
        ),
        (
            'Seed Brick Merchant',
            'Modular City Corner',
            'A colorful city corner with storefront details and street pieces.',
            119.99,
            'Like new',
            100.00,
            1,
            '/images/seed/city-corner.png',
            'Original StudHub demo image generated for this project.'
        ),
        (
            'Seed Brick Merchant',
            'Mountain Outpost',
            'A rugged mountain outpost with terrain and vehicle pieces.',
            64.99,
            'Good',
            88.00,
            2,
            '/images/seed/mountain-outpost.png',
            'Original StudHub demo image generated for this project.'
        ),
        (
            'Seed Brick Merchant',
            'Pirate Harbor',
            'A harbor scene with docks, a small ship, and pirate figures.',
            104.75,
            'Good',
            93.00,
            1,
            '/images/seed/pirate-harbor.png',
            'Original StudHub demo image generated for this project.'
        ),
        (
            'Seed Brick Merchant',
            'Robot Workshop',
            'A custom robot workshop with tools and buildable machinery.',
            39.50,
            'Fair',
            76.00,
            4,
            '/images/seed/robot-workshop.png',
            'Original StudHub demo image generated for this project.'
        ),
        (
            'Seed Brick Merchant',
            'Winter Village Cottage',
            'A cozy winter cottage with seasonal decorations.',
            79.25,
            'Like new',
            100.00,
            1,
            '/images/seed/winter-cottage.png',
            'Original StudHub demo image generated for this project.'
        )
) AS seed_listing(
    seller_name,
    listing_name,
    description,
    price,
    condition,
    completion_percent,
    quantity_available,
    image_url,
    image_attribution
)
WHERE u.name = seed_listing.seller_name
  AND NOT EXISTS (
      SELECT 1
      FROM listings AS existing_listing
      WHERE existing_listing.seller_id = u.id
        AND existing_listing.listing_name = seed_listing.listing_name
  );

UPDATE listings AS l
SET
    image_url = seed_image.image_url,
    image_attribution = 'Original StudHub demo image generated for this project.',
    updated_at = NOW()
FROM users AS u
JOIN (
    VALUES
        ('seed.vendor@studhub.test', 'Ewok Village Display', '/images/seed/forest-village.png'),
        ('seed.vendor@studhub.test', 'Classic Space Cruiser', '/images/seed/space-cruiser.png'),
        ('seed.vendor@studhub.test', 'Medieval Blacksmith Shop', '/images/seed/blacksmith-shop.png'),
        ('seed.vendor@studhub.test', 'Forest Hideout', '/images/seed/forest-hideout.png'),
        ('seed.vendor@studhub.test', 'Dragon Castle Gate', '/images/seed/dragon-castle.png'),
        ('seed.brickmerchant@studhub.test', 'Modular City Corner', '/images/seed/city-corner.png'),
        ('seed.brickmerchant@studhub.test', 'Mountain Outpost', '/images/seed/mountain-outpost.png'),
        ('seed.brickmerchant@studhub.test', 'Pirate Harbor', '/images/seed/pirate-harbor.png'),
        ('seed.brickmerchant@studhub.test', 'Robot Workshop', '/images/seed/robot-workshop.png'),
        ('seed.brickmerchant@studhub.test', 'Winter Village Cottage', '/images/seed/winter-cottage.png')
) AS seed_image(seller_email, listing_name, image_url)
    ON u.email = seed_image.seller_email
WHERE l.seller_id = u.id
  AND l.listing_name = seed_image.listing_name;

UPDATE listings AS l
SET
    image_url = '/images/seed/city-corner.png',
    image_attribution = 'Original StudHub demo image generated for this project.',
    updated_at = NOW()
FROM users AS u
WHERE l.seller_id = u.id
  AND u.email = 'seed.brickmerchant@studhub.test'
  AND l.listing_name = 'Modular City Corner';

UPDATE listings AS l
SET
    image_url = '/images/seed/pirate-harbor.png',
    image_attribution = 'Original StudHub demo image generated for this project.',
    updated_at = NOW()
FROM users AS u
WHERE l.seller_id = u.id
  AND u.email = 'seed.brickmerchant@studhub.test'
  AND l.listing_name = 'Pirate Harbor';

DO $$
DECLARE
    buyer_one BIGINT;
    buyer_two BIGINT;
    vendor_one BIGINT;
    vendor_two BIGINT;
    admin_user BIGINT;
    listing_one BIGINT;
    listing_two BIGINT;
    listing_six BIGINT;
    listing_seven BIGINT;
    first_order BIGINT;
    second_order BIGINT;
BEGIN
    SELECT id INTO buyer_one FROM users WHERE email = 'seed.buyer@studhub.test';
    SELECT id INTO buyer_two FROM users WHERE email = 'seed.collector@studhub.test';
    SELECT id INTO vendor_one FROM users WHERE email = 'seed.vendor@studhub.test';
    SELECT id INTO vendor_two FROM users WHERE email = 'seed.brickmerchant@studhub.test';
    SELECT id INTO admin_user FROM users WHERE email = 'seed.admin@studhub.test';

    SELECT id INTO listing_one
    FROM listings
    WHERE seller_id = vendor_one AND listing_name = 'Ewok Village Display';

    SELECT id INTO listing_two
    FROM listings
    WHERE seller_id = vendor_one AND listing_name = 'Classic Space Cruiser';

    SELECT id INTO listing_six
    FROM listings
    WHERE seller_id = vendor_two AND listing_name = 'Modular City Corner';

    SELECT id INTO listing_seven
    FROM listings
    WHERE seller_id = vendor_two AND listing_name = 'Mountain Outpost';

    SELECT id INTO first_order
    FROM orders
    WHERE buyer_id = buyer_one AND total = 234.77;

    IF first_order IS NULL THEN
        INSERT INTO orders (
            buyer_id, status, subtotal, sales_tax, shipping, total
        )
        VALUES (buyer_one, 'delivered', 209.98, 16.80, 7.99, 234.77)
        RETURNING id INTO first_order;
    END IF;

    SELECT id INTO second_order
    FROM orders
    WHERE buyer_id = buyer_two AND total = 129.58;

    IF second_order IS NULL THEN
        INSERT INTO orders (
            buyer_id, status, subtotal, sales_tax, shipping, total
        )
        VALUES (buyer_two, 'delivered', 119.98, 9.60, 0.00, 129.58)
        RETURNING id INTO second_order;
    END IF;

    INSERT INTO order_items (
        order_id, listing_id, seller_id, quantity, unit_price, item_total,
        fulfillment_status
    )
    SELECT first_order, listing_one, vendor_one, 1, 89.99, 89.99, 'delivered'
    WHERE NOT EXISTS (
        SELECT 1 FROM order_items
        WHERE order_id = first_order AND listing_id = listing_one
    );

    INSERT INTO order_items (
        order_id, listing_id, seller_id, quantity, unit_price, item_total,
        fulfillment_status
    )
    SELECT first_order, listing_six, vendor_two, 1, 119.99, 119.99, 'delivered'
    WHERE NOT EXISTS (
        SELECT 1 FROM order_items
        WHERE order_id = first_order AND listing_id = listing_six
    );

    INSERT INTO order_items (
        order_id, listing_id, seller_id, quantity, unit_price, item_total,
        fulfillment_status
    )
    SELECT second_order, listing_two, vendor_one, 1, 54.99, 54.99, 'delivered'
    WHERE NOT EXISTS (
        SELECT 1 FROM order_items
        WHERE order_id = second_order AND listing_id = listing_two
    );

    INSERT INTO order_items (
        order_id, listing_id, seller_id, quantity, unit_price, item_total,
        fulfillment_status
    )
    SELECT second_order, listing_seven, vendor_two, 1, 64.99, 64.99, 'delivered'
    WHERE NOT EXISTS (
        SELECT 1 FROM order_items
        WHERE order_id = second_order AND listing_id = listing_seven
    );

    INSERT INTO seller_reviews (
        reviewer_id,
        vendor_id,
        order_id,
        rating,
        comment,
        status,
        reviewed_by,
        reviewed_at
    )
    VALUES
        (
            buyer_one,
            vendor_one,
            first_order,
            5,
            'The set arrived in great condition and was packed carefully.',
            'pending',
            NULL,
            NULL
        ),
        (
            buyer_two,
            vendor_two,
            second_order,
            4,
            'Good selection and accurate listing. A few pieces had light wear.',
            'visible',
            admin_user,
            NOW()
        )
    ON CONFLICT (reviewer_id, vendor_id) DO NOTHING;
END $$;

COMMIT;
