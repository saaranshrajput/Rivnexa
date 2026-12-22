import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";

import householdService from "../services/householdService";

function JoinHousehold() {
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

  const householdId = searchParams.get("householdId");
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const returnToInvitation = `${location.pathname}${location.search}`;

  const handleRequest = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const result = await householdService.requestToJoin(householdId, token);

      setMessage(
        result.message || "Your request was sent to the household owner.",
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.response?.data?.error ||
          "Could not submit your join request.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">RIVNEXA</div>

        <h1>Join a household</h1>

        {!householdId || !token ? (
          <p className="form-error">
            This invitation link is incomplete or invalid.
          </p>
        ) : !isAuthenticated ? (
          <>
            <p>
              Sign in or create an account to request access to this household.
            </p>

            <Link
              className="join-action-link"
              to="/login"
              state={{ from: returnToInvitation }}
            >
              Sign in to continue
            </Link>

            <Link
              className="join-action-link join-action-secondary"
              to="/register"
              state={{ from: returnToInvitation }}
            >
              Create an account
            </Link>
          </>
        ) : (
          <>
            <p>
              Send a request to join this Rivnexa household. The household owner
              must approve it.
            </p>

            {message && (
              <div className="join-success" role="status">
                <strong>Request submitted!</strong>
                <p>{message}</p>
                <p>You will become a household member only after approval.</p>
              </div>
            )}

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            {!message && (
              <button
                className="save-expense-button"
                onClick={handleRequest}
                disabled={loading}
              >
                {loading ? "Sending request..." : "Request to join"}
              </button>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default JoinHousehold;
