import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { logout } from "../redux/slices/authSlice";

import {
  setSelectedHousehold,
  clearHouseholds,
  createHousehold,
  fetchHouseholds,
} from "../redux/slices/householdSlice";

import { clearExpenses } from "../redux/slices/expenseSlice";
import { clearVehicles } from "../redux/slices/vehicleSlice";

import householdService from "../services/householdService";

const MAX_HOUSEHOLDS = 3;
const MAX_MEMBERS = 10;

function Settings() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const user = useSelector((state) => state.auth.user);

  const householdState = useSelector((state) => state.household);

  const households = Array.isArray(householdState.households)
    ? householdState.households
    : [];

  const selectedHousehold = householdState.selectedHousehold;
  const loading = householdState.loading;

  const [showForm, setShowForm] = useState(false);
  const [householdName, setHouseholdName] = useState("");

  const [creating, setCreating] = useState(false);
  const [generatingQR, setGeneratingQR] = useState(false);

  const [invitation, setInvitation] = useState(null);
  const [message, setMessage] = useState("");

  // Delete household
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deletingHousehold, setDeletingHousehold] = useState(false);

  // Leave household
  const [showLeaveConfirmation, setShowLeaveConfirmation] = useState(false);
  const [leavingHousehold, setLeavingHousehold] = useState(false);

  // Ownership transfer
  const [selectedNewOwner, setSelectedNewOwner] = useState("");
  const [transferringOwnership, setTransferringOwnership] = useState(false);
  const [acceptingOwnership, setAcceptingOwnership] = useState(false);
  const [cancellingTransfer, setCancellingTransfer] = useState(false);

  // Join requests
  const [joinRequests, setJoinRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [reviewingRequestId, setReviewingRequestId] = useState(null);

  // Active household
  const activeHousehold = households.find(
    (household) => household.id === selectedHousehold,
  );

  const userId = user?.id || user?._id;

  // Current member
  const currentMember = activeHousehold?.members?.find((member) => {
    const memberId = member.user?._id || member.user?.id || member.user;

    return memberId?.toString() === userId?.toString();
  });

  const isOwner = currentMember?.role === "owner";
  const isAdmin = currentMember?.role === "admin";
  const isMember = currentMember?.role === "member";

  const canReviewRequests = isOwner || isAdmin;

  // Household limits
  const hasReachedHouseholdLimit = households.length >= MAX_HOUSEHOLDS;

  const memberCount = activeHousehold?.members?.length || 0;

  const hasReachedMemberLimit = memberCount >= MAX_MEMBERS;

  // Ownership transfer information
  const ownershipTransfer = activeHousehold?.ownershipTransfer;

  const transferPending = ownershipTransfer?.status === "pending";

  const requestedTo =
    ownershipTransfer?.requestedTo?._id ||
    ownershipTransfer?.requestedTo?.id ||
    ownershipTransfer?.requestedTo;

  const isTransferRecipient =
    transferPending && requestedTo?.toString() === userId?.toString();

  // Other members available for ownership transfer
  const otherMembers =
    activeHousehold?.members?.filter((member) => {
      const memberId = member.user?._id || member.user?.id || member.user;

      return (
        memberId?.toString() !== userId?.toString() && member.role !== "owner"
      );
    }) || [];

  // Load join requests
  useEffect(() => {
    let isActive = true;

    const loadJoinRequests = async () => {
      if (!activeHousehold || !canReviewRequests) {
        setJoinRequests([]);
        return;
      }

      setRequestsLoading(true);
      setRequestError("");

      try {
        const requests = await householdService.getJoinRequests(
          activeHousehold.id,
        );

        if (isActive) {
          setJoinRequests(Array.isArray(requests) ? requests : []);
        }
      } catch (error) {
        if (isActive) {
          setRequestError(
            error.response?.data?.message || "Could not load join requests.",
          );
        }
      } finally {
        if (isActive) {
          setRequestsLoading(false);
        }
      }
    };

    loadJoinRequests();

    return () => {
      isActive = false;
    };
  }, [activeHousehold?.id, canReviewRequests]);

  // Logout
  const handleLogout = () => {
    dispatch(logout());
    dispatch(clearHouseholds());
    dispatch(clearExpenses());
    dispatch(clearVehicles());

    navigate("/login", { replace: true });
  };

  // Create household
  const handleCreateHousehold = async (event) => {
    event.preventDefault();

    if (hasReachedHouseholdLimit) {
      setMessage("Maximum of 3 households reached.");
      return;
    }

    if (!householdName.trim()) {
      setMessage("Please enter a household name.");
      return;
    }

    setCreating(true);
    setMessage("");

    try {
      await dispatch(
        createHousehold({
          name: householdName.trim(),
        }),
      ).unwrap();

      setHouseholdName("");
      setShowForm(false);
      setInvitation(null);

      setMessage("Household created successfully!");
    } catch (error) {
      setMessage(
        typeof error === "string" ? error : "Could not create household.",
      );
    } finally {
      setCreating(false);
    }
  };

  // Generate QR invitation
  const handleGenerateInvitation = async () => {
    if (!activeHousehold || !isOwner) return;

    if (hasReachedMemberLimit) {
      setMessage("This household already has 10 members.");
      return;
    }

    setGeneratingQR(true);
    setMessage("");
    setInvitation(null);

    try {
      const result = await householdService.generateInvitation(
        activeHousehold.id,
      );

      setInvitation(result);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          error.response?.data?.error ||
          "Could not generate invitation.",
      );
    } finally {
      setGeneratingQR(false);
    }
  };

  // Invitation link
  const invitationLink = invitation
    ? `${window.location.origin}/join-household?householdId=${activeHousehold.id}&token=${encodeURIComponent(
        invitation.token,
      )}`
    : "";

  // Share invitation
  const handleShareInvitation = async () => {
    if (!invitationLink) return;

    const shareData = {
      title: "Join my Rivnexa Household",
      text: `Join my household "${activeHousehold.name}" on Rivnexa.`,
      url: invitationLink,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(invitationLink);
        setMessage("Invitation link copied successfully.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        setMessage("Could not share invitation.");
      }
    }
  };

  // Approve or reject join request
  const handleReviewRequest = async (requestId, status) => {
    if (!activeHousehold) return;

    setReviewingRequestId(requestId);
    setRequestError("");
    setRequestMessage("");

    try {
      const result = await householdService.reviewJoinRequest(
        activeHousehold.id,
        requestId,
        status,
      );

      setRequestMessage(result.message || `Join request ${status}.`);

      const updatedRequests = await householdService.getJoinRequests(
        activeHousehold.id,
      );

      setJoinRequests(Array.isArray(updatedRequests) ? updatedRequests : []);

      if (status === "approved") {
        await dispatch(fetchHouseholds()).unwrap();
      }
    } catch (error) {
      setRequestError(
        error.response?.data?.message || "Could not process join request.",
      );
    } finally {
      setReviewingRequestId(null);
    }
  };

  // Request ownership transfer
  const handleTransferOwnership = async () => {
    if (!activeHousehold || !isOwner || !selectedNewOwner) return;

    if (
      !window.confirm(
        "Are you sure you want to transfer household ownership? You will become a regular member.",
      )
    ) {
      return;
    }

    setTransferringOwnership(true);
    setMessage("");

    try {
      const result = await householdService.requestOwnershipTransfer(
        activeHousehold.id,
        selectedNewOwner,
      );

      setSelectedNewOwner("");

      setMessage(
        result.message || "Ownership transfer request sent successfully.",
      );

      await dispatch(fetchHouseholds()).unwrap();
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Could not request ownership transfer.",
      );
    } finally {
      setTransferringOwnership(false);
    }
  };

  // Accept ownership transfer
  const handleAcceptOwnership = async () => {
    if (!activeHousehold || !isTransferRecipient) return;

    if (
      !window.confirm(
        "Accept ownership of this household? You will become the new owner and receive household management permissions.",
      )
    ) {
      return;
    }

    setAcceptingOwnership(true);
    setMessage("");

    try {
      const result = await householdService.acceptOwnershipTransfer(
        activeHousehold.id,
      );

      setMessage(result.message || "You are now the household owner.");

      await dispatch(fetchHouseholds()).unwrap();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Could not accept ownership transfer.",
      );
    } finally {
      setAcceptingOwnership(false);
    }
  };

  // Cancel ownership transfer
  const handleCancelOwnershipTransfer = async () => {
    if (!activeHousehold || !isOwner || !transferPending) return;

    setCancellingTransfer(true);
    setMessage("");

    try {
      const result = await householdService.cancelOwnershipTransfer(
        activeHousehold.id,
      );

      setMessage(result.message || "Ownership transfer cancelled.");

      await dispatch(fetchHouseholds()).unwrap();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Could not cancel ownership transfer.",
      );
    } finally {
      setCancellingTransfer(false);
    }
  };

  // Leave household
  const handleLeaveHousehold = async () => {
    if (!activeHousehold || isOwner) return;

    setLeavingHousehold(true);
    setMessage("");

    try {
      await householdService.leaveHousehold(activeHousehold.id);

      setShowLeaveConfirmation(false);
      setInvitation(null);

      // Clear old household data from Redux only.
      // Database expense history remains untouched.
      dispatch(clearExpenses());
      dispatch(clearVehicles());

      // Refresh remaining households
      await dispatch(fetchHouseholds()).unwrap();

      setMessage(
        "You have left the household. Its expense history has been preserved.",
      );
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not leave household.");
    } finally {
      setLeavingHousehold(false);
    }
  };

  // Delete household - current owner only
  const handleDeleteHousehold = async () => {
    if (!activeHousehold || !isOwner) return;

    setDeletingHousehold(true);
    setMessage("");

    try {
      await householdService.deleteHousehold(activeHousehold.id);

      setShowDeleteConfirmation(false);
      setInvitation(null);

      dispatch(clearExpenses());
      dispatch(clearVehicles());

      await dispatch(fetchHouseholds()).unwrap();

      setMessage("Household deleted successfully.");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Could not delete household.",
      );
    } finally {
      setDeletingHousehold(false);
    }
  };

  return (
    <main className="dashboard settings-page">
      <h1>Settings ⚙️</h1>

      <p>Manage your Rivnexa account.</p>

      {/* ACCOUNT */}

      <section className="settings-section">
        <h2>Account</h2>

        <p>Logged in as</p>

        <strong>{user?.email}</strong>
      </section>

      {/* HOUSEHOLD */}

      <section className="settings-section">
        <h2>Active Household 🏡</h2>

        {loading ? (
          <p>Loading households...</p>
        ) : (
          <select
            value={selectedHousehold || ""}
            onChange={(event) => {
              dispatch(setSelectedHousehold(event.target.value));

              setInvitation(null);
              setMessage("");
              setRequestMessage("");
              setRequestError("");
            }}
          >
            <option value="" disabled>
              Select household
            </option>

            {households.map((household) => (
              <option key={household.id} value={household.id}>
                {household.name}
              </option>
            ))}
          </select>
        )}

        <p>Changes apply to your dashboard and household pages.</p>

        {/* ADD HOUSEHOLD */}

        <button
          type="button"
          disabled={hasReachedHouseholdLimit}
          onClick={() => {
            setShowForm((previous) => !previous);
            setMessage("");
          }}
        >
          {showForm ? "Cancel" : "+ Add Household"}
        </button>

        {hasReachedHouseholdLimit && (
          <p className="household-limit-message">
            You have reached the maximum of 3 households.
          </p>
        )}

        {showForm && !hasReachedHouseholdLimit && (
          <form onSubmit={handleCreateHousehold}>
            <input
              type="text"
              placeholder="Enter household name"
              value={householdName}
              onChange={(event) => setHouseholdName(event.target.value)}
              maxLength={80}
            />

            <button type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create Household"}
            </button>
          </form>
        )}

        {activeHousehold && (
          <>
            {/* HOUSEHOLD MEMBERS */}

            <div className="add-members-section">
              <h2>Household Members 👥</h2>

              <p className="member-count">
                Members: {memberCount}/{MAX_MEMBERS}
              </p>

              {hasReachedMemberLimit && (
                <p className="household-limit-message">
                  This household has reached its maximum of 10 members.
                </p>
              )}

              {/* OWNER INVITATION */}

              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={handleGenerateInvitation}
                    disabled={generatingQR || hasReachedMemberLimit}
                  >
                    {generatingQR ? "Generating..." : "+ Add Members"}
                  </button>

                  {invitation && (
                    <div className="invitation-qr">
                      <h3>Household Invitation QR</h3>

                      <QRCodeSVG value={invitationLink} size={220} level="H" />

                      <p>
                        Expires:{" "}
                        {new Date(invitation.expiresAt).toLocaleString()}
                      </p>

                      <button type="button" onClick={handleShareInvitation}>
                        Share Invitation
                      </button>

                      <p>Invitation is valid for 24 hours.</p>
                    </div>
                  )}
                </>
              )}

              {!isOwner && (
                <p>Only the household Owner can generate invitations.</p>
              )}

              {/* JOIN REQUESTS */}

              {canReviewRequests && (
                <div className="join-requests-section">
                  <h3>Incoming Join Requests</h3>

                  {requestsLoading && <p>Loading requests...</p>}

                  {requestError && (
                    <p className="form-error" role="alert">
                      {requestError}
                    </p>
                  )}

                  {requestMessage && (
                    <p className="join-success" role="status">
                      {requestMessage}
                    </p>
                  )}

                  {!requestsLoading &&
                    joinRequests.length === 0 &&
                    !requestError && <p>No pending join requests.</p>}

                  {joinRequests.map((request) => (
                    <div className="join-request-card" key={request._id}>
                      <div>
                        <strong>{request.user?.name || "Rivnexa User"}</strong>

                        <p>{request.user?.email || "Email unavailable"}</p>

                        <small>
                          Requested:{" "}
                          {request.requestedAt
                            ? new Date(request.requestedAt).toLocaleString()
                            : "Recently"}
                        </small>
                      </div>

                      <div className="join-request-actions">
                        <button
                          type="button"
                          disabled={reviewingRequestId === request._id}
                          onClick={() =>
                            handleReviewRequest(request._id, "approved")
                          }
                        >
                          {reviewingRequestId === request._id
                            ? "Processing..."
                            : "Approve"}
                        </button>

                        <button
                          type="button"
                          className="reject-request-button"
                          disabled={reviewingRequestId === request._id}
                          onClick={() =>
                            handleReviewRequest(request._id, "rejected")
                          }
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* OWNERSHIP MANAGEMENT */}

            <div className="ownership-section">
              <h2>Ownership Management 👑</h2>

              <p>
                Current role:{" "}
                <strong>{currentMember?.role || "Unknown"}</strong>
              </p>

              {/* CURRENT OWNER */}

              {isOwner && (
                <>
                  <h3>Transfer Household Ownership</h3>

                  <p>
                    Select an existing household member to become the new owner.
                    You will become a regular member after the transfer is
                    accepted.
                  </p>

                  {transferPending ? (
                    <div className="pending-transfer">
                      <p>An ownership transfer request is pending.</p>

                      <button
                        type="button"
                        disabled={cancellingTransfer}
                        onClick={handleCancelOwnershipTransfer}
                      >
                        {cancellingTransfer
                          ? "Cancelling..."
                          : "Cancel Transfer Request"}
                      </button>
                    </div>
                  ) : otherMembers.length > 0 ? (
                    <div>
                      <select
                        value={selectedNewOwner}
                        onChange={(event) =>
                          setSelectedNewOwner(event.target.value)
                        }
                      >
                        <option value="">Select new household owner</option>

                        {otherMembers.map((member) => {
                          const memberId =
                            member.user?._id || member.user?.id || member.user;

                          const memberName =
                            member.user?.name ||
                            member.user?.email ||
                            `Member ${String(memberId).slice(-6)}`;

                          return (
                            <option key={memberId} value={memberId}>
                              {memberName} ({member.role})
                            </option>
                          );
                        })}
                      </select>

                      <button
                        type="button"
                        disabled={!selectedNewOwner || transferringOwnership}
                        onClick={handleTransferOwnership}
                      >
                        {transferringOwnership
                          ? "Sending Request..."
                          : "Transfer Ownership"}
                      </button>
                    </div>
                  ) : (
                    <p>Add another member before transferring ownership.</p>
                  )}
                </>
              )}

              {/* NEW OWNER ACCEPTANCE */}

              {isTransferRecipient && (
                <div className="pending-transfer">
                  <h3>Ownership Transfer Request</h3>

                  <p>
                    The current owner has requested to transfer household
                    ownership to you.
                  </p>

                  <button
                    type="button"
                    disabled={acceptingOwnership}
                    onClick={handleAcceptOwnership}
                  >
                    {acceptingOwnership ? "Accepting..." : "Accept Ownership"}
                  </button>
                </div>
              )}

              {transferPending && !isOwner && !isTransferRecipient && (
                <p>
                  An ownership transfer request is awaiting acceptance by the
                  selected member.
                </p>
              )}
            </div>

            {/* LEAVE HOUSEHOLD */}

            {!isOwner && (
              <div className="leave-household-section">
                <h2>Leave Household</h2>

                <p>
                  You can leave this household at any time. Your existing
                  household expense history will remain available to the
                  remaining members.
                </p>

                <button
                  type="button"
                  className="leave-household-button"
                  onClick={() => setShowLeaveConfirmation(true)}
                >
                  Leave Household
                </button>
              </div>
            )}

            {/* DELETE HOUSEHOLD - OWNER ONLY */}

            {isOwner && (
              <div className="delete-household-section">
                <h2>Danger Zone</h2>

                <p>
                  Only the current household owner can permanently delete this
                  household and its associated records.
                </p>

                <button
                  type="button"
                  className="delete-household-button"
                  onClick={() => setShowDeleteConfirmation(true)}
                >
                  🗑️ Delete Household
                </button>
              </div>
            )}
          </>
        )}

        {/* LEAVE CONFIRMATION */}

        {showLeaveConfirmation && (
          <div className="delete-confirmation-overlay">
            <div
              className="delete-confirmation-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="leave-household-title"
            >
              <h2 id="leave-household-title">Leave Household?</h2>

              <p>
                Are you sure you want to leave{" "}
                <strong>{activeHousehold?.name}</strong>?
              </p>

              <p>
                Your membership will be removed, but the household and its
                existing expenses will remain unchanged.
              </p>

              <div className="delete-confirmation-actions">
                <button
                  type="button"
                  disabled={leavingHousehold}
                  onClick={() => setShowLeaveConfirmation(false)}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="leave-household-button"
                  disabled={leavingHousehold}
                  onClick={handleLeaveHousehold}
                >
                  {leavingHousehold ? "Leaving..." : "Yes, Leave Household"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DELETE CONFIRMATION */}

        {showDeleteConfirmation && (
          <div className="delete-confirmation-overlay">
            <div
              className="delete-confirmation-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-household-title"
            >
              <h2 id="delete-household-title">Delete Household?</h2>

              <p>
                Are you sure you want to permanently delete{" "}
                <strong>{activeHousehold?.name}</strong>?
              </p>

              <p>
                All household expenses, vehicles and associated records will be
                permanently deleted.
              </p>

              <p className="delete-warning">This action cannot be undone.</p>

              <div className="delete-confirmation-actions">
                <button
                  type="button"
                  disabled={deletingHousehold}
                  onClick={() => setShowDeleteConfirmation(false)}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="confirm-delete-button"
                  disabled={deletingHousehold}
                  onClick={handleDeleteHousehold}
                >
                  {deletingHousehold
                    ? "Deleting..."
                    : "Yes, Delete Permanently"}
                </button>
              </div>
            </div>
          </div>
        )}

        {message && <p role="status">{message}</p>}
      </section>

      {/* LOGOUT */}

      <button className="logout-button" onClick={handleLogout}>
        Logout
      </button>
    </main>
  );
}

export default Settings;
