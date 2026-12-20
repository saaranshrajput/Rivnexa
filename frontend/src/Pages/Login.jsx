import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loginUser } from "../redux/slices/authSlice";
import { Link, useLocation, useNavigate } from "react-router-dom";

function Login() {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      await dispatch(loginUser({ email, password })).unwrap();
      navigate(location.state?.from || "/home", { replace: true });
    } catch {
      // Redux displays the login error.
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">RIVNEXA</div>
        <h1>Welcome Back</h1>
        <p>Manage your home and vehicles in one place.</p>

        <form onSubmit={handleSubmit} className="auth-form">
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
              autoComplete="current-password"
              required
            />
          </label>

          {error && <p className="form-error">{error}</p>}

          <button className="save-expense-button" disabled={loading}>
            {loading ? "Please wait..." : "Login"}
          </button>
        </form>

        <p className="auth-switch">
          New to Rivnexa? <Link to="/register" state={location.state}>Create account</Link>
        </p>
      </section>
    </main>
  );
}

export default Login;
