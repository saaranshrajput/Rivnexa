import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { logout } from "../redux/slices/authSlice";

import {
  setSelectedHousehold,
  clearHouseholds,
  createHousehold,
} from "../redux/slices/householdSlice";

import { clearExpenses } from "../redux/slices/expenseSlice";
import { clearVehicles } from "../redux/slices/vehicleSlice";

import householdService from "../services/householdService";

function Settings() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const user = useSelector((state) => state.auth.user);

  const { households, selectedHousehold, loading } = useSelector(
    (state) => state.household,
  );

  const [showForm, setShowForm] = useState(false);
  const [householdName, setHouseholdName] = useState("");

  const [creating, setCreating] = useState(false);
  const [generatingQR, setGeneratingQR] = useState(false);

  const [invitation, setInvitation] = useState(null);
  const [message, setMessage] = useState("");

  // Active household
  const activeHousehold = households.find(
    (household) => household.id === selectedHousehold,
  );

  // Current user role
  const userId = user?.id || user?._id;

  const currentMember = activeHousehold?.members?.find((member) => {
    const memberId = member.user?._id || member.user?.id || member.user;

    return memberId?.toString() === userId?.toString();
  });

  const isOwner = currentMember?.role === "owner";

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
    if (!activeHousehold) return;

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

  // Create invitation link
  const invitationLink = invitation
    ? `${window.location.origin}/join-household?householdId=${activeHousehold.id}&token=${encodeURIComponent(invitation.token)}`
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
        setMessage("Invitation link copied!");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        setMessage("Could not share invitation.");
      }
    }
  };

  // Copy invitation link
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(invitationLink);
      setMessage("Invitation link copied successfully!");
    } catch {
      setMessage("Could not copy invitation link.");
    }
  };

  return (
    <main className="dashboard settings-page">
      <h1>Settings ⚙️</h1>
      <p>Manage your Rivnexa account.</p>

      {/* Account */}
      <section className="settings-section">
        <h2>Account</h2>

        <p>Logged in as</p>
        <strong>{user?.email}</strong>
      </section>

      {/* Household */}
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

        {/* Add Household */}
        <button
          type="button"
          onClick={() => {
            setShowForm((previous) => !previous);
            setMessage("");
          }}
        >
          {showForm ? "Cancel" : "+ Add Household"}
        </button>

        {showForm && (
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

        {/* Add Members */}
        {activeHousehold && isOwner && (
          <div className="add-members-section">
            <h2>Household Members 👥</h2>

            <button
              type="button"
              onClick={handleGenerateInvitation}
              disabled={generatingQR}
            >
              {generatingQR ? "Generating..." : "+ Add Members"}
            </button>

            {/* QR Invitation */}
            {invitation && (
              <div className="invitation-qr">
                <h3>Household Invitation QR</h3>

                <QRCodeSVG value={invitationLink} size={220} level="H" />

                <p>
                  Expires: {new Date(invitation.expiresAt).toLocaleString()}
                </p>

                <button type="button" onClick={handleShareInvitation}>
                  Share Invitation
                </button>

                <button type="button" onClick={handleCopyLink}>
                  Copy Invitation Link
                </button>

                <p>Invitation is valid for 24 hours.</p>
              </div>
            )}
          </div>
        )}

        {activeHousehold && !isOwner && (
          <p>Only the household Owner can generate invitations.</p>
        )}

        {households.length >= 3 && (
          <p>You have reached the maximum of 3 households.</p>
        )}

        {message && <p role="status">{message}</p>}
      </section>

      {/* Logout */}
      <button className="logout-button" onClick={handleLogout}>
        Logout
      </button>
    </main>
  );
}

export default Settings;
