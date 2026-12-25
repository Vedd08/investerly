import { Link } from "react-router-dom";
import Footer from "../components/Footer";

const NotFound = () => (
  <>
    <section className="section" style={{ textAlign: "center", padding: "180px 24px 120px" }}>
      <h1>Page not found</h1>
      <p style={{ marginBottom: "32px" }}>
        The page you are looking for does not exist or has moved.
      </p>
      <Link to="/" className="btn btn-primary">Go to Home</Link>
    </section>
    <Footer />
  </>
);

export default NotFound;
