import { auth, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    deleteUser,
    onAuthStateChanged,
    GoogleAuthProvider,
    signInWithPopup
} from "https://www.gstatic.com/firebasejs/12.17.0/firebase-auth.js";

import {
    doc,
    setDoc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.17.0/firebase-firestore.js";


const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const logoutBtn = document.getElementById("logoutBtn");

const showPassword = document.getElementById("showPassword");
const showConfirmPassword = document.getElementById("showConfirmPassword");

const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");

const googleLoginBtn = document.getElementById("loginBtn");
const googleRegisterBtn = document.getElementById("googleRegisterBtn");

const welcomeText = document.getElementById("welcomeText");

const provider = new GoogleAuthProvider();


const GUEST_ONLY_PAGES = [
    "index.html"
];


const ADMIN_ONLY_PAGES = [
    "dashboard.html",
    "applicants.html"
];


const APPLICANT_ONLY_PAGES = [
    "applicant.html"
];


function showError(error) {

    console.error(error);

    switch (error.code) {

        case "auth/email-already-in-use":
            alert("Email is already registered.");
            break;

        case "auth/invalid-email":
            alert("Invalid email address.");
            break;

        case "auth/weak-password":
            alert("Password must be at least 6 characters.");
            break;

        case "auth/user-not-found":
            alert("Account not found.");
            break;

        case "auth/wrong-password":
        case "auth/invalid-credential":
            alert("Incorrect email or password.");
            break;

        case "auth/too-many-requests":
            alert("Too many attempts. Please try again later.");
            break;

        case "auth/user-disabled":
            alert("This account has been disabled.");
            break;

        case "auth/popup-closed-by-user":
            alert("Google Sign-in cancelled.");
            break;

        case "auth/network-request-failed":
            alert("Network error. Please check your connection.");
            break;

        default:
            alert(error.message);
    }
}



//    PASSWORD SHOW / HIDE

if (showPassword && passwordInput) {

    showPassword.addEventListener("change", () => {

        passwordInput.type =
            showPassword.checked
                ? "text"
                : "password";

    });

}


if (showConfirmPassword && confirmPasswordInput) {
    showConfirmPassword.addEventListener("change", () => {
        confirmPasswordInput.type =
            showConfirmPassword.checked
                ? "text"
                : "password";

    });

}



//    CURRENT PAGE


function getCurrentPage() {
    return location.pathname.split("/").pop();
}



//    GET USER DATA

async function getUserData(user) {

    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
        return null;
    }
    return userSnap.data();

}



//    REDIRECT USER


async function redirectUser(user) {

    try {
        const data = await getUserData(user);
        if (!data) {
            await signOut(auth);
            alert("User data not found.");
            location.replace("index.html");
            return;
        }

        if (welcomeText) {

            welcomeText.textContent =
                `Welcome back, ${data.fullName}`;

        }

        const role =
            (data.role || "")
                .toString()
                .trim()
                .toLowerCase();

        console.log(
            "User role:",
            role
        );

        if (role === "admin") {

            location.replace("dashboard.html");
            return;
        }


        if (role === "applicant") {
            location.replace("applicant.html");
            return;
        }

        await signOut(auth);

        alert("Invalid account role.");
        location.replace("index.html");

    } catch (error) {

        console.error(
            "redirectUser error:",
            error
        );

        alert(
            "Failed to load your account data. Please check your connection."
        );

    }

}
//    ROUTE GUARDING
onAuthStateChanged(auth, async (user) => {

    const page = getCurrentPage();


    if (!user) {

        if (
            ADMIN_ONLY_PAGES.includes(page) ||
            APPLICANT_ONLY_PAGES.includes(page)
        ) {

            location.replace("index.html");

        }

        return;
    }

    try {

        const data = await getUserData(user);


        if (!data) {

            await signOut(auth);

            location.replace("index.html");

            return;
        }


        const role =
        (data.role || "")
            .toString()
            .trim()
            .toLowerCase();

        /* ADMIN PAGE */
        if (ADMIN_ONLY_PAGES.includes(page)) {

            if (role !== "admin") {

                alert(
                    "You are not authorized to view this page."
                );

                await signOut(auth);

                location.replace("index.html");

                return;
            }
            if (welcomeText) {

                welcomeText.textContent =
                    `Welcome back, ${data.fullName}`;

            }

        }
        /* APPLICANT PAGE */

        if (APPLICANT_ONLY_PAGES.includes(page)) {

            if (role !== "applicant") {

                alert(
                    "You are not authorized to view this page."
                );

                await signOut(auth);

                location.replace("index.html");

                return;
            }

            const applicantName =
                document.getElementById("applicantName");


            if (applicantName) {

                applicantName.textContent =
                    data.fullName;

            }
            if (welcomeText) {

                welcomeText.textContent =
                    `Welcome back, ${data.fullName}`;

            }
            const profileFullName =
            document.getElementById("profileFullName");

            const profileName =
                document.getElementById("profileName");

            const profileUsername =
                document.getElementById("profileUsername");

            const profileEmail =
                document.getElementById("profileEmail");

            const profileRole =
                document.getElementById("profileRole");


            if (profileFullName) {

                profileFullName.textContent =
                    data.fullName || "Applicant";

            }


            if (profileName) {

                profileName.textContent =
                    data.fullName || "—";

            }

            if (profileUsername) {

                profileUsername.textContent =
                    data.username || "—";

            }


            if (profileEmail) {

                profileEmail.textContent =
                    data.email || "—";

            }


            if (profileRole) {

                profileRole.textContent =
                    data.role || "Applicant";

            }

        }
        /* GUEST PAGE */

        if (GUEST_ONLY_PAGES.includes(page)) {

            await redirectUser(user);

            return;
        }

    } catch (error) {

        console.error(
            "Route guard error:",
            error
        );

        await signOut(auth);

        location.replace("index.html");

    }

});

