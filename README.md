# School Management API

A Node.js REST API for managing school data with proximity-based sorting functionality.

## Features

- **Add School API**: Add new schools with validation
- **List Schools API**: Retrieve schools sorted by proximity to user location
- **Distance Calculation**: Uses Haversine formula for accurate geographical distance
- **Input Validation**: Comprehensive validation for all inputs
- **Error Handling**: Robust error handling with detailed messages
- **Environment Configuration**: Secure configuration using environment variables

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Environment**: dotenv for configuration
- **Distance Calculation**: Haversine formula

## Prerequisites

- Node.js (v14 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd School
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   - Copy `.env.example` to `.env` (if exists) or create `.env` file
   - Update the database credentials in `.env`:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=schoolDB
   DB_PORT=3306
   PORT=3000
   NODE_ENV=development
   ```

4. **Set up MySQL database**
   ```bash
   # Login to MySQL
   mysql -u root -p
   
   # Run the initialization script
   source database/init.sql
   ```

5. **Start the server**
   ```bash
   npm start
   ```

The server will start on `http://localhost:3000`

## API Endpoints

### 1. Add School
- **Endpoint**: `POST /addSchool`
- **Description**: Add a new school to the database
- **Request Body**:
  ```json
  {
    "name": "School Name",
    "address": "School Address",
    "latitude": 28.6139,
    "longitude": 77.2090
  }
  ```
- **Response**:
  ```json
  {
    "message": "School added successfully",
    "schoolId": 1,
    "school": {
      "id": 1,
      "name": "School Name",
      "address": "School Address",
      "latitude": 28.6139,
      "longitude": 77.2090
    }
  }
  ```

### 2. List Schools by Proximity
- **Endpoint**: `GET /listSchools`
- **Description**: Get all schools sorted by distance from user location
- **Query Parameters**:
  - `latitude` (required): User's latitude
  - `longitude` (required): User's longitude
- **Example**: `/listSchools?latitude=28.6139&longitude=77.2090`
- **Response**:
  ```json
  {
    "userLocation": {
      "latitude": 28.6139,
      "longitude": 77.2090
    },
    "totalSchools": 5,
    "schools": [
      {
        "id": 1,
        "name": "School Name",
        "address": "School Address",
        "latitude": 28.6139,
        "longitude": 77.2090,
        "distance": 0.5
      }
    ]
  }
  ```

### 3. Health Check
- **Endpoint**: `GET /`
- **Description**: Check if the API is running
- **Response**: `✅ School Management API is running`

## Validation Rules

### Add School API
- **name**: Required, non-empty string
- **address**: Required, non-empty string
- **latitude**: Required, number between -90 and 90
- **longitude**: Required, number between -180 and 180

### List Schools API
- **latitude**: Required, number between -90 and 90
- **longitude**: Required, number between -180 and 180

## Database Schema

```sql
CREATE TABLE schools (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(500) NOT NULL,
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

## Testing

### Using Postman
1. Import the Postman collection from `postman/School_Management_API.postman_collection.json`
2. Set the `baseUrl` variable to `http://localhost:3000`
3. Run the requests to test the APIs

### Manual Testing

**Add School:**
```bash
curl -X POST http://localhost:3000/addSchool \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test School",
    "address": "Test Address",
    "latitude": 28.6139,
    "longitude": 77.2090
  }'
```

**List Schools:**
```bash
curl "http://localhost:3000/listSchools?latitude=28.6139&longitude=77.2090"
```

## Error Handling

The API returns appropriate HTTP status codes:
- `200`: Success
- `201`: Created (for add school)
- `400`: Bad Request (validation errors)
- `500`: Internal Server Error

Error responses include detailed messages:
```json
{
  "error": "Latitude must be between -90 and 90"
}
```

## Distance Calculation

The API uses the Haversine formula to calculate the great-circle distance between two points on Earth:

```javascript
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
```

## Deployment

### Local Development
```bash
npm start
```

### Production Deployment
1. Set `NODE_ENV=production` in your environment
2. Use a process manager like PM2:
   ```bash
   npm install -g pm2
   pm2 start server.js --name "school-api"
   ```

### Hosting Options
- **Heroku**: Add `Procfile` with `web: node server.js`
- **AWS EC2**: Deploy with PM2 and nginx reverse proxy
- **DigitalOcean**: Use App Platform or Droplet
- **Railway**: Connect GitHub repository for auto-deployment

## Security Considerations

- Database credentials are stored in environment variables
- Input validation prevents SQL injection
- Error messages don't expose sensitive information
- CORS can be added for browser-based clients

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.
