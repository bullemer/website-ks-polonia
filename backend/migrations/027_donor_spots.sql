-- Migration 027: Wall of Honor donor spots.
-- status: available -> reserved (online request) -> taken (confirmed by the club).
-- Names and messages are only shown publicly once a spot is 'taken'.

CREATE TABLE IF NOT EXISTS donor_spots (
    id             SERIAL PRIMARY KEY,
    category       VARCHAR(20) NOT NULL,
    position       INTEGER NOT NULL,
    donor_name     VARCHAR(200),
    donor_message  VARCHAR(500),
    donor_email    VARCHAR(320),
    status         VARCHAR(20) NOT NULL DEFAULT 'available'
                   CHECK (status IN ('available', 'reserved', 'taken')),
    transaction_id VARCHAR(100),
    reserved_at    TIMESTAMPTZ,
    confirmed_at   TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 79 spots, only when the table is still empty.
INSERT INTO donor_spots (category, position)
SELECT category, row_number() OVER (ORDER BY tier, n)
FROM (VALUES (1, 'platin', 2), (2, 'gold', 2), (3, 'traeger', 5),
             (4, 'silber', 20), (5, 'kibice', 50)) AS layout(tier, category, amount)
CROSS JOIN LATERAL generate_series(1, amount) AS n
WHERE NOT EXISTS (SELECT 1 FROM donor_spots);
