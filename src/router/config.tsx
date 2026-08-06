import type { RouteObject } from "react-router-dom";
import NotFound from "../pages/NotFound";
import Home from "../pages/home/page";
import Watch from "../pages/watch/page";

const routes: RouteObject[] = [
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/watch/:videoId",
    element: <Watch />,
  },
  {
    path: "*",
    element: <NotFound />,
  },
];

export default routes;