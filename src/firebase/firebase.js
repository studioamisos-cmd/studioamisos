import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCzWlq_KNiYWVFhsooEbTKhyccJ-sbyPWk",
  authDomain: "studio-amisos-e9489.firebaseapp.com",
  projectId: "studio-amisos-e9489",
  storageBucket: "studio-amisos-e9489.firebasestorage.app",
  messagingSenderId: "748685563901",
  appId: "1:748685563901:web:b9062872e3183c71e8eb94",
  measurementId: "G-7X175SSLFW",
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);

export { db };