# Ayutrace – Blockchain-Based Ayurvedic Herb Traceability System

Ayutrace is a **single-page web application (SPA)** that simulates a secure, role-based client portal for tracking Ayurvedic herb supply chains using **blockchain concepts** and **AI (Gemini) assistance**.

This project is made as a **PBL / academic project** at **MIT School of Computing, MIT-ADT University, Pune**.

---

## 🚀 Features

- 🔐 **Secure Login Simulation** (Role-based: Farmer, Processor, Regulator, Transporter)
- 📊 **Operational Dashboard** with:
  - Overview metrics (products, batches, verifications)
  - Quick actions (create batch, scan QR, view reports)
- 🌿 **Farmer / Processor / Regulator Panels**
  - Farmer: harvest data, GPS mapping, batch ID
  - Processor: processing log, quality uploads, packaging
  - Regulator: compliance monitoring, trace audit, alerts
- 🔗 **Supply Chain Visibility**
  - Simulated blockchain transaction history
  - IoT monitoring, route tracking (conceptual)
- ✅ **Consumer Verification**
  - QR-code style verification flow
  - Diagnostics and AI-based herb insights
- 🤖 **Gemini API Demo**
  - AI quality report summarization
  - AI consumer guidance for herbs

---

## 📂 Project Structure

```text
.
├─ index.html        # Main single-page app
├─ css/
│   └─ styles.css    # Custom styling (green / ayurvedic theme)
├─ js/
│   └─ app.js        # All logic: login, dashboards, Firebase, Gemini
├─ .gitignore
└─ README.md
