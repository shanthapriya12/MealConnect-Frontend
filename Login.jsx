
import { Link } from "react-router-dom";

function Login() {
  return (
    <div className="auth-container">

      <div className="auth-card">

        <h1>Welcome Back!</h1>

        <p className="auth-subtitle">
          Login to continue with Meal Connect
        </p>

        <form>
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              required
            />
          </div>

          <button type="submit" className="auth-btn">
            Login
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account?
          <Link to="/signup"> Sign Up</Link>
        </p>

        <Link to="/" className="back-home">
          ← Back to Home
        </Link>

      </div>

    </div>
  );
}

export default Login;
