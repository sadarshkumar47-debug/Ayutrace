// Firebase and Gemini front-end logic for Ayutrace SPA

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// ====== FIREBASE CONFIG (REPLACE WITH YOUR REAL CONFIG) ======
const firebaseConfig = {
    apiKey: "YOUR_FIREBASE_API_KEY",
    authDomain: "YOUR_FIREBASE_AUTH_DOMAIN",
    projectId: "YOUR_FIREBASE_PROJECT_ID",
    storageBucket: "YOUR_FIREBASE_STORAGE_BUCKET",
    messagingSenderId: "YOUR_FIREBASE_SENDER_ID",
    appId: "YOUR_FIREBASE_APP_ID"
};

// Optional: if you ever use a custom auth token, set it here:
const initialAuthToken = null;

// ====== GEMINI CONFIG (REPLACE WITH YOUR REAL API KEY) ======
const GEMINI_MODEL = "gemini-2.5-flash-preview-09-2025";
const GEMINI_API_KEY = "YOUR_GEMINI_API_KEY_HERE";
const API_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

let app;
let auth;
let db;
let currentUserId = "anonymous";

const body = document.body;
const loginSection = document.getElementById("login");
const mainNavbar = document.getElementById("mainNavbar");

// Global variable to store the validated role
window.currentRole = null;

// --- MODAL INSTANCES ---
const dashModal = new bootstrap.Modal(document.getElementById("dataSimulationModal"));
const profileModalInstance = new bootstrap.Modal(document.getElementById("profileModal"));
const registerCropModalInstance = new bootstrap.Modal(document.getElementById("registerCropModal"));
const resetModal = new bootstrap.Modal(document.getElementById("forgotPasswordModal"));
const accessModal = new bootstrap.Modal(document.getElementById("requestAccessModal"));

