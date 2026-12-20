import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { registerUser } from "../redux/slices/authSlice";
import { Link, useLocation, useNavigate } from "react-router-dom";

function Register() {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      await dispatch(registerUser({ name, email, password })).unwrap();
      navigate(location.state?.from || "/home", { replace: true });
    } catch {
      // Redux displays the registration error.
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">RIVNEXA</div>
        <h1>Create Account</h1>
        <p>Start managing your household and vehicle expenses.</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              required
            />
          </label>

          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              autoComplete="new-password"
              required
            />
          </label>

          {error && <p className="form-error">{error}</p>}

          <button className="save-expense-button" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="auth-switch">
          Already registered? <Link to="/login" state={location.state}>Login</Link>
        </p>
      </section>
    </main>
  );
}

export default Register;
