
import { Link, Outlet } from "react-router-dom";

const AuthLayout = () => {
    return (
        <div className="app-layout">
            <header className="app-header">
                <Link to="/" className="brand">
                    <span className="brand-icon">S</span>
                    <span>ServerHub</span>
                </Link>

                <nav className="header-nav" aria-label="Main navigation">
                    <Link to="/login">Login</Link>
                    <Link to="/register" className="nav-register">
                        Get Started
                    </Link>
                </nav>
            </header>

            <main className="main-content">
                <Outlet/>
            </main>

            <footer className="app-footer">
                <div className="footer-content">
                    <section className="footer-section">
                        <h3>ServerHub</h3>
                        <p>
                            Connect. Collaborate. Grow.
                        </p>
                        <p>
                            A workspace designed to help teams
                            communicate and work together.
                        </p>
                    </section>

                    <section className="footer-section">
                        <h3>Quick Links</h3>
                        <Link to="/login">Login</Link>
                        <Link to="/register">Create Account</Link>
                    </section>

                    <section className="footer-section">
                        <h3>Office Address</h3>
                        <address>
                            6th Floor, Technical Block,<br />
                            Sundarayya Vignana Kendram,<br />
                            Madhava Reddy Colony,<br />
                            Gachibowli, Hyderabad,<br />
                            Telangana 500032, India.
                        </address>
                    </section>
                </div>

                <div className="footer-bottom">
                    <p>© 2026 ServerHub. All rights reserved.</p>
                    <p>Designed for better teamwork.</p>
                </div>
            </footer>
        </div>
    );
};

export default AuthLayout;
