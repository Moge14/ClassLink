# 🎓 ClassLink — School Hub

A better Teams. A cleaner, faster school file-sharing and communication platform hosted entirely on GitHub Pages.

---

## 🚀 How to Deploy on GitHub Pages

1. **Create a new GitHub repository** (e.g. `classlink`)
2. **Upload all files** — keep the folder structure exactly as-is:
   ```
   index.html
   css/
     style.css
   js/
     data.js
     app.js
   ```
3. Go to your repo → **Settings → Pages**
4. Under "Branch", select `main` and folder `/ (root)`
5. Click **Save** — your site will be live at `https://yourusername.github.io/classlink`

---

## 👤 Demo Accounts

| Username | Password | Role |
|----------|----------|------|
| teacher | teacher123 | Teacher |
| student1 | pass123 | Student |
| student2 | pass123 | Student |
| student3 | pass123 | Student |

**Teacher access code** (for registering new teacher accounts): `TEACHER2024`

---

## ✨ Features

### For Everyone
- **Dashboard** — Activity feed, upcoming assignments at a glance
- **Forums** — Class discussion boards with posts & threaded replies
- **Messages** — Direct messages with file attachments
- **Files** — Upload & download shared class files (docx, pptx, pdf, images, etc.)
- **Assignments** — View deadlines, submit work with files & notes
- **Members** — See everyone in the class, message them directly

### For Teachers
- Create and manage forums
- Post assignments with due dates and point values
- View all student submissions with attached files
- Delete files and assignments

### For Students
- Post in forums and reply to discussions
- Upload files to the class file library
- Submit assignments with notes and file attachments
- Message teachers and classmates directly

---

## 💾 Data Storage

All data is saved in **browser localStorage** — this means:
- Accounts, chats, files, and posts all persist between sessions
- Data is stored **per browser/device** (not shared across different computers)
- To share data across devices, you would need a backend like Firebase

For a school where everyone uses the same shared computer or network, this works perfectly. For wider multi-device access, consider adding Firebase Firestore (free tier available).

---

## 📁 File Sharing Limits

- Files in the **Files section**: up to 10MB each
- Files in **chat messages**: up to 5MB each
- Files are stored as base64 in localStorage — browser storage is typically 5–10MB total, so avoid uploading very large files

---

## 🎨 Customisation

- Change the school name: search `ClassLink` in `index.html` and `css/style.css`
- Change the teacher access code: find `TEACHER2024` in `js/app.js`
- Change colours: edit the CSS variables at the top of `css/style.css`
