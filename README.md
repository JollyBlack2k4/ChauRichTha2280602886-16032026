# ChauRichTha Reservation System

A Node.js/Express API for managing reservations, including cart-based and item-based reservation functionalities with transaction support.

## Project Structure

```
.
├── config/
│   └── database.js           # Database connection pool
├── controllers/
│   └── ReservationController.js  # Business logic for reservations
├── models/
│   ├── ReservationModel.js   # Reservation database operations
│   └── ReservationItemModel.js # Reservation items database operations
├── routes/
│   └── reservations.js       # API route definitions
├── database/
│   └── schema.sql           # Database schema and sample data
├── .env                     # Environment variables (configure before running)
├── .env.example            # Example environment variables
├── server.js               # Express server setup
└── package.json            # Project dependencies

```

## Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/JollyBlack2k4/ChauRichTha2280602886-16032026.git
   cd ChauRichTha2280602886-16032026
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure database**
   - Copy `.env.example` to `.env`
   - Update database credentials in `.env`:
     ```
     DB_HOST=localhost
     DB_USER=your_user
     DB_PASSWORD=your_password
     DB_NAME=chaurichtha
     PORT=3000
     ```

4. **Create database tables**
   - Run the SQL schema from `database/schema.sql` in your MySQL client:
   ```bash
   mysql -u root -p chaurichtha < database/schema.sql
   ```

5. **Start the server**
   ```bash
   npm start
   ```
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

## API Endpoints

### 1. Get All Reservations for Current User
**GET** `/api/reservations/`

```bash
curl -X GET http://localhost:3000/api/reservations/ \
  -H "Content-Type: application/json"
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "user_id": 1,
      "total_price": 300.00,
      "status": "pending",
      "created_at": "2024-03-16T10:30:00Z",
      "items": [
        {
          "id": 1,
          "reservation_id": 1,
          "product_id": 1,
          "quantity": 2,
          "price": 100.00
        }
      ]
    }
  ]
}
```

### 2. Get Single Reservation by ID
**GET** `/api/reservations/:id`

**Parameters:**
- `id` (path parameter) - Reservation ID

```bash
curl -X GET http://localhost:3000/api/reservations/1 \
  -H "Content-Type: application/json"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "user_id": 1,
    "total_price": 300.00,
    "status": "pending",
    "items": [...]
  }
}
```

### 3. Reserve a Cart
**POST** `/api/reserveACart/`

Creates a reservation with multiple items. Wrapped in a transaction.

**Request Body:**
```json
{
  "userId": 1,
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 2, "quantity": 1 }
  ]
}
```

```bash
curl -X POST http://localhost:3000/api/reserveACart/ \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "items": [
      { "productId": 1, "quantity": 2 },
      { "productId": 2, "quantity": 1 }
    ]
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Cart reserved successfully",
  "data": {
    "reservationId": 1,
    "totalPrice": 300.00,
    "itemCount": 2
  }
}
```

### 4. Reserve Items
**POST** `/api/reserveItems/`

Reserves specific items with quantities. Wrapped in a transaction. Body format: list of products and quantities.

**Request Body:**
```json
{
  "userId": 1,
  "items": [
    { "productId": 1, "quantity": 3 },
    { "productId": 3, "quantity": 2 }
  ]
}
```

```bash
curl -X POST http://localhost:3000/api/reserveItems/ \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "items": [
      { "productId": 1, "quantity": 3 },
      { "productId": 3, "quantity": 2 }
    ]
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Items reserved successfully",
  "data": {
    "reservationId": 2,
    "totalPrice": 700.00,
    "itemCount": 2,
    "items": [
      {
        "productId": 1,
        "quantity": 3,
        "price": 100.00,
        "subtotal": 300.00
      },
      {
        "productId": 3,
        "quantity": 2,
        "price": 200.00,
        "subtotal": 400.00
      }
    ]
  }
}
```

### 5. Cancel Reservation
**POST** `/api/cancelReserve/:id`

Cancels a reservation and removes all associated items. **Must be in a transaction**.

**Parameters:**
- `id` (path parameter) - Reservation ID to cancel

```bash
curl -X POST http://localhost:3000/api/cancelReserve/1 \
  -H "Content-Type: application/json"
```

**Response:**
```json
{
  "success": true,
  "message": "Reservation cancelled successfully",
  "data": {
    "reservationId": 1,
    "previousStatus": "pending",
    "newStatus": "cancelled"
  }
}
```

## Database Schema

### Reservations Table
- `id` (INT) - Primary key
- `user_id` (INT) - Foreign key to users table
- `total_price` (DECIMAL) - Total price of the reservation
- `status` (ENUM) - 'pending', 'confirmed', 'completed', 'cancelled'
- `created_at` (TIMESTAMP) - Creation timestamp
- `updated_at` (TIMESTAMP) - Last update timestamp

### Reservation Items Table
- `id` (INT) - Primary key
- `reservation_id` (INT) - Foreign key to reservations table
- `product_id` (INT) - Foreign key to products table
- `quantity` (INT) - Quantity of the product
- `price` (DECIMAL) - Price of the product at reservation time
- `created_at` (TIMESTAMP) - Creation timestamp

## Transaction Support

The following operations are executed within transactions:

1. **Reserve a Cart** - All items are added or all are rolled back
2. **Reserve Items** - All items are added or all are rolled back
3. **Cancel Reservation** - Items are deleted and status is updated atomically

This ensures data consistency and prevents partial reservations in case of failure.

## Error Handling

The API returns appropriate HTTP status codes:
- `200` - Success
- `400` - Bad request (missing or invalid parameters)
- `404` - Resource not found
- `500` - Server error

Error responses follow this format:
```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

## Environment Variables

Configure these in `.env`:
- `DB_HOST` - Database host (default: localhost)
- `DB_USER` - Database user (default: root)
- `DB_PASSWORD` - Database password (default: empty)
- `DB_NAME` - Database name (default: chaurichtha)
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development/production)

## Development

For development with hot reload:
```bash
npm run dev
```

## Future Enhancements

- Authentication middleware for user verification
- Input validation middleware
- Authorization checks for user-specific operations
- Rate limiting
- Logging system
- Unit tests
- API documentation with Swagger

## License

ISC

## Author

ChauRichTha Project