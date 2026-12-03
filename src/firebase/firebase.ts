import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

import { firebaseConfig } from "./firebaseConfig";

const app = initializeApp(firebaseConfig);

// 사용자 인증
export const auth = getAuth(app);

// 구글 로그인
export const googleProvider = new GoogleAuthProvider();

// 데이터베이스
export const db = getFirestore(app);