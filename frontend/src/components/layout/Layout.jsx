import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";

export default function Layout() {
  return (
    <>
      <Navbar />
      <main style={{ paddingTop: "60px", minHeight: "100vh" }}>
        <Outlet />
      </main>
    </>
  );
}
