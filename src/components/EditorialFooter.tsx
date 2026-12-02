import { Link } from "@tanstack/react-router";

export function EditorialFooter() {
  return (
    <footer className="editorial-footer">
      <div className="editorial-footer-top">
        <Link to="/" className="editorial-footer-mark" aria-label="COMFORT WARE home">
          COMFORT <span>WARE</span>
        </Link>
        <Link to="/shop">
          Discover the collection <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <p>Everyday comfort. A different perspective.</p>
      <div className="editorial-footer-bottom">
        <span>© {new Date().getFullYear()} COMFORT WARE</span>
        <span>Karachi, Pakistan · Made for everywhere</span>
      </div>
      <div className="editorial-footer-wordmark" aria-hidden="true">
        COMFORT WARE
      </div>
    </footer>
  );
}
