# Mahadev Transport — Digital Loyalty & Booking Management System

A full-stack web application with separate **Customer** and **Admin** portals for managing transport bookings, unique customer QR codes, digital 10-stamp loyalty cards, and ₹500 reward redemptions.

## Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS, React Router, Lucide Icons, `html5-qrcode`
- **Backend**: ASP.NET Core Web API (.NET 10), Entity Framework Core, ASP.NET Core Identity, QRCoder
- **Database**: Microsoft SQL Server (local dev configured for `.\SQLEXPRESS`)

## Project Structure
```text
├── backend/
│   ├── MahadevTransport.API/      # ASP.NET Core Web API, EF Core Models, Migrations, Services, Controllers
│   ├── MahadevTransport.Tests/    # xUnit integration tests via WebApplicationFactory
│   └── MahadevTransport.slnx
└── frontend/                      # React + Tailwind CSS (Customer & Admin Portals)
```

## Key Features
- **Customer Portal**: Registration (`MT1001+`), login, permanent unique QR code (`/c/{token}`), **Book Transport** request form, **My Bookings** status tracking with admin remarks, **My Stamp Card** (`0/10` to `10/10` + ₹500 reward popup), and Profile.
- **Admin Portal**: Separate `/admin/login`, Dashboard metrics & audit trail, Customer management & QR scanner lookup, **Booking Management** (Approve, Reject, In Progress, Completed, and **Verify & Award Stamp**), Loyalty Stamp corrections, ₹500 Reward redemption (starts next 10-stamp cycle), and admin-assisted password resets.

## Local Setup

### 1. Backend (`http://localhost:5170`)
```powershell
cd backend/MahadevTransport.API
dotnet ef database update
dotnet run --launch-profile http
```

### 2. Frontend (`http://localhost:5173`)
```powershell
cd frontend
npm install
npm run dev
```

### 3. Tests
```powershell
cd backend
dotnet test
```

> **Note**: Override `ConnectionStrings:DefaultConnection` and `SeedAdmin:Password` in `backend/MahadevTransport.API/appsettings.json` (or via environment variables) before deploying to production.