//    REGISTER

if (registerForm) {

    registerForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        const fullName =
            document.getElementById("fullname").value.trim();

        const username =
            document.getElementById("username").value.trim();

        const email =
            document.getElementById("email").value.trim().toLowerCase();

        const password =
            document.getElementById("password").value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;

        if (
            !fullName ||
            !username ||
            !email ||
            !password ||
            !confirmPassword
        ) {
            alert("Please complete all required fields.");
            return;
        }


        if (password.length < 6) {
            alert("Password must be at least 6 characters.");
            return;
        }


        if (password !== confirmPassword) {
            alert("Passwords do not match.");
            return;
        }

        try {

            /* CREATE FIREBASE AUTH ACCOUNT FIRST */

            const userCredential =
                await createUserWithEmailAndPassword(
                    auth,
                    email,
                    password
                );

            const uid =
                userCredential.user.uid;

            console.log(
                "Authentication account created:",
                uid
            );
            /* SAVE USER DATA TO FIRESTORE */
            await setDoc(
                doc(db, "users", uid),
                {
                    fullName: fullName,
                    username: username,
                    email: email,
                    role: "applicant",
                    createdAt: serverTimestamp()
                }
            );

            /* SAVE USERNAME */

            await setDoc(
                doc(db, "usernames", username),
                {
                    uid: uid
                }
            );

            alert("Registration successful!");
            await signOut(auth);
            location.replace("index.html");
            return;

            } catch (error) {

                console.error(
                    "REGISTRATION ERROR:",
                    error
                );


                if (error.code === "auth/email-already-in-use") {

                    alert(
                        "This email is already in use. Please use another email address."
                    );

                } else if (error.code === "permission-denied") {

                    alert(
                        "Your account was created, but your profile could not be saved. Please contact the administrator."
                    );

                } else {

                    alert(
                        "Unable to create your account. Please try again."
                    );

                }

            }

    });

}

//    LOGIN

if (loginForm) {

    loginForm.addEventListener(
        "submit",
        async (e) => {

            e.preventDefault();


            const email =
                document
                    .getElementById("email")
                    .value
                    .trim();


            const password =
                document
                    .getElementById("password")
                    .value;


            if (!email || !password) {

                alert(
                    "Please enter your email and password."
                );

                return;
            }


            try {

                const userCredential =
                    await signInWithEmailAndPassword(
                        auth,
                        email,
                        password
                    );


                await redirectUser(
                    userCredential.user
                );


            } catch (error) {

                showError(error);

            }

        }
    );

}
//    LOGOUT
if (logoutBtn) {

    logoutBtn.addEventListener(
        "click",
        async (e) => {

            e.preventDefault();


            const confirmLogout =
                confirm(
                    "Are you sure you want to logout?"
                );


            if (!confirmLogout) {
                return;
            }


            try {

                await signOut(auth);

                alert(
                    "Logout successful."
                );

                location.replace(
                    "index.html"
                );


            } catch (error) {

                showError(error);

            }

        }
    );

}

//    GOOGLE LOGIN / REGISTER

async function claimUniqueUsername(
    baseUsername,
    uid
) {

    let candidate =
        baseUsername;

    let suffix = 0;

    while (true) {

        const usernameRef =
            doc(
                db,
                "usernames",
                candidate
            );

        try {

            await setDoc(
                usernameRef,
                {
                    uid: uid
                }
            );

            return candidate;

        } catch (error) {

            suffix += 1;


            candidate =
                `${baseUsername}${suffix}`;

        }

    }

}

async function googleSignIn() {

    try {

        const result =
            await signInWithPopup(
                auth,
                provider
            );


        const user =
            result.user;


        const userRef =
            doc(
                db,
                "users",
                user.uid
            );


        const userSnap =
            await getDoc(userRef);


        let data;


        if (!userSnap.exists()) {

            const baseUsername =
                user.email
                    .split("@")[0];


            const username =
                await claimUniqueUsername(
                    baseUsername,
                    user.uid
                );


            data = {

                fullName:
                    user.displayName || "",

                username:

                    username,

                email:
                    user.email,

                role:
                    "applicant",

                createdAt:
                    serverTimestamp()

            };


            await setDoc(
                userRef,
                data
            );


            alert(
                "Google account registered successfully."
            );

        } else {

            data =
                userSnap.data();

        }


        const role =
            (data.role || "")
                .toString()
                .trim()
                .toLowerCase();


        if (role === "admin") {

            location.replace(
                "dashboard.html"
            );

        } else {

            location.replace(
                "applicant.html"
            );

        }


    } catch (error) {

        showError(error);

    }

}

if (googleLoginBtn) {

    googleLoginBtn.addEventListener(
        "click",
        googleSignIn
    );

}

if (googleRegisterBtn) {

    googleRegisterBtn.addEventListener(
        "click",
        googleSignIn
    );

}
    