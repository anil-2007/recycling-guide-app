import { db, auth } from "./firebase.js";
import {
  collection,
  getDocs,
  addDoc,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";

/* ---------- Helper DOM elements detection ---------- */
const exists = (id) => document.getElementById(id) !== null;

/* ---------- SEARCH PAGE ---------- */
if (exists("searchBtn")) {
  document.getElementById("searchBtn").addEventListener("click", async () => {
    const qStr = document.getElementById("searchInput").value.trim();
    const resultDiv = document.getElementById("result");
    resultDiv.style.display = "none";
    resultDiv.innerHTML = "";

    if (!qStr) {
      resultDiv.style.display = "block";
      resultDiv.innerHTML = "<p>Please enter an item name.</p>";
      return;
    }

    const itemsRef = collection(db, "items");
    const snapshot = await getDocs(itemsRef);
    let found = false;
    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      if (data.name && data.name.toLowerCase() === qStr.toLowerCase()) {
        found = true;
        resultDiv.style.display = "block";
        resultDiv.innerHTML = `
          <h3>${data.name}</h3>
          <p><b>Category:</b> ${data.category}</p>
          <p><b>Instructions:</b> ${data.instructions}</p>
          <p><b>Eco Tip:</b> ${data.ecoTip ?? '—'}</p>
        `;
      }
    });

    if (!found) {
      resultDiv.style.display = "block";
      resultDiv.innerHTML = `<p>No item found for "<b>${qStr}</b>". Try similar names, or ask the admin to add it.</p>`;
    }
  });
}

/* ---------- TIPS PAGE ---------- */
if (exists("tipsList")) {
  (async function loadTips() {
    const tipsList = document.getElementById("tipsList");
    tipsList.innerHTML = "";
    const tipsRef = collection(db, "tips");
    const snapshot = await getDocs(tipsRef);
    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      const div = document.createElement("div");
      div.className = "card";
      div.innerHTML = `<p>${data.text}</p>`;
      tipsList.appendChild(div);
    });
  })();
}

/* ---------- LOGIN & PROFILE PAGE ---------- */
if (exists("loginBtn")) {
  const loginBtn = document.getElementById("loginBtn");

  loginBtn.addEventListener("click", async () => {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    if (!email || !password) return alert("Enter email and password");

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      console.error(err);
      alert("Login failed: " + err.message);
    }
  });

  // Logout button
  if (exists("signOutBtn")) {
    document.getElementById("signOutBtn").addEventListener("click", async () => {
      await signOut(auth);
    });
  }

  // Add recycled item (increments user's recycleCount stored in Firestore)
  if (exists("addRecycle")) {
    document.getElementById("addRecycle").addEventListener("click", async () => {
      const user = auth.currentUser;
      if (!user) return alert("Please login first.");
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        await setDoc(userRef, { email: user.email, recycleCount: 1, createdAt: serverTimestamp() });
        document.getElementById("count").innerText = 1;
      } else {
        const data = userSnap.data();
        const newCount = (data.recycleCount || 0) + 1;
        await updateDoc(userRef, { recycleCount: newCount });
        document.getElementById("count").innerText = newCount;
      }
    });
  }

  // Update UI on auth changes
  onAuthStateChanged(auth, async (user) => {
    const profileCard = document.getElementById("profileCard");
    const loginCard = document.getElementById("loginCard");
    if (user) {
      // show profile
      if (profileCard && loginCard) {
        loginCard.style.display = "none";
        profileCard.style.display = "block";
        document.getElementById("userEmail").innerText = user.email;

        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);
        const cnt = (userSnap.exists() && userSnap.data().recycleCount) ? userSnap.data().recycleCount : 0;
        document.getElementById("count").innerText = cnt;
      }
    } else {
      // show login
      if (profileCard && loginCard) {
        loginCard.style.display = "block";
        profileCard.style.display = "none";
      }
    }
  });
}

/* ---------- ADMIN PAGE ---------- */
if (exists("addItemBtn") || exists("addTipBtn") || exists("itemsTbody")) {
  if (exists("addItemBtn")) {
    document.getElementById("addItemBtn").addEventListener("click", async () => {
      const name = document.getElementById("itemName").value.trim();
      const category = document.getElementById("itemCategory").value;
      const instructions = document.getElementById("itemInstructions").value.trim();
      const ecoTip = document.getElementById("itemEcoTip").value.trim();
      if (!name || !instructions) return alert("Provide item name and instructions.");

      try {
        await addDoc(collection(db, "items"), { name, category, instructions, ecoTip, createdAt: serverTimestamp() });
        alert("Item added.");
        document.getElementById("itemName").value = "";
        document.getElementById("itemInstructions").value = "";
        document.getElementById("itemEcoTip").value = "";
        loadAdminItems();
      } catch (err) {
        console.error(err);
        alert("Error adding item: " + err.message);
      }
    });
  }

  if (exists("addTipBtn")) {
    document.getElementById("addTipBtn").addEventListener("click", async () => {
      const text = document.getElementById("tipText").value.trim();
      if (!text) return alert("Enter a tip.");
      try {
        await addDoc(collection(db, "tips"), { text, createdAt: serverTimestamp() });
        document.getElementById("tipText").value = "";
        alert("Tip added.");
      } catch (err) {
        console.error(err);
        alert("Error adding tip: " + err.message);
      }
    });
  }

  async function loadAdminItems() {
    const tbody = document.getElementById("itemsTbody");
    tbody.innerHTML = "";
    const itemsSnap = await getDocs(collection(db, "items"));
    itemsSnap.forEach(docSnap => {
      const data = docSnap.data();
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${data.name}</td>
        <td>${data.category}</td>
        <td>
          <button data-id="${docSnap.id}" class="delBtn" style="background:#e53935">Delete</button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    document.querySelectorAll(".delBtn").forEach(btn => {
      btn.addEventListener("click", async (e) => {
        const id = e.target.getAttribute("data-id");
        if (!confirm("Delete this item?")) return;
        await deleteDoc(doc(db, "items", id));
        loadAdminItems();
      });
    });

    // analytics
    const usersSnap = await getDocs(collection(db, "users"));
    const totalUsers = usersSnap.size;
    let totalRecycled = 0;
    usersSnap.forEach(u => {
      const d = u.data();
      totalRecycled += (d.recycleCount || 0);
    });
    if (exists("totalUsers")) document.getElementById("totalUsers").innerText = totalUsers;
    if (exists("totalRecycled")) document.getElementById("totalRecycled").innerText = totalRecycled;
  }

  loadAdminItems();
}
