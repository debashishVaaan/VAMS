import React from "react";
import "./footer.css";

const Footer = () => {
  return (
    <footer className="absolute flex text-center bottom-0 w-full text-white h-7">
      <div className="footer-overlay"></div>
      <div className="footer-content w-full flex items-center justify-center px-4 gap-2">
        <p className="text-xs footer-text font-extrabold">
          {new Date().getFullYear()} Copyright &copy; VaaaNInfra.com. All rights
          reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
