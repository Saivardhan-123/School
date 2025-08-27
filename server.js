require('dotenv').config();
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");

// Try to connect to database, fallback to in-memory if not available
let db = null;
let useDatabase = false;

try {
  db = require("./db");
  if (db) {
    useDatabase = true;
    console.log("✅ Using MySQL Database");
  } else {
    console.log("⚠️ Database not available, using in-memory storage");
    useDatabase = false;
  }
} catch (error) {
  console.log("⚠️ Database not available, using in-memory storage");
  useDatabase = false;
}

// In-memory fallback data
let schools = [
  {
    id: 1,
    name: 'Delhi Public School',
    address: 'Sector 45, Gurgaon, Haryana',
    latitude: 28.4595,
    longitude: 77.0266,
    created_at: new Date().toISOString()
  },
  {
    id: 2,
    name: 'Ryan International School',
    address: 'Vasant Kunj, New Delhi',
    latitude: 28.5200,
    longitude: 77.1500,
    created_at: new Date().toISOString()
  },
  {
    id: 3,
    name: 'Modern School',
    address: 'Barakhamba Road, New Delhi',
    latitude: 28.6139,
    longitude: 77.2090,
    created_at: new Date().toISOString()
  },
  {
    id: 4,
    name: 'St. Columba School',
    address: 'Ashok Place, New Delhi',
    latitude: 28.6304,
    longitude: 77.2177,
    created_at: new Date().toISOString()
  },
  {
    id: 5,
    name: 'The Shri Ram School',
    address: 'Moulsari Avenue, DLF Phase III, Gurgaon',
    latitude: 28.4743,
    longitude: 77.1122,
    created_at: new Date().toISOString()
  }
];

let nextSchoolId = schools.length + 1;


const app = express();

// Enable CORS for all routes
app.use(cors({
  origin: ['http://localhost:5500', 'http://127.0.0.1:5500', 'http://localhost:3000', 'http://127.0.0.1:3000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(bodyParser.json());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Enhanced error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// ✅ Add School API
app.post("/addSchool", (req, res) => {
  try {
    const { name, address, latitude, longitude } = req.body;

    // Enhanced validation
    if (!name || !address || latitude == null || longitude == null) {
      return res.status(400).json({ 
        error: "All fields are required",
        required: ["name", "address", "latitude", "longitude"]
      });
    }
    
    if (typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: "Name must be a non-empty string" });
    }
    
    if (typeof address !== 'string' || address.trim().length === 0) {
      return res.status(400).json({ error: "Address must be a non-empty string" });
    }
    
    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    
    if (isNaN(lat) || isNaN(lon)) {
      return res.status(400).json({ error: "Latitude and Longitude must be valid numbers" });
    }
    
    if (lat < -90 || lat > 90) {
      return res.status(400).json({ error: "Latitude must be between -90 and 90" });
    }
    
    if (lon < -180 || lon > 180) {
      return res.status(400).json({ error: "Longitude must be between -180 and 180" });
    }

    if (useDatabase && db) {
      // Use MySQL database
      const sql = "INSERT INTO schools (name, address, latitude, longitude) VALUES (?, ?, ?, ?)";
      db.query(sql, [name.trim(), address.trim(), lat, lon], (err, result) => {
        if (err) {
          console.error('Database error details:', {
            message: err.message,
            code: err.code,
            errno: err.errno,
            sqlState: err.sqlState,
            sqlMessage: err.sqlMessage
          });
          return res.status(500).json({ 
            error: "Failed to add school to database",
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
          });
        }
        res.status(201).json({ 
          message: "School added successfully", 
          schoolId: result.insertId,
          school: {
            id: result.insertId,
            name: name.trim(),
            address: address.trim(),
            latitude: lat,
            longitude: lon
          }
        });
      });
    } else {
      // Use in-memory storage
      const newSchool = {
        id: nextSchoolId++,
        name: name.trim(),
        address: address.trim(),
        latitude: lat,
        longitude: lon,
        created_at: new Date().toISOString()
      };

      schools.push(newSchool);

      res.status(201).json({ 
        message: "School added successfully", 
        schoolId: newSchool.id,
        school: {
          id: newSchool.id,
          name: newSchool.name,
          address: newSchool.address,
          latitude: newSchool.latitude,
          longitude: newSchool.longitude
        }
      });
    }
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ✅ List Schools API (sorted by proximity)
app.get("/listSchools", (req, res) => {
  try {
    const { latitude, longitude } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ 
        error: "Latitude and Longitude are required as query parameters",
        example: "/listSchools?latitude=28.6139&longitude=77.2090"
      });
    }

    const userLat = parseFloat(latitude);
    const userLon = parseFloat(longitude);

    if (isNaN(userLat) || isNaN(userLon)) {
      return res.status(400).json({ error: "Latitude and Longitude must be valid numbers" });
    }

    if (userLat < -90 || userLat > 90) {
      return res.status(400).json({ error: "Latitude must be between -90 and 90" });
    }
    
    if (userLon < -180 || userLon > 180) {
      return res.status(400).json({ error: "Longitude must be between -180 and 180" });
    }

    // Calculate distance using Haversine formula
    const haversine = (lat1, lon1, lat2, lon2) => {
      const toRad = x => (x * Math.PI) / 180;
      const R = 6371; // Earth radius in km
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
      return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
    };

    if (useDatabase && db) {
      // Use MySQL database
      const sql = "SELECT * FROM schools";
      db.query(sql, (err, results) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: "Failed to fetch schools from database" });
        }

        // Attach distance to each school
        const schoolsWithDistance = results.map(school => ({
          ...school,
          distance: parseFloat(haversine(userLat, userLon, school.latitude, school.longitude).toFixed(2))
        }));

        // Sort by distance (closest first)
        schoolsWithDistance.sort((a, b) => a.distance - b.distance);

        res.json({
          userLocation: {
            latitude: userLat,
            longitude: userLon
          },
          totalSchools: schoolsWithDistance.length,
          schools: schoolsWithDistance
        });
      });
    } else {
      // Use in-memory storage
      const schoolsWithDistance = schools.map(school => ({
        ...school,
        distance: parseFloat(haversine(userLat, userLon, school.latitude, school.longitude).toFixed(2))
      }));

      // Sort by distance (closest first)
      schoolsWithDistance.sort((a, b) => a.distance - b.distance);

      res.json({
        userLocation: {
          latitude: userLat,
          longitude: userLon
        },
        totalSchools: schoolsWithDistance.length,
        schools: schoolsWithDistance
      });
    }
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// API endpoint to get Google Maps API key
app.get("/api/config", (req, res) => {
  res.json({
    googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || ""
  });
});

// Serve the main HTML file for the root route
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API health check
app.get("/api/health", (req, res) => {
  res.json({ message: "✅ School Management API is running", status: "healthy" });
});
  

// Start server
const PORT = process.env.PORT || 10000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
