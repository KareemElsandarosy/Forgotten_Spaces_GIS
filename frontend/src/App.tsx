import React, { useEffect, useState } from 'react';
import { api } from './api/client';
import { LanguageProvider } from './i18n/translations';
import { Layout } from './components/Layout';
import { OverviewDashboard } from './pages/OverviewDashboard';
import { InteractiveMapPage } from './pages/InteractiveMapPage';
import { SpatialAnalysisCenter } from './pages/SpatialAnalysisCenter';
import { ForgottenSpacesExplorer } from './pages/ForgottenSpacesExplorer';
import { SpaceDetailsPage } from './pages/SpaceDetailsPage';
import { SuitabilityAnalysisPage } from './pages/SuitabilityAnalysisPage';
import { DevelopmentPriorityPage } from './pages/DevelopmentPriorityPage';
import { ScenarioPlanningPage } from './pages/ScenarioPlanningPage';
import { EnvironmentalSocialPage } from './pages/EnvironmentalSocialPage';
import { ReportsExportsPage } from './pages/ReportsExportsPage';
import { DataManagementPage } from './pages/DataManagementPage';
import { QgisConnectionPage } from './pages/QgisConnectionPage';
import { ForgottenSpace, NavSection } from './types/gis';

export function App() {
  const [section, setSection] = useState<NavSection>('dashboard');
  const [selectedSpaceId, setSelectedSpaceId] = useState<number | null>(null);
  const [qgisConnected, setQgisConnected] = useState(false);

  useEffect(() => {
    api.getQgisStatus().then((s) => setQgisConnected(!!s.connected)).catch(() => setQgisConnected(false));
  }, []);

  const handleSelectSpace = (space: ForgottenSpace) => {
    setSelectedSpaceId(space.id);
    setSection('details');
  };

  return (
    <LanguageProvider>
      <Layout active={section} onNavigate={setSection} qgisConnected={qgisConnected}>
        {section === 'dashboard' && <OverviewDashboard onNavigate={setSection} />}
        {section === 'map' && <InteractiveMapPage onSelectSpace={handleSelectSpace} />}
        {section === 'analysis' && <SpatialAnalysisCenter />}
        {section === 'explorer' && <ForgottenSpacesExplorer onSelectSpace={handleSelectSpace} />}
        {section === 'details' && <SpaceDetailsPage spaceId={selectedSpaceId} />}
        {section === 'suitability' && <SuitabilityAnalysisPage />}
        {section === 'priority' && <DevelopmentPriorityPage />}
        {section === 'scenarios' && <ScenarioPlanningPage />}
        {section === 'environmental' && <EnvironmentalSocialPage />}
        {section === 'reports' && <ReportsExportsPage />}
        {section === 'data' && <DataManagementPage />}
        {section === 'qgis' && <QgisConnectionPage onStatusChange={setQgisConnected} />}
      </Layout>
    </LanguageProvider>
  );
}

export default App;
