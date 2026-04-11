import React from "react";
import "./footer.css";

const Footer = () => {
  return (
    <footer className="absolute flex text-center bottom-0 w-full text-white h-7">
      <div className="overlay"></div>
      <div className="content w-full flex items-center justify-center px-4 gap-2">
        {/* <img
          src={`${process.env.PUBLIC_URL}/nhai-vaaan.png`}
          alt="NHAI Logo"
          className="h-6 nhai-logo w-auto"
        /> */}
        <p className="text-xs footerText font-extrabold">
          {new Date().getFullYear()} Copyright &copy; VaaaNInfra.com. All rights
          reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