// ====== CORE GEMINI API HANDLER ======
async function callGeminiAPI(systemPrompt, userQuery) {
    const payload = {
        contents: [{ parts: [{ text: userQuery }] }],
        tools: [{ google_search: {} }],
        systemInstruction: { parts: [{ text: systemPrompt }] }
    };

    try {
        const response = await fetch(API_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const result = await response.json();
        const text = result.candidates?.[0]?.content?.parts?.[0]?.text || "Error: Failed to get AI response.";
        return text;
    } catch (error) {
        console.error("Gemini API Call Failed:", error);
        return "Error: Could not connect to the AI service.";
    }
}

// ====== AI FEATURE 1: GENERATE QUALITY SUMMARY ======
window.generateAISummary = async function (event) {
    const button = event.currentTarget;
    const resultBox = document.getElementById("quality-ai-result-box");

    // Simulated report input data
    const mockReportData = `
        Report ID: Q-773-2025-001
        Herb: Ashwagandha Root (Withania somnifera)
        Purity: 99.8%
        Contaminants: None Detected (ND)
        Moisture Content: 4.5% (Pass)
        Key Compound: Withanolides (HPLC): 2.5% (Target: 2.0%)
        Conclusion: Exceeds standard potency requirements.
    `;

    resultBox.style.display = "block";
    resultBox.innerHTML = `
        <div class="loader mx-auto"></div>
        <p class="mt-3 text-muted">Analyzing report data via Gemini...</p>
    `;
    button.disabled = true;

    const systemPrompt =
        "Act as a regulatory compliance specialist. Analyze the provided herb quality report data and summarize the findings into one clear paragraph. State the Herb, the key compound percentage, and the final compliance status (Pass/Fail).";

    const userQuery = "Summarize this report data: " + mockReportData;
    const summary = await callGeminiAPI(systemPrompt, userQuery);

    resultBox.innerHTML = `
        <h5 class="content-subheading" style="color: var(--primary-green);">
            <i class="fas fa-robot me-2"></i>AI Quality Summary:
        </h5>
        <p class="small text-left">${summary}</p>
    `;
    button.disabled = false;
};

// ====== AI FEATURE 2: GENERATE HERB INSIGHTS ======
window.generateHerbInsights = async function (event) {
    const button = event.currentTarget;
    const resultBox = document.getElementById("verify-ai-result-box");

    // For now, we always treat verification as done in simulateScan
    const isVerified = true;
    if (!isVerified) {
        resultBox.innerHTML = `
            <p class="text-danger">
                <i class="fas fa-exclamation-circle me-2"></i>
                Please run product verification first.
            </p>`;
        resultBox.style.display = "block";
        return;
    }

    const mockVerifiedHerb = "Organic Ashwagandha Root, Pune Region";

    resultBox.style.display = "block";
    resultBox.innerHTML = `
        <div class="loader mx-auto"></div>
        <p class="mt-3 text-muted">Generating consumer insights via Gemini...</p>
    `;
    button.disabled = true;

    const systemPrompt = `
        You are an Ayurvedic wellness expert. Based on the herb "${mockVerifiedHerb}", provide three concise bullet points about its traditional uses, modern benefits, or preparation tips. Keep it friendly and informative.
    `;
    const userQuery = `Generate insights for the verified herb: ${mockVerifiedHerb}`;

    const insights = await callGeminiAPI(systemPrompt, userQuery);

    resultBox.innerHTML = `
        <h5 class="content-subheading" style="color: var(--primary-green);">
            <i class="fas fa-star me-2"></i>Consumer Insights for Ashwagandha:
        </h5>
        <p class="small text-left">${insights}</p>
    `;
    button.disabled = false;
};

// ====== AUTH STATE MANAGEMENT ======
function setLoggedInState(isLoggedIn, role = null, userName = "") {
    if (isLoggedIn) {
        window.currentRole = role;
        body.classList.remove("logged-out");
        body.classList.add("logged-in");
        mainNavbar.classList.remove("d-none");

        document.getElementById("dashboard-welcome-message").innerHTML = `Welcome, ${userName} (Overview)`;
        document.getElementById("product-dash-welcome").innerHTML = `Welcome, ${userName} (Product Management)`;
        document.getElementById("supply-chain-dash-welcome").innerHTML = `Welcome, ${userName} (Visibility Control)`;
        document.getElementById("quality-dash-welcome").innerHTML = `Welcome, ${userName} (QA & Compliance)`;

        showSection("home");
        document.getElementById("dashboard").style.display = "none";
        document.getElementById("product-dash-section").style.display = "none";
        document.getElementById("supply-chain-dash-section").style.display = "none";
        document.getElementById("quality-dash-section").style.display = "none";
        document.getElementById("verify").style.display = "none";
        document.getElementById("about").style.display = "none";
    } else {
        window.currentRole = null;
        body.classList.remove("logged-in");
        body.classList.add("logged-out");
        mainNavbar.classList.add("d-none");
        showSection("login");
    }
}

// Show only one main section at a time
function showSection(targetId) {
    const sections = [
        "home",
        "dashboard",
        "product-dash-section",
        "supply-chain-dash-section",
        "quality-dash-section",
        "verify",
        "solutions-legacy",
        "about",
        "login"
    ];

    sections.forEach((id) => {
        const section = document.getElementById(id);
        if (section) {
            section.style.display = id === targetId ? "block" : "none";
        }
    });

    window.location.hash = "#" + targetId;
}

window.showSection = showSection;

// ====== ROLE-SPECIFIC DASHBOARD RENDERING ======
function renderDashboard(role, userName) {
    document.getElementById("farmer-dash").style.display = "none";
    document.getElementById("processor-dash").style.display = "none";
    document.getElementById("regulator-dash").style.display = "none";

    if (role === "farmer") {
        document.getElementById("farmer-dash").style.display = "flex";
    } else if (role === "processor") {
        document.getElementById("processor-dash").style.display = "flex";
    } else if (role === "regulator") {
        document.getElementById("regulator-dash").style.display = "flex";
    }

    showSection("dashboard");
}

window.renderDashboard = renderDashboard;

// ====== NAVIGATION HANDLER ======
window.handleNavigation = function (target) {
    if (!window.currentRole) {
        alert("Please log in to access this feature.");
        return;
    }

    const sectionMap = {
        dashboard: "dashboard",
        product: "product-dash-section",
        "supply-chain": "supply-chain-dash-section",
        quality: "quality-dash-section",
        verify: "verify"
    };

    const targetId = sectionMap[target] || "home";

    if (targetId === "dashboard") {
        const userEntry = Object.values(USERS).find((u) => u.role === window.currentRole);
        const name = userEntry?.name || "User";
        renderDashboard(window.currentRole, name);
    } else {
        showSection(targetId);
    }
};

// ====== FIREBASE INITIALIZATION ======
if (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId) {
    try {
        app = initializeApp(firebaseConfig);
        auth = getAuth(app);
        db = getFirestore(app);

        (async () => {
            try {
                if (initialAuthToken) {
                    const userCredential = await signInWithCustomToken(auth, initialAuthToken);
                    currentUserId = userCredential.user.uid;
                    console.log("Signed in with custom token. UID:", currentUserId);
                } else {
                    const userCredential = await signInAnonymously(auth);
                    currentUserId = userCredential.user.uid;
                    console.log("Signed in anonymously. UID:", currentUserId);
                }
            } catch (error) {
                console.error("Firebase Auth Error:", error);
            }
        })();
    } catch (e) {
        console.error("Firebase initialization error:", e);
    }
} else {
    console.warn("Firebase configuration is placeholder. Login is simulated only.");
}

// ====== SIMULATED USER DATA ======
const USERS = {
    adarsh: {
        password: "pbl",
        role: "farmer",
        name: "Adarsh Kumar Singh",
        extra: {
            id: "FRM-001",
            experience: "8 Years",
            farm: "5 acres",
            sales: "₹45,000 / month",
            contact: "+91 9876543210"
        }
    },
    audit: {
        password: "pbl",
        role: "regulator",
        name: "Dr. Jayshree Prasad",
        extra: {
            id: "REG-012",
            dept: "AYUSH Compliance Division",
            jurisdiction: "Pune Region",
            contact: "regulator@ayush.gov.in"
        }
    },
    prapti: {
        password: "pbl",
        role: "processor",
        name: "Prapti Sharma",
        extra: {
            id: "PRC-105",
            facility: "Unit 3, Loni Processing",
            capacity: "10 Tons/Week",
            contact: "+91 9988776655"
        }
    }
};

// ====== CORE LOGIN HANDLER ======
function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById("username").value.toLowerCase();
    const password = document.getElementById("password").value;
    const role = document.getElementById("role").value;

    const user = USERS[username];

    if (user && user.password === password && user.role === role) {
        console.log(`User ${username} validated as ${role}. Firebase UID: ${currentUserId}`);
        alert(`Login successful! Welcome, ${user.name} (${user.role}). Proceeding to dashboard...`);

        setLoggedInState(true, user.role, user.name);
        document.getElementById("loginForm").reset();
    } else {
        alert("Login failed. Check credentials and ensure the correct Designated Role is selected.");
    }
}

