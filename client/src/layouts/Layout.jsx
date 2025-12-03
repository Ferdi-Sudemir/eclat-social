import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";

export default function Layout() {
  return (
    <div className="min-h-screen bg-black text-white flex justify-center">
      {/* gauche */}
      <div className="hidden md:flex w-[250px] border-r border-gray-800 p-4 fixed left-0 top-0 h-screen">
        <Sidebar side="left" />
      </div>

      {/* au miliau */}
      <main
        className="
          flex-1
          md:ml-[250px]
          xl:mr-[320px]
          max-w-[600px]
          border-x border-gray-800
          min-h-screen
          bg-black
        "
      >
        <Outlet />
      </main>

      {/* droite panel */}
      <div className="hidden xl:flex w-[320px] border-l border-gray-800 p-4 fixed right-0 top-0 h-screen">
        <Sidebar side="right" />
      </div>
    </div>
  );
}
