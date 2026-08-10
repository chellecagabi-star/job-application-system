import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.17.0/firebase-auth.js";

import {
    collection,
    getDocs,
    doc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/12.17.0/firebase-firestore.js";

console.log("appli-admin.js loaded");
document.addEventListener("DOMContentLoaded", () => {
    const tableBody =
        document.getElementById("applicantsTableBody");

    if (!tableBody) {
        console.log(
            "Applicants table not found on this page."
        );
        return;
    }

    //    UPDATE APPLICATION STATUS
    async function updateApplicationStatus(applicationId, newStatus) {

        try {

            const applicationRef =
                doc(db, "applications", applicationId);


            await updateDoc(applicationRef, {
                status: newStatus
            });

            console.log(
                `Application ${applicationId} set to ${newStatus}`
            );

            return true;

        } catch (error) {
            console.error(
                "Error updating status:",
                error
            );
            alert(
                "Failed to update application status."
            );
            return false;
        }
    }

    //    LOAD APPLICATIONS

    async function loadApplications() {

        try {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="6">
                        Loading applicants...
                    </td>
                </tr>
            `;

            const applicationsRef =
                collection(db, "applications");

            const snapshot =
                await getDocs(applicationsRef);

            console.log(
                "Applications found:",
                snapshot.size
            );

            if (snapshot.empty) {

                tableBody.innerHTML = `
                    <tr>
                        <td colspan="6">
                            No applications found.
                        </td>
                    </tr>
                `;

                return;
            }

            tableBody.innerHTML = "";

            snapshot.forEach((applicationDoc) => {

                const application =
                    applicationDoc.data();

                const applicationId =
                    applicationDoc.id;


                const row =
                    document.createElement("tr");


                row.innerHTML = `
                    <td>
                        ${application.applicantName || "N/A"}
                    </td>

                    <td>
                        ${application.applicantEmail || "N/A"}
                    </td>

                    <td>
                        ${application.contactNumber || "N/A"}
                    </td>

                    <td>
                        ${application.position || "N/A"}
                    </td>

                    <td class="status-cell">
                        <span class="status-badge status-${(application.status || "Pending").toLowerCase()}">
                            ${application.status || "Pending"}
                        </span>
                    </td>

                    <td class="action-cell">

                        <button
                            type="button"
                            class="view-btn"
                            title="View">
                            <i class="ri-eye-line"></i>
                        </button>

                        <button
                            type="button"
                            class="approve-btn"
                            title="Approve">
                            <i class="ri-check-line"></i>
                        </button>

                        <button
                            type="button"
                            class="reject-btn"
                            title="Reject">
                            <i class="ri-close-line"></i>
                        </button>

                    </td>
                `;


                tableBody.appendChild(row);


                const statusCell =
                    row.querySelector(".status-cell");

                //    VIEW APPLICATION

                const viewButton = row.querySelector(".view-btn");
                viewButton.addEventListener(
                    "click",
                    () => {
                        alert(
                            `Applicant: ${application.applicantName || "N/A"}\n\n` +
                            `Email: ${application.applicantEmail || "N/A"}\n` +
                            `Contact: ${application.contactNumber || "N/A"}\n` +
                            `Position: ${application.position || "N/A"}\n` +
                            `Date Applied: ${application.dateApplied || "N/A"}\n` +
                            `Status: ${application.status || "Pending"}\n\n` +
                            `Cover Letter:\n${application.coverLetter || "N/A"}`
                        );
                    }
                );

                //    APPROVE APPLICATION
                const approveButton =
                    row.querySelector(".approve-btn");

                approveButton.addEventListener(
                    "click",
                    async () => {
                        const confirmApprove =
                            confirm(
                                `Approve application ${application.applicantName || application.applicantEmail}?`
                            );
                        if (!confirmApprove) {
                            return;
                        }

                        const success =
                            await updateApplicationStatus(
                                applicationId,
                                "Approved"
                            );

                        if (success) {
                            application.status = "Approved";
                            statusCell.innerHTML =
                                `<span class="status-badge status-approved">Approved</span>`;

                        }

                    }
                );
                //    REJECT APPLICATION
                const rejectButton =
                    row.querySelector(".reject-btn");
                rejectButton.addEventListener(
                    "click",
                    async () => {

                        const confirmReject =
                            confirm(
                                `Reject application ng ${application.applicantName || application.applicantEmail}?`
                            );


                        if (!confirmReject) {
                            return;
                        }

                        const success =
                            await updateApplicationStatus(
                                applicationId,
                                "Rejected"
                            );

                        if (success) {

                            application.status = "Rejected";

                            statusCell.innerHTML =
                            `<span class="status-badge status-rejected">Rejected</span>`;
                        }

                    }
                );

            });
        } catch (error) {
            console.error(
                "Error loading applications:",
                error
            );

            tableBody.innerHTML = `
                <tr>
                    <td colspan="6">
                        Failed to load applications.
                    </td>
                </tr>
            `;
        }
    }

    //    ADMIN AUTH
    onAuthStateChanged(
        auth,
        async (user) => {
            if (!user) {
                console.log(
                    "No logged-in user."
                );
                return;
            }

            console.log(
                "Admin user:",
                user.uid
            );

            await loadApplications();

        }
    );

});