window.handleLogin = handleLogin;

// ====== LOGOUT HANDLER ======
function handleLogout() {
    setLoggedInState(false);
    alert("Logged out successfully.");
}

window.handleLogout = handleLogout;

// ====== MODAL HANDLERS ======
window.openForgotPasswordModal = function () {
    resetModal.show();
};

window.openRequestAccessModal = function () {
    accessModal.show();
};

window.handlePasswordReset = function (event) {
    event.preventDefault();
    const email = document.getElementById("resetEmail").value;
    console.log(`Password reset requested for email: ${email}`);
    alert(`A reset link has been sent to ${email}. (Simulation)`);
    resetModal.hide();
    event.target.reset();
};

window.handleAccessRequest = function (event) {
    event.preventDefault();
    const name = document.getElementById("requestName").value;
    const email = document.getElementById("requestEmail").value;
    const role = document.getElementById("requestRole").value;

    console.log(`New Access Request: Name: ${name}, Email: ${email}, Role: ${role}`);
    alert(`Thank you, ${name}. Your request for ${role} access has been submitted. (Simulation)`);

    accessModal.hide();
    event.target.reset();
};

// ====== PROFILE MODAL HANDLER ======
window.openProfileModal = function () {
    const userEntry = Object.values(USERS).find((u) => u.role === window.currentRole);

    const userName = userEntry?.name || "Guest User";
    const userRole = window.currentRole || "N/A";
    const userData = userEntry?.extra;

    document.getElementById("profile-user-name").textContent = userName;
    document.getElementById("profile-user-role").textContent = userRole.toUpperCase() + " Profile";

    let detailsHtml = '<ul class="list-group list-group-flush">';

    if (userRole === "farmer" && userData) {
        detailsHtml += `<li class="list-group-item"><i class="fas fa-id-badge me-2"></i><strong>ID:</strong> ${userData.id}</li>`;
        detailsHtml += `<li class="list-group-item"><i class="fas fa-seedling me-2"></i><strong>Experience:</strong> ${userData.experience}</li>`;
        detailsHtml += `<li class="list-group-item"><i class="fas fa-map-marked-alt me-2"></i><strong>Farm Size:</strong> ${userData.farm}</li>`;
        detailsHtml += `<li class="list-group-item"><i class="fas fa-rupee-sign me-2"></i><strong>Avg. Sales:</strong> ${userData.sales}</li>`;
        detailsHtml += `<li class="list-group-item"><i class="fas fa-phone me-2"></i><strong>Contact:</strong> ${userData.contact}</li>`;
    } else if (userRole === "processor" && userData) {
        detailsHtml += `<li class="list-group-item"><i class="fas fa-id-badge me-2"></i><strong>ID:</strong> ${userData.id}</li>`;
        detailsHtml += `<li class="list-group-item"><i class="fas fa-industry me-2"></i><strong>Facility:</strong> ${userData.facility}</li>`;
        detailsHtml += `<li class="list-group-item"><i class="fas fa-box-open me-2"></i><strong>Capacity:</strong> ${userData.capacity}</li>`;
        detailsHtml += `<li class="list-group-item"><i class="fas fa-phone me-2"></i><strong>Contact:</strong> ${userData.contact}</li>`;
    } else if (userRole === "regulator" && userData) {
        detailsHtml += `<li class="list-group-item"><i class="fas fa-id-badge me-2"></i><strong>ID:</strong> ${userData.id}</li>`;
        detailsHtml += `<li class="list-group-item"><i class="fas fa-university me-2"></i><strong>Division:</strong> ${userData.dept}</li>`;
        detailsHtml += `<li class="list-group-item"><i class="fas fa-globe-asia me-2"></i><strong>Jurisdiction:</strong> ${userData.jurisdiction}</li>`;
        detailsHtml += `<li class="list-group-item"><i class="fas fa-envelope me-2"></i><strong>Contact:</strong> ${userData.contact}</li>`;
    } else {
        detailsHtml += `<li class="list-group-item text-danger">Log in as Farmer, Processor, or Regulator to view professional data.</li>`;
    }

    detailsHtml += "</ul>";
    document.getElementById("profile-details-content").innerHTML = detailsHtml;

    profileModalInstance.show();
};

