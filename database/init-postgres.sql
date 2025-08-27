-- PostgreSQL initialization script for Render deployment
-- Create schools table
CREATE TABLE IF NOT EXISTS schools (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(500) NOT NULL,
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample data for testing
INSERT INTO schools (name, address, latitude, longitude) VALUES
('Delhi Public School', 'Sector 45, Gurgaon, Haryana', 28.4595, 77.0266),
('Ryan International School', 'Vasant Kunj, New Delhi', 28.5200, 77.1500),
('Modern School', 'Barakhamba Road, New Delhi', 28.6139, 77.2090),
('St. Columba School', 'Ashok Place, New Delhi', 28.6304, 77.2177),
('The Shri Ram School', 'Moulsari Avenue, DLF Phase III, Gurgaon', 28.4743, 77.1122)
ON CONFLICT DO NOTHING;

-- Show the created table structure
\d schools;
