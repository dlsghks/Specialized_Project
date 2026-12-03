// Firebase web app configuration used by the deployed Specialized site.
const productionConfig = {
    apiKey: "AIzaSyA4IdvTpXzFVJYaxTrAL56Sbte11kkDn84",
    authDomain: "specialized-project-15281.firebaseapp.com",
    projectId: "specialized-project-15281",
    storageBucket: "specialized-project-15281.firebasestorage.app",
    messagingSenderId: "754711111928",
    appId: "1:754711111928:web:ea25d18b414bc261c1f30d",
};

const environmentConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseConfig = Object.values(environmentConfig).some(Boolean)
    ? environmentConfig
    : productionConfig;