// ====== CROP REGISTRATION SUBMISSION ======
window.handleCropRegistration = function (event) {
    event.preventDefault();
    const form = event.target;

    const scientificName = form.scientificName.value;
    const quantity = form.quantity.value;
    const price = form.price.value;
    const harvestDate = form.harvestDate.value;
    const cultivationMethod = form.cultivationMethod.value;
    const qualityGrade = form.qualityGrade.value;
    const uses = form.medicinalUses.value;

    console.log("Crop Registration Data:", {
        scientificName,
        quantity,
        price,
        harvestDate,
        cultivationMethod,
        qualityGrade,
        uses
    });

    alert(`Registration Complete! Herb: ${scientificName} (${quantity} kg). Data submitted to the ledger (simulation).`);

    registerCropModalInstance.hide();
    form.reset();
};

window.openRegisterCropModal = function () {
    registerCropModalInstance.show();
};

// ====== DASHBOARD SIMULATION MODAL HANDLER ======
window.openDashModal = function (title, type) {
    const modalTitle = document.getElementById("dataSimulationModalLabel");
    const statusMessage = document.getElementById("simulation-status-message");
    const detailContent = document.getElementById("simulation-detail-content");

    modalTitle.textContent = title;
    statusMessage.className = "fw-bold text-center";

    let message = "";
    let details = "";

    switch (type) {
        /* Farmer / Processor */
        case "farmer-harvest":
            message = "Harvest Data Form Loaded.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Opening secure data entry form.</p>
                <p>Input fields for Batch ID, Quantity, and Geolocation are ready for submission to the blockchain ledger.</p>`;
            break;
        case "farmer-gps":
            message = "GPS Check Initialized.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Verifying current collection zone compliance.</p>
                <p>Geolocation: 18.411, 74.159 (Loni). Status: Validated by Smart Contract.</p>`;
            break;
        case "farmer-batch":
            message = "Batch ID Generation Initiated.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Generating new Blockchain Batch ID: BATCH-009D. Ready to associate with harvest logs.</p>`;
            break;
        case "processor-log":
            message = "Processing Log Interface Ready.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Logged step 'Drying Complete' for Batch #773. Smart Contract validation: PASS.</p>`;
            break;
        case "processor-upload":
            message = "Report Upload Form Loaded.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Ready to receive PDF/Image files for lab results. Hash is calculated for immutability.</p>`;
            break;
        case "processor-finalize":
            message = "Batch Finalization Started.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Generating Final QR Code Hash (QR-687X). Logs sent to consumer verification endpoint.</p>`;
            break;

        /* Product Management */
        case "product-view":
            message = "Inventory Report Generated.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Displaying real-time stock levels.</p>
                <ul>
                    <li>Total SKUs: 15 active</li>
                    <li>Ashwagandha (P-001): 8,500 units</li>
                    <li>Turmeric Blend (P-002): 4,100 units</li>
                    <li><strong>Note:</strong> Inventory data is updated every 5 minutes.</li>
                </ul>`;
            break;
        case "product-batch":
            message = "Batch Management Console Active.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Console opened for managing transfers and recalls.</p>
                <p>Showing 2 active transfer requests and 0 recalls.</p>`;
            break;
        case "product-sku":
            message = "Label Generation Portal Active.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Generating 10,000 unique serialization codes (SKU) linked to Batch #889C.</p>`;
            break;

        /* Supply Chain */
        case "chain-log":
            message = "Blockchain Query Successful.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Retrieving historical ledger data...</p>
                <ul>
                    <li>Latest Block: #54321</li>
                    <li>Nodes Queried: 7/7</li>
                    <li>Data Status: Immutable</li>
                </ul>`;
            break;
        case "chain-iot":
            message = "Live Data Stream Initiated.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Connecting to active IoT sensor network...</p>
                <ul>
                    <li>Active Sensors: 12</li>
                    <li>Last Temp Reading: 22.1°C</li>
                    <li>Threshold Alert: None</li>
                </ul>`;
            break;
        case "chain-logistics":
            message = "Logistics System Engaged.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Querying ERP and GPS tracking systems...</p>
                <ul>
                    <li>Shipment ID: SHIP-009A</li>
                    <li>Current Status: In Transit, near Pune</li>
                    <li>ETA: 4 hours</li>
                </ul>`;
            break;

        /* Quality / Regulator */
        case "regulator-compliance":
        case "quality-check":
            message = "Compliance Check Initiated.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Running compliance algorithms on Batch #773.</p>
                <p>Status: Passed AYUSH/WHO-GMP checks (Green Light).</p>`;
            break;
        case "regulator-audit":
            message = "Trace Audit Portal Activated.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Ready to trace any Batch ID.</p>
                <p>System verifies all processing and quality steps instantly.</p>`;
            break;
        case "regulator-alerts":
            message = "Alert System Status.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Showing real-time alerts.</p>
                <p>Current Status: No Critical Alerts. Last Minor Alert: Shipment 009A temperature spike (Resolved).</p>`;
            break;
        case "quality-upload":
            message = "Report Upload Interface Ready.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Opening secure interface for uploading Lab Analysis PDF/Image. Document hash will be recorded on the ledger.</p>`;
            break;

        /* Dashboard metrics */
        case "compliance-licenses":
            message = "Product Licenses Status.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Checked 24 product licenses.</p>
                <ul>
                    <li>Valid: 24</li>
                    <li>Expiring within 90 days: 1 (Ashwagandha Tabs)</li>
                    <li>Status: Green</li>
                </ul>`;
            break;
        case "compliance-certs":
            message = "Quality Certificate Audit.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Verified 156 active batch quality certificates.</p>
                <ul>
                    <li>Validated: 154</li>
                    <li>Pending Final Review: 2</li>
                    <li>Status: Yellow</li>
                </ul>`;
            break;
        case "compliance-gmp":
            message = "GMP Certification Status.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Checking facility certification.</p>
                <ul>
                    <li>Certificate ID: GMP-IND-1456</li>
                    <li>Expiry: 2026-05-20</li>
                    <li>Status: Active</li>
                </ul>`;
            break;
        case "compliance-renewal":
            message = "Critical Renewal Alert!";
            statusMessage.classList.add("text-danger");
            details = `
                <p><strong>Action:</strong> The AYUSH Sourcing Permit (ID: AS-2025) is due for renewal in 30 days.</p>`;
            break;
        case "compliance-viewall":
            message = "Full Compliance History Loaded.";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Action:</strong> Accessing immutable audit trail of all compliance filings and validation reports.</p>`;
            break;

        case "dashboard-total-products":
            message = "Product List Overview (24 Products).";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Metric Detail:</strong> Total number of distinct final products registered.</p>
                <ul>
                    <li>P-001: Ashwagandha Tabs (8,500 units in stock)</li>
                    <li>P-002: Turmeric Blend (4,100 units in stock)</li>
                    <li>P-003: Triphala Powder (6,200 units in stock)</li>
                    <li>... and 21 others.</li>
                </ul>`;
            break;
        case "dashboard-active-batches":
            message = "Active Batches in Production (156 Batches).";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Metric Detail:</strong> Batches currently moving through processing or transportation.</p>
                <ul>
                    <li>Batch #BT-2025-101: Drying Stage</li>
                    <li>Batch #BT-2025-156: Packaging Stage</li>
                    <li>Batch #BT-2025-099: Awaiting Lab Test</li>
                </ul>`;
            break;
        case "dashboard-verified-products":
            message = "Verified Product List (22 Products).";
            statusMessage.classList.add("text-success");
            details = `
                <p><strong>Metric Detail:</strong> Products with fully completed, compliant traceability logs.</p>
                <ul>
                    <li>Ashwagandha Tabs (Batch #098) - Compliant</li>
                    <li>Turmeric Blend (Batch #097) - Compliant</li>
                    <li>...</li>
                </ul>`;
            break;
        case "dashboard-pending-verifications":
            message = "Pending Batches Requiring Review (2 Batches).";
            statusMessage.classList.add("text-danger");
            details = `
                <p><strong>Metric Detail:</strong> Batches stuck due to missing data or anomalies.</p>
                <ul>
                    <li>Batch #BT-2025-101: Geolocation mismatch.</li>
                    <li>Batch #BT-2025-160: Missing Lab Report upload.</li>
                </ul>`;
            break;

        default:
            message = `Simulated action successful for: ${title}`;
            statusMessage.classList.add("text-success");
            details = `
                <p>This action simulates a key operation within the Ayutrace system. Data is validated by Smart Contracts (simulation).</p>`;
    }

    statusMessage.textContent = message;
    detailContent.innerHTML = details;
    dashModal.show();
};

