import React from "react";
import "./footer.css";

const Footer = () => {
  return (
    <footer className="app-footer fixed bottom-0 left-0 z-40 flex h-7 w-full text-center text-white">
      <div className="app-footer-overlay"></div>
      <div className="app-footer-content w-full flex items-center justify-center px-4 gap-2">
        <p className="text-xs app-footer-text font-extrabold">
          {new Date().getFullYear()} Copyright &copy; VaaaNInfra.com. All rights
          reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
