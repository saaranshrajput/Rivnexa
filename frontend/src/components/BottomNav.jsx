import { NavLink } from "react-router-dom";

function BottomNav() {
  return (
    <nav className="bottom-nav">
      <NavLink to="/home">
        <span>🏠</span>
        <small>My Home</small>
      </NavLink>

      <NavLink to="/car-care">
        <span>🚗</span>
        <small>Car Care</small>
      </NavLink>

      <NavLink to="/settings">
        <span>⚙️</span>
        <small>Settings</small>
      </NavLink>
    </nav>
  );
}

export default BottomNav;