// ====== CONSUMER VERIFICATION SIMULATION ======
window.simulateScan = function () {
    const herbData = {
        batchID: "BCB-AYU-0773-2025",
        origin: "Village Loni, Pune, India (Farmer: Adarsh K. S.)",
        authenticity: "VERIFIED",
        scanTime: new Date().toLocaleTimeString(),
        response: "1.9 seconds"
    };

    const modalTitle = document.getElementById("dataSimulationModalLabel");
    const statusMessage = document.getElementById("simulation-status-message");
    const detailContent = document.getElementById("simulation-detail-content");

    modalTitle.textContent = "Product Verification";
    statusMessage.className = "fw-bold text-center text-info";
    statusMessage.innerHTML = `<i class="fas fa-qrcode me-2"></i> Initiating Blockchain Query...`;

    detailContent.innerHTML = `
        <div id="scanner-visual">
            <div id="scan-line"></div>
            <div class="scan-content">Scanning QR Code Hash...</div>
        </div>
        <p class="text-center small mt-3">Connecting to Pune Node (Response Time: ~2s)</p>
    `;
    dashModal.show();

    setTimeout(() => {
        const verificationStatus = "COMPLIANT & AUTHENTIC";

        statusMessage.className = "fw-bold text-center text-success";
        statusMessage.innerHTML = `<i class="fas fa-check-circle me-2"></i> ${verificationStatus}`;

        detailContent.innerHTML = `
            <p class="mb-1 fw-bold">Verification Successful!</p>
            <ul class="list-group list-group-flush small">
                <li class="list-group-item"><strong>Batch ID:</strong> ${herbData.batchID}</li>
                <li class="list-group-item"><strong>Origin:</strong> ${herbData.origin}</li>
                <li class="list-group-item"><strong>Trace Log:</strong> 4 immutable transactions recorded.</li>
                <li class="list-group-item"><strong>Status:</strong> Verified against Smart Contract (simulation).</li>
            </ul>
            <p class="mt-2 text-muted small">Tap 'Run Diagnostics' for deep compliance audit.</p>
        `;

        document.getElementById("btn-generate-insights").disabled = false;
    }, 2000);
};

