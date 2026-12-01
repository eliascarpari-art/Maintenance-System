import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js';

import { getAuth } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';


const firebaseConfig = {
    apiKey: "AIzaSyAsZygS2R6MLiIMi2GMo70HbqWSYmlbi20",
    authDomain: "maintenance-system-e68c9.firebaseapp.com",
    projectId: "maintenance-system-e68c9",
    storageBucket: "maintenance-system-e68c9.firebasestorage.app",
    messagingSenderId: "616774867226",
    appId: "1:616774867226:web:9a0480eb678fe4eed274a3",
    measurementId: "G-0B27Z07MJ9"
  };
  
  // Initialize Firebase
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

export { app, auth };