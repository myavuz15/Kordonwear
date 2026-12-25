// Paste your own values: Firebase console > Project settings > Your apps > Web app
export const firebaseConfig = {
  // Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDSdEW-6LbOUtDgvmvFx5FYbKyaFsQ82-A",
  authDomain: "kordon-wear.firebaseapp.com",
  projectId: "kordon-wear",
  appId: "1:76382266222:web:c73fb9d5df363497f4177f",

};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
};
