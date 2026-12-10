
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import Footer from "../components/Footer";

function Home() {
  return (
    <>
      <Navbar />

      <Hero />

      <section className="about" id="about">
        <p className="section-label">ABOUT MEAL CONNECT</p>

        <h2>Making Every Meal Matter</h2>

        <p>
          Meal Connect brings food donors, receivers and
          volunteers together to reduce food waste.
        </p>
      </section>

      <section className="how-it-works" id="how-it-works">
        <p className="section-label">SIMPLE PROCESS</p>

        <h2>How It Works</h2>

        <div className="steps">
          <div className="step-card">
            <span>01</span>
            <h3>Donate Food</h3>
            <p>Donors list their available surplus food.</p>
          </div>

          <div className="step-card">
            <span>02</span>
            <h3>Connect</h3>
            <p>Receivers discover available donations.</p>
          </div>

          <div className="step-card">
            <span>03</span>
            <h3>Deliver</h3>
            <p>Volunteers help deliver food.</p>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}

export default Home;
