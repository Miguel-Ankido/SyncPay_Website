import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Features } from './components/Features';
import { HowItWorks } from './components/HowItWorks';
import { WaitlistModal } from './components/WaitlistModal';
import { Footer } from './components/Footer';

export function App() {
  const [isWaitlistOpen, setIsWaitlistOpen] = useState(false);
  const [downloadCount, setDownloadCount] = useState(0);

  useEffect(() => {
    // Busca contagem de downloads direto da API pública do GitHub Releases (Serverless)
    const fetchGitHubReleaseDownloads = async () => {
      try {
        const res = await fetch('https://api.github.com/repos/Miguel-Ankido/SmartFinance/releases');
        if (res.ok) {
          const releases = await res.json();
          let total = 0;
          if (Array.isArray(releases)) {
            releases.forEach((rel: { assets?: Array<{ download_count?: number }> }) => {
              if (rel.assets && Array.isArray(rel.assets)) {
                rel.assets.forEach((asset) => {
                  total += asset.download_count || 0;
                });
              }
            });
          }
          setDownloadCount(total);
        }
      } catch {
        // Sem conexão ou release ainda não criada
      }
    };

    fetchGitHubReleaseDownloads();
  }, []);

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col font-sans selection:bg-neon selection:text-slate-950">
      {/* Barra de Navegação */}
      <Navbar 
        onOpenWaitlist={() => setIsWaitlistOpen(true)}
      />

      {/* Conteúdo Principal */}
      <main className="flex-grow">
        <Hero 
          onOpenWaitlist={() => setIsWaitlistOpen(true)}
          downloadCount={downloadCount}
        />
        
        {/* Como Funciona */}
        <HowItWorks />

        {/* Recursos Principais & Segurança */}
        <Features />
      </main>

      {/* Rodapé */}
      <Footer />

      {/* Modal de Lista de Espera do iOS */}
      <WaitlistModal
        isOpen={isWaitlistOpen}
        onClose={() => setIsWaitlistOpen(false)}
      />
    </div>
  );
}

export default App;
