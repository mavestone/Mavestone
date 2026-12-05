
import React from 'react';
import { Navbar } from '../components/Navbar';
import { Hero } from '../components/Hero';
import { LatestVideo } from '../components/LatestVideo';
import { Shorts } from '../components/Shorts';
import { Collaboration } from '../components/Collaboration';
import { Contact } from '../components/Contact';
import { Footer } from '../components/Footer';
import { ScrollIndicator } from '../components/ui/ScrollIndicator';

export const Home: React.FC = () => {
  return (
    <>
        <ScrollIndicator />
        <Navbar />
        <main className="bg-[#050505]">
            <Hero />

            {/* Continuous Topo Canvas: Latest Film & Shorts */}
            <div className="relative bg-[#050505] overflow-hidden">
              <div className="absolute inset-0 bg-topo pointer-events-none opacity-85" aria-hidden="true" />
              <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-black to-transparent pointer-events-none z-[1]" />
              <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-[#050505] to-transparent pointer-events-none z-[1]" />
              <LatestVideo />
              <Shorts />
            </div>

            <Collaboration />

            {/* Continuous Topo Canvas: Contact & Footer */}
            <div className="relative bg-[#050505] overflow-hidden">
              <div className="absolute inset-0 bg-topo pointer-events-none opacity-85" aria-hidden="true" />
              <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#050505] to-transparent pointer-events-none z-[1]" />
              <Contact />
              <Footer transparentBg />
            </div>
        </main>
    </>
  );
};
