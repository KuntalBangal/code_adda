import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Ticker from "./components/Ticker";
import Projects from "./components/Projects";
import Hackathons from "./components/Hackathons";
import About from "./components/About";
import Stats from "./components/Stats";
import Contact from "./components/Contact";

export default function App() {
  return (
    <div className="grid" style={{ minHeight: "100vh" }}>
      <Navbar />
      <Hero />
      <Ticker />
      <About />
      <Projects />
      <Hackathons />
      {/* <Stats /> */}
      <Contact />
      <footer>&lt;/&gt; code_ADDA.. &middot; built by our team</footer>
    </div>
  );
}
