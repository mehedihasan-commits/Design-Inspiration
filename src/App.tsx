import { BrowserRouter } from "react-router-dom";
import { AppRoutes } from "./router";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18n";
import { PiPProvider } from "./context/PiPContext";
import PiPPlayer from "./components/feature/PiPPlayer";
import SystemPiPPlayer from "./components/feature/SystemPiPPlayer";
import Navbar from "./components/feature/Navbar";

function App() {
  return (
    <I18nextProvider i18n={i18n}>
      <PiPProvider>
        <BrowserRouter basename={__BASE_PATH__}>
          <Navbar />
          <AppRoutes />
          <PiPPlayer />
          <SystemPiPPlayer />
        </BrowserRouter>
      </PiPProvider>
    </I18nextProvider>
  );
}

export default App;