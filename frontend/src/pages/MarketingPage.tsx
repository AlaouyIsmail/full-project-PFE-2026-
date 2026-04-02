import CssBaseline from '@mui/material/CssBaseline';
import Divider from '@mui/material/Divider';
import AppTheme from '../theme/AppTheme';
import AppAppBar from '../components/home/AppAppBar';
import Hero from '../components/home/Hero';
import Highlights from '../components/home/Highlights';
import Pricing from '../components/home/Pricing';
import Features from '../components/home/Features';
import React from 'react';
import Footer from '../components/home/Footer';
import Box from '@mui/material/Box';
import AOS from 'aos';
import 'aos/dist/aos.css';

export default function MarketingPage(props: { disableCustomTheme?: boolean }) {
  React.useEffect(() => {
    AOS.init({ duration: 800, once: true, easing: 'ease-out' });
  }, []);

  return (
    <AppTheme {...props} >
      <CssBaseline enableColorScheme />
      <AppAppBar />
      {/* Hero — no scroll needed, it's the top */}
      <Hero />
      <div>
        {/* V9: section IDs for smooth scroll anchors */}
        <Box id="features" sx={{ position: "relative" }} data-aos="zoom-in-up">
          <Features />
          <Divider />
        </Box>
        <Box id="highlights" sx={{ position: "relative" }} data-aos="fade-up">
          <Highlights />
          <Divider />
        </Box>
        <Box id="pricing" sx={{ position: "relative" }} data-aos="zoom-in-up">
          <Pricing />
        </Box>
        {/* V9: FAQ section anchor */}
        <Box id="faq" sx={{ position: "relative" }} data-aos="zoom-in-down">
          <Footer />
        </Box>
      </div>
    </AppTheme>
  );
}
