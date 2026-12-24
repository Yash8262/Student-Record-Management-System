# 🎓 Student Record Management System

A complete, beginner-friendly **CRUD web application** to manage student records, built with:

| Layer    | Technology |
|----------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend  | Node.js + Express.js |
| Database | MongoDB + Mongoose |

---

## 📂 Project Structure

```
student-storage-management-system/
├── server.js                  ← Main Express server
├── models/
│   └── Student.js             ← Mongoose schema & model
├── routes/
│   └── studentRoutes.js       ← REST API route handlers
├── public/
│   ├── index.html             ← Single-page frontend
│   ├── style.css              ← Dark-theme responsive styles
│   └── script.js              ← All frontend logic (CRUD, search, etc.)
├── .env                       ← Your local config (never commit!)
├── .env.example               ← Template for .env
├── .gitignore
├── package.json
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) v16 or higher
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) **or** a [MongoDB Atlas](https://www.mongodb.com/atlas) account

### 1 – Install dependencies
```bash
npm install
```

### 2 – Configure your database

**Option A – Local MongoDB (recommended for beginners)**

Make sure MongoDB is running locally. The default `.env` is already configured:
```
MONGODB_URI=mongodb://localhost:27017/studentDB
PORT=3000
```

To start MongoDB on Windows, open a new terminal and run:
```
mongod
```
> If `mongod` is not recognised, add MongoDB's `bin` folder to your system PATH.

**Option B – MongoDB Atlas (cloud, no local installation needed)**

1. Create a free cluster at https://www.mongodb.com/atlas
2. Click **Connect → Drivers** and copy the connection string.
3. Open `.env` and replace the `MONGODB_URI` value:
```
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/studentDB?retryWrites=true&w=majority
```

### 3 – Start the server
```bash
node server.js
```

Or, for auto-restart on file changes (development):
```bash
npm run dev
```

### 4 – Open the app
Navigate to **http://localhost:3000** in your browser.

---

## ✨ Features

| Feature | Details |
|---------|---------|
| **Add Student** | Form with full validation (Student ID, Name, Email, Phone, Department, Year, Marks) |
| **View Students** | Responsive table with marks bar, grade badge (O/A/B/C/D/F), and serial number |
| **Search** | Real-time search (debounced) by Student ID or Full Name |
| **Edit Student** | Pre-filled edit form; saves changes via PUT API |
| **Delete Student** | Confirmation modal before deletion |
| **Dashboard Cards** | Total Students, Departments count, Average Marks, Top Scorer |
| **Sample Data** | Load 8 sample records with one click |
| **DB Status Indicator** | Live indicator in the header showing MongoDB connection state |
| **Toast Notifications** | Success/Error/Info messages for all actions |

---

## 🌐 REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/students` | Create a new student |
| `GET` | `/api/students` | Get all students (supports `?search=`) |
| `GET` | `/api/students/:id` | Get a single student by MongoDB ID |
| `PUT` | `/api/students/:id` | Update a student |
| `DELETE` | `/api/students/:id` | Delete a student |
| `GET` | `/api/health` | Server and DB health check |

### Example – Create a student
```bash
curl -X POST http://localhost:3000/api/students \
  -H "Content-Type: application/json" \
  -d '{
    "studentId": "STU001",
    "fullName": "Aarav Sharma",
    "email": "aarav@college.edu",
    "phone": "9876543210",
    "department": "Computer Science",
    "year": 3,
    "marks": 88
  }'
```

### Example – Search students
```bash
curl "http://localhost:3000/api/students?search=Aarav"
```

---

## 📋 Student Schema

| Field | Type | Validation |
|-------|------|-----------|
| `studentId` | String | Required, Unique, Uppercase |
| `fullName` | String | Required, 2–100 chars |
| `email` | String | Required, Unique, Valid format |
| `phone` | String | Required, exactly 10 digits |
| `department` | String | Required, one of 11 allowed values |
| `year` | Number | Required, 1–4 |
| `marks` | Number | Required, 0–100 |

Allowed departments: `Computer Science`, `Information Technology`, `Electronics`, `Mechanical`, `Civil`, `Electrical`, `Chemical`, `Biotechnology`, `MBA`, `MCA`, `Other`

---

## 🔡 Grade Scale

| Grade | Marks |
|-------|-------|
| O (Outstanding) | 90–100 |
| A | 80–89 |
| B | 70–79 |
| C | 60–69 |
| D | 50–59 |
| F (Fail) | Below 50 |

---

## 🛠️ Troubleshooting

### `mongod` is not recognised
Add MongoDB's bin folder to your Windows PATH:
1. Find your MongoDB install path, e.g. `C:\Program Files\MongoDB\Server\7.0\bin`
2. Open **System Properties → Environment Variables → Path → Edit → New**
3. Paste the path and click OK
4. Restart your terminal

### Port 3000 already in use
Change the port in `.env`:
```
PORT=4000
```

### Atlas connection fails
- Make sure your IP address is whitelisted in **Atlas → Network Access**.
- Verify your username and password in the connection string.
- Wrap the password in URL encoding if it contains special characters.

### `Cannot find module` error
```bash
npm install
```

---

## 🧪 Sample Student Records

Click **📥 Load Sample Data** in the app, or use these records manually:

| Student ID | Name | Department | Year | Marks |
|------------|------|-----------|------|-------|
| STU001 | Aarav Sharma | Computer Science | 3 | 88 |
| STU002 | Priya Patel | Information Technology | 2 | 92 |
| STU003 | Rohan Mehta | Electronics | 4 | 75 |
| STU004 | Sneha Desai | Mechanical | 1 | 64 |
| STU005 | Karan Joshi | Civil | 3 | 55 |
| STU006 | Ananya Reddy | Computer Science | 2 | 95 |
| STU007 | Vikram Singh | Electrical | 4 | 41 |
| STU008 | Pooja Nair | Biotechnology | 1 | 78 |

---

## 📦 Scripts

| Command | Description |
|---------|-------------|
| `node server.js` | Start production server |
| `npm run dev` | Start with nodemon (auto-restart) |
| `npm install` | Install all dependencies |

---

## 📝 Viva Q&A Cheat Sheet

**Q: What is Mongoose?**
A: Mongoose is an Object Data Modelling (ODM) library for MongoDB. It lets us define schemas (data structure and validation rules) for MongoDB documents.

**Q: What is a REST API?**
A: REST (Representational State Transfer) is an architectural style for building web services. We use HTTP methods (GET, POST, PUT, DELETE) to perform CRUD operations.

**Q: What does `dotenv` do?**
A: It loads key-value pairs from a `.env` file into `process.env` so we don't hardcode sensitive values like database URLs.

**Q: Why do we use `async/await`?**
A: Database operations are asynchronous. `async/await` lets us write asynchronous code that looks like synchronous code, making it easier to read and debug.

**Q: What does CORS do?**
A: Cross-Origin Resource Sharing (CORS) middleware allows the server to accept requests from different origins (domains), which is needed when the frontend and backend run separately.

---

*Built as a college mini project — Node.js + Express + MongoDB*
