// firebase.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDM0RAAoitlVnVWwyZxoqCqLab2krtiBJc",
  authDomain: "web-app-4032a.firebaseapp.com",
  projectId: "web-app-4032a",
  storageBucket: "web-app-4032a.appspot.com",
  messagingSenderId: "317156016146",
  appId: "1:317156016146:web:75a21811fa9c1f2f2358cb",
  measurementId: "G-TT8SLCXK2N"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