// ====== FULL DIAGNOSTICS HANDLER ======
window.runFullDiagnostics = function () {
    const modalTitle = document.getElementById("dataSimulationModalLabel");
    const statusMessage = document.getElementById("simulation-status-message");
    const detailContent = document.getElementById("simulation-detail-content");

    modalTitle.textContent = "Full Product Diagnostics";
    statusMessage.className = "fw-bold text-center";

    const checks = [
        {
            icon: "fas fa-shield-alt",
            message: "Blockchain Immutability Check",
            status: "PASS",
            color: "success"
        },
        {
            icon: "fas fa-map-pin",
            message: "Sourcing Geolocation Validation",
            status: "PASS",
            color: "success"
        },
        {
            icon: "fas fa-thermometer-three-quarters",
            message: "IoT Temperature Log Analysis",
            status: "PASS",
            color: "success"
        },
        {
            icon: "fas fa-exclamation-triangle",
            message: "Adulteration/Contaminant Flagging",
            status: "CLEARED",
            color: "success"
        },
        {
            icon: "fas fa-cube",
            message: "Chain-of-Custody Integrity Check",
            status: "PASS",
            color: "success"
        },
        {
            icon: "fas fa-user-shield",
            message: "Regulatory Compliance Audit",
            status: "WARNING",
            color: "warning",
            note: "Certificate AS-2025 due for renewal in 30 days."
        }
    ];

    let overallStatusClass = "text-success";
    let detailsHtml = "<h5>Multi-Layered Scan Results:</h5><ul>";

    checks.forEach((check) => {
        if (check.status === "WARNING") overallStatusClass = "text-warning";

        detailsHtml += `<li class="text-${check.color}">
            <i class="${check.icon} me-2"></i>
            <strong>${check.message}:</strong> ${check.status}`;
        if (check.note) {
            detailsHtml += `<br><small class="text-muted ps-4">${check.note}</small>`;
        }
        detailsHtml += `</li>`;
    });

    detailsHtml += "</ul>";

    statusMessage.classList.add(overallStatusClass);
    statusMessage.textContent =
        overallStatusClass === "text-success"
            ? "DIAGNOSTICS COMPLETE: All Systems Nominal."
            : "DIAGNOSTICS COMPLETE: WARNINGS DETECTED.";

    detailContent.innerHTML = detailsHtml;

    dashModal.show();
};

// ====== INITIAL LOAD BEHAVIOR ======
window.onload = function () {
    if (window.location.hash && window.location.hash !== "#login" && window.location.hash !== "#home") {
        setLoggedInState(true, "regulator", "Guest Viewer");
        showSection(window.location.hash.substring(1));
    } else if (window.location.hash === "#home") {
        setLoggedInState(true, "regulator", "Guest Viewer");
        showSection("home");
    } else {
        setLoggedInState(false);
        loginSection.style.opacity = 1;
        loginSection.style.visibility = "visible";
        showSection("login");
    }

    document.getElementById("product-dash-section").style.display = "none";
    document.getElementById("supply-chain-dash-section").style.display = "none";
    document.getElementById("quality-dash-section").style.display = "none";
    document.getElementById("verify").style.display = "none";
    document.getElementById("about").style.display = "none";
};
