# دليل التشغيل والإعداد — منصة Forgotten Spaces (دمياط الجديدة)

## 1. المتطلبات الأساسية المثبتة على جهازك
- **QGIS Desktop 4.2.3** مع إضافة **QGIS MCP Plugin** مفعلة على المنفذ المحلي `127.0.0.1:9876`.
- **PostgreSQL 17 + PostGIS** (قاعدة البيانات `forgotten_spaces`).
- **Python 3.11 + uv** (البيئة الافتراضية جاهزة في `backend/.venv`).
- **Node.js 24 + npm** (تم تثبيت حزم الواجهة في `frontend/node_modules`).

## 2. ربط قاعدة البيانات (خطوة سريعة)
1. انسخ ملف `backend/.env.example` إلى `backend/.env`.
2. عدّل سطر `DATABASE_URL` وضع كلمة مرور المستخدم `postgres` الخاصة بك مكان `YOUR_PASSWORD`.
3. لتطبيق جداول PostGIS بالكامل على قاعدة البيانات `forgotten_spaces`، شغل الأمر التالي في PowerShell:
```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -p 5432 -U postgres -d forgotten_spaces -f backend\scripts\init_db.sql
```

## 3. تشغيل المنصة (Backend + Frontend)
1. تأكد أن برنامج **QGIS** مفتوح وأن إضافة **QGIS MCP** في وضع **Start Server**.
2. في نافذة PowerShell الأولى، شغل الـ Backend:
```powershell
cd backend
.\.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000
```
3. في نافذة PowerShell ثانية، شغل الـ Frontend:
```powershell
cd frontend
npm run dev
```
4. افتح المتصفح على الرابط: `http://localhost:5173`
5. ادخل على صفحة **QGIS Connection & Status** من القائمة الجانبية وتأكد أن الحالة **Connected** واضغط **Run Forgotten Space Evaluation Model** لتشغيل نموذج التحليل مباشرة داخل QGIS.
