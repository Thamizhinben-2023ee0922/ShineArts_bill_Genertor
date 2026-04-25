# 🎨 Shine Arts – Wall Bill Manager

## ▶ Quick Start (Windows)

Open Command Prompt, then run these commands **in order**:

```cmd
cd C:\Users\tamil\OneDrive\work\shine-arts-wall-bill-manager
npm install
node seed.js
node seedWalls.js
node app.js
```

Then open your browser at: **http://localhost:3000**

**Login:** admin@shinearts.com / admin123

---

## Common Errors

**"Cannot find module 'bcryptjs'"**
→ You haven't run `npm install` yet, or ran it in the wrong folder.
→ Make sure your terminal is inside the folder that contains `package.json`, then run `npm install`.

**"npm run seed" not found**
→ Use `node seed.js` directly instead.

---

## Features

### Regular Users
- Add wall records with owner name, address, phone
- Add measurement rows (Width × Height = Sq.Ft)
- Mark rows as LESS (deduction), Steps, or Pillar
- Upload wall photo

### Admin Only
- Edit / delete any wall
- Download full Excel bill report
- Date-range filtered reports
- Change Low Wall & High Wall rates (auto-recalculates all amounts)

## Billing Logic
- Low Wall / Steps / Pillar rows → multiplied by Low Rate (default ₹13/sqft)
- High Wall rows → multiplied by High Rate (default ₹16/sqft)
- LESS rows = negative sqft (subtracted from totals)

## Project Structure
```
├── app.js            ← Express server
├── seed.js           ← Creates admin user + default rates
├── seedWalls.js      ← Loads 15 sample wall records
├── package.json
├── models/
│   ├── Wall.js       ← measurement schema
│   ├── User.js
│   └── Settings.js   ← admin-configurable rates
├── controllers/
├── services/
│   ├── wallService.js   ← billing computation
│   └── excelService.js  ← Excel report generation
├── routes/
├── middleware/
└── public/           ← Frontend (HTML/CSS/JS)
```
