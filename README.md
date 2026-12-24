# 🚗 Uber Clone — MERN Stack

A full-stack **Uber Clone** built using the **MERN Stack (MongoDB, Express.js, React.js, Node.js)**.
The application provides a complete ride-booking experience for **Users, Drivers, and Admins**, including real-time tracking, payments, ratings, and ride management.

---

## ✨ Features

### 👤 User

* User registration and login
* JWT authentication
* Google authentication
* Profile management
* Pickup and destination selection
* Fare estimation
* Vehicle selection
* Ride booking
* Real-time driver tracking
* Ride cancellation
* Online/Cash payment
* Ride history
* Ratings and reviews
* Notifications
* Coupons and discounts

### 🚗 Driver

* Driver registration
* Vehicle registration
* Driver verification
* Online/Offline status
* Receive ride requests
* Accept/Reject rides
* Pickup and destination navigation
* Real-time location sharing
* Start/Complete ride
* Ride history
* Earnings dashboard
* Rating management

### 🛡️ Admin

* Admin authentication
* User management
* Driver management
* Driver verification
* Vehicle management
* Ride monitoring
* Payment monitoring
* Complaint management
* Coupon management
* Revenue and ride statistics
* Dashboard with analytics

---

## 🔄 Ride Flow

```text
User
  ↓
Login / Register
  ↓
Select Pickup & Destination
  ↓
Calculate Fare
  ↓
Select Vehicle
  ↓
Request Ride
  ↓
Find Nearby Driver
  ↓
Driver Accepts
  ↓
Driver Arrives
  ↓
Start Ride
  ↓
Live Location Tracking
  ↓
Complete Ride
  ↓
Payment
  ↓
Rating & Review
```

---

## 📡 Real-Time Features

**Socket.IO** is used for real-time communication between users and drivers.

* Ride requests
* Driver acceptance
* Driver location updates
* Driver arrival
* Ride status updates
* Ride cancellation
* Payment notifications

```text
Driver GPS
    ↓
Socket.IO
    ↓
Node.js Server
    ↓
Socket.IO
    ↓
User Map
```

---

## 🛠️ Tech Stack

### Frontend

* React.js
* Vite
* React Router
* Tailwind CSS
* Axios
* Socket.IO Client

### Backend

* Node.js
* Express.js
* MongoDB
* Mongoose
* JWT
* bcrypt
* Socket.IO
* REST APIs

### Third-Party Services

* Google Maps / Mapbox — Maps & location
* Razorpay / Stripe — Payments
* Cloudinary — Image/document storage

### Tools

* Git & GitHub
* Postman
* MongoDB Compass
* Docker
* VS Code

---

## 📁 Project Structure

```text
uber-clone/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── services/
│   │   └── routes/
│   └── package.json
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── socket/
│   ├── utils/
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── admin/
└── README.md
```

---

## 🗄️ Main Database Models

```text
User
Driver
Vehicle
Ride
Payment
Rating
Coupon
Notification
Complaint
```

### Ride

A ride stores information such as:

```text
Rider
Driver
Pickup
Destination
Distance
Duration
Vehicle Type
Estimated Fare
Final Fare
Ride Status
Payment Status
Created At
```

---

## 🔐 Authentication & Security

* JWT-based authentication
* Password hashing with bcrypt
* Role-based authorization
* Protected API routes
* Input validation
* CORS configuration
* Environment variables
* Secure payment verification
* Driver verification

### Roles

```text
USER
DRIVER
ADMIN
```

---

## 🔌 API Modules

```text
/api/auth
/api/users
/api/drivers
/api/rides
/api/payments
/api/ratings
/api/notifications
/api/coupons
/api/admin
```

Example ride APIs:

```text
POST   /api/rides/estimate
POST   /api/rides/request
GET    /api/rides/:id
PUT    /api/rides/:id/accept
PUT    /api/rides/:id/reject
PUT    /api/rides/:id/start
PUT    /api/rides/:id/complete
PUT    /api/rides/:id/cancel
GET    /api/rides/history
```

---



## 🧪 Testing

The project can be tested using:

* Postman — API testing
* Jest — Backend testing
* Supertest — API testing
* React Testing Library — Frontend testing
* MongoDB Compass — Database testing

Important test cases include:

* Authentication
* Ride creation
* Driver matching
* Ride acceptance
* Ride cancellation
* Payment verification
* Role-based authorization

---

## 🐳 Docker

The application can also be containerized using Docker.

```text
Frontend
   ↓
Backend
   ↓
MongoDB
```

Run:

```bash
docker compose up --build
```

---

## ☁️ Deployment

Possible deployment setup:

```text
React Frontend → Vercel
        ↓
Node/Express → Render / AWS
        ↓
MongoDB → MongoDB Atlas
        ↓
Images → Cloudinary
```

---

## 🎯 Project Goals

This project demonstrates practical implementation of:

* Full-stack MERN development
* REST API development
* Authentication & Authorization
* MongoDB database design
* Real-time communication
* Geolocation and maps
* Payment integration
* File uploads
* Role-based systems
* Admin dashboards
* API security
* Docker and deployment

---

## 🔮 Future Enhancements

* Ride scheduling
* Multiple stops
* Ride sharing
* Wallet system
* Referral system
* SOS emergency feature
* Trip sharing
* Driver heat maps
* Surge pricing
* AI-based demand prediction
* Multi-language support

---

## 👨‍💻 Author

**Hardik Sagadhara**

**Kirtan Sojitra**

B.Tech IT | Full Stack Developer

**Technologies:** Java, Spring Boot, React, Node.js, Express, MongoDB, PostgreSQL, Docker, Git & GitHub

---

## 📄 Disclaimer

This is an **educational project inspired by ride-hailing applications** and is not affiliated with or endorsed by Uber Technologies Inc.
