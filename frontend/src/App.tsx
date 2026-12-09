import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./areas/study/components/Layout";
import { useAuth } from "./store/auth";
import { areaRoutes } from "./lib/areas";

// Tách mã theo trang (Lighthouse): engine Căn phòng chỉ tải khi vào /room.
const Home = lazy(() => import("./areas/study/pages/Home"));
const Room = lazy(() => import("./areas/study/pages/Room"));
const Library = lazy(() => import("./areas/study/pages/Library"));
const Account = lazy(() => import("./areas/study/pages/Account"));
const About = lazy(() => import("./areas/study/pages/About"));
const Studio = lazy(() => import("./areas/study/pages/Studio"));
const NotFound = lazy(() => import("./areas/study/pages/NotFound"));
// Trang dev xem đồ vật (docs/ENGINE-REFACTOR.md, Bước 1): bản build bỏ hẳn vì import.meta.env.DEV = false.
const DevSprites = import.meta.env.DEV ? lazy(() => import("./dev/SpritesPage")) : null;
// Trang dev vẽ đồ vật từng pixel (docs/ART-UPGRADE.md), cũng chỉ có ở bản dev.
const DevPixel = import.meta.env.DEV ? lazy(() => import("./dev/PixelEditorPage")) : null;
// Trang dev nghe A/B và đo âm nền (kế hoạch nâng âm thanh, GĐ0), cũng chỉ có ở bản dev.
const DevAudio = import.meta.env.DEV ? lazy(() => import("./dev/AudioLabPage")) : null;
// Trang dev so sánh phương án thiết kế (bóng, tán cây lớn ở Sân vườn), cũng chỉ có ở bản dev.
const DevDesign = import.meta.env.DEV ? lazy(() => import("./dev/DesignPage")) : null;

export default function App() {
  const init = useAuth((s) => s.init);
  useEffect(() => { void init(); }, [init]);
  return (
    <BrowserRouter>
      <Suspense fallback={<main className="min-h-screen" aria-busy="true" />}>
        <Routes>
          <Route path="/room" element={<Room />} />
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/library" element={<Library />} />
            {areaRoutes().map(({ path, element: Page }) => (
              <Route key={path} path={path} element={<Page />} />
            ))}
            <Route path="/account" element={<Account />} />
            <Route path="/about" element={<About />} />
            <Route path="/studio" element={<Studio />} />
            {DevSprites && <Route path="/dev/sprites" element={<DevSprites />} />}
            {DevPixel && <Route path="/dev/pixel" element={<DevPixel />} />}
            {DevAudio && <Route path="/dev/audio" element={<DevAudio />} />}
            {DevDesign && <Route path="/design" element={<DevDesign />} />}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
