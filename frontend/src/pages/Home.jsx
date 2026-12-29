import { Link } from "react-router-dom";

const Home = () => {
    return (
        <div className="home-page">
            <header className="home-header">
                <Link to="/" className="home-logo">
                    <span className="logo-icon">S</span>
                    <span>ServerHub</span>
                </Link>

                <nav className="home-nav" aria-label="Main navigation">
                    <Link to="/login" className="home-login-btn">
                        Log in
                    </Link>
                    <Link to="/register" className="home-start-btn">
                        Get started
                        <span aria-hidden="true">→</span>
                    </Link>
                </nav>
            </header>

            <main>
                <section className="home-hero">
                    <div className="home-hero-copy">
                        <span className="home-kicker">
                            YOUR PEOPLE. YOUR SPACE.
                        </span>
                        <h1>
                            Find your people.
                            <span>Build your corner.</span>
                        </h1>
                        <p>
                            A place for your communities to talk, share ideas,
                            and make things happen — all in one space.
                        </p>
                        <div className="home-hero-actions">
                            <Link to="/register" className="home-primary-cta">
                                Create your space
                                <span aria-hidden="true">→</span>
                            </Link>
                            <Link to="/login" className="home-secondary-cta">
                                I already have an account
                            </Link>
                        </div>
                        <div className="home-proof">
                            <span className="home-proof-avatars" aria-hidden="true">
                                <i>M</i><i>A</i><i>J</i><i>+</i>
                            </span>
                            <span>Small groups to big communities, all welcome.</span>
                        </div>
                    </div>

                    <div className="home-preview-wrap" aria-label="ServerHub chat preview">
                        <div className="home-preview-glow" aria-hidden="true" />
                        <div className="home-preview">
                            <aside className="preview-rail" aria-hidden="true">
                                <span className="preview-rail-logo">S</span>
                                <span className="preview-rail-icon active">✦</span>
                                <span className="preview-rail-icon">◈</span>
                                <span className="preview-rail-icon">♫</span>
                                <span className="preview-rail-add">+</span>
                            </aside>
                            <aside className="preview-channels" aria-hidden="true">
                                <strong>the creative club</strong>
                                <small>YOUR CHANNELS</small>
                                <span className="preview-channel selected"># general</span>
                                <span className="preview-channel"># inspiration</span>
                                <span className="preview-channel"># show-and-tell</span>
                                <div className="preview-profile">
                                    <i>J</i>
                                    <span><b>Jamie Lee</b><small>online now</small></span>
                                    <span className="preview-mic">♫</span>
                                </div>
                            </aside>
                            <div className="preview-chat" aria-hidden="true">
                                <div className="preview-chat-head">
                                    <b><span>#</span> general</b>
                                    <small>Make yourself at home</small>
                                </div>
                                <div className="preview-message">
                                    <i className="avatar lilac">M</i>
                                    <span><b>Morgan</b><small>Hey everyone! Just shared some new ideas in inspiration ✨</small></span>
                                </div>
                                <div className="preview-message">
                                    <i className="avatar peach">A</i>
                                    <span><b>Alex</b><small>These colors are so good. What did you use for the palette?</small></span>
                                </div>
                                <div className="preview-message">
                                    <i className="avatar mint">J</i>
                                    <span><b>Jamie</b><small>Welcome to the club! Grab a coffee and say hi ☕</small></span>
                                </div>
                                <div className="preview-composer">
                                    <span>+</span>
                                    <small>Message #general</small>
                                    <b>☺</b>
                                </div>
                            </div>
                        </div>
                        <div className="preview-note" aria-hidden="true">
                            <span className="preview-note-icon">✦</span>
                            <span><b>A little more together</b><small>Good conversations start here.</small></span>
                        </div>
                    </div>
                </section>

                <section className="home-features" aria-label="ServerHub features">
                    <article className="home-feature-card">
                        <span className="feature-icon feature-purple">✦</span>
                        <h2>Make it yours</h2>
                        <p>Create a space that feels like your community, with channels for every conversation.</p>
                    </article>
                    <article className="home-feature-card">
                        <span className="feature-icon feature-orange">↗</span>
                        <h2>Stay in the loop</h2>
                        <p>Keep up with messages, people, and the moments you don't want to miss.</p>
                    </article>
                    <article className="home-feature-card">
                        <span className="feature-icon feature-green">◎</span>
                        <h2>Bring people closer</h2>
                        <p>Invite your crew and turn shared interests into a place to belong.</p>
                    </article>
                </section>
            </main>

            <footer className="home-footer">
                <Link to="/" className="home-logo">
                    <span className="logo-icon">S</span>
                    <span>ServerHub</span>
                </Link>
                <p>Good communities make room for everyone.</p>
                <span>© 2026 ServerHub</span>
            </footer>
        </div>
    );
};

export default Home;